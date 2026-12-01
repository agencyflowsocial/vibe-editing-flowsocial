#!/usr/bin/env node
// Set up an edit project from a video.
// usage: node engine/scripts/prep.mjs <style> <slug> "<source video>" [--model small.en|medium.en|small|medium|large-v3] [--language en]
//
// → projects/<slug>/{src.mp4, audio.m4a, transcript.json, meta.json, hyperframes.json, package.json, assets/}
//   prints: size/fps/HDR, the transcript with times, and every pitch-black range (cover those with full-screen graphics).
// Everything runs on this computer. Whisper runs locally through HyperFrames (engine: whisper). Nothing is uploaded.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, NPX, run, probe, tonemapFilter, blackRanges, normaliseWords, tmpDir, say } from './lib.mjs';

const [style, slug, src, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
if (!style || !slug || !src || !fs.existsSync(src)) { console.error('usage: node engine/scripts/prep.mjs <style> <slug> "<source video>"'); process.exit(1); }
if (!fs.existsSync(path.join(ROOT, 'styles', style, 'style.json'))) { console.error(`style "${style}" not found in styles/. Run the learn-style skill first, or pick one of: ${fs.readdirSync(path.join(ROOT, 'styles')).filter(d => !d.startsWith('_') && !d.includes('.')).join(', ')}`); process.exit(1); }

const P = path.join(ROOT, 'projects', slug);
fs.mkdirSync(path.join(P, 'assets'), { recursive: true });
const info = probe(src);
say(`source: ${info.width}x${info.height} @ ${info.fps}fps, ${info.duration}s, ${info.hdr ? 'HDR (' + info.transfer + ')' : 'SDR'}${info.hasAudio ? '' : ', NO AUDIO'}`);
if (!info.hasAudio) say('⚠ This video has no sound — captions need speech. Continuing with graphics only.');

// 1) src.mp4: 1080x1920 SDR, constant frame rate (30 unless the source is 24/25), keeps the speaker centred.
const vertical = info.height > info.width;
const fps = [24, 25].includes(Math.round(info.fps)) ? Math.round(info.fps) : 30;
const vf = [];
if (info.hdr) { say('HDR source → converting to normal (SDR) colour so the render looks right'); vf.push(tonemapFilter()); }
vf.push(vertical ? 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920' : 'scale=-2:1920,crop=1080:1920');
vf.push(`fps=${fps}`, 'format=yuv420p');
if (!vertical) say('⚠ Landscape source: centre-cropped to vertical. For speaker tracking run engine/scripts/reframe.mjs first and prep the result.');
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vf', vf.join(','), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-g', String(fps / 2),
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', path.join(P, 'src.mp4')]);
if (info.hasAudio) run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(P, 'src.mp4'), '-vn', '-c:a', 'aac', '-b:a', '192k', path.join(P, 'audio.m4a')]);

// 2) HyperFrames project files
const hf = path.join(P, 'hyperframes.json');
if (!fs.existsSync(hf)) fs.writeFileSync(hf, JSON.stringify({ $schema: 'https://hyperframes.heygen.com/schema/hyperframes.json', paths: { blocks: 'compositions', components: 'compositions/components', assets: 'assets' }, media: { autoProxy: true } }, null, 2));
if (!fs.existsSync(path.join(P, 'package.json'))) fs.writeFileSync(path.join(P, 'package.json'), JSON.stringify({ name: slug, private: true, type: 'module' }, null, 2));

// 3) transcript (local whisper)
let words = [];
if (info.hasAudio) {
  const T = tmpDir();
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(P, 'src.mp4'), '-vn', '-ac', '1', '-ar', '16000', path.join(T, 'a.wav')]);
  const args = ['--yes', 'hyperframes@latest', 'transcribe', path.join(T, 'a.wav'), '--engine', 'whisper', '--model', opt('--model') || 'small.en', '--dir', T, '--json'];
  if (opt('--language')) args.push('--language', opt('--language'));
  say('transcribing on this computer (first run downloads the speech model, a few minutes)…');
  run(NPX, args, { quiet: true });
  words = normaliseWords(JSON.parse(fs.readFileSync(path.join(T, 'transcript.json'), 'utf8')));
  fs.writeFileSync(path.join(P, 'transcript.json'), JSON.stringify(words, null, 1));
  fs.rmSync(T, { recursive: true, force: true });
}

// 4) black ranges + meta
const out = probe(path.join(P, 'src.mp4'));
const black = blackRanges(path.join(P, 'src.mp4'));
const tail = black.find(([a, b]) => b >= out.duration - 0.15);
const duration = tail ? +tail[0].toFixed(3) : out.duration;
fs.writeFileSync(path.join(P, 'meta.json'), JSON.stringify({ id: slug, style, source: path.resolve(src), sourceInfo: info, duration, fps, black, createdAt: new Date().toISOString() }, null, 2));

say(`\n== project: ${path.relative(ROOT, P)}   (${duration}s${tail ? `, black export tail from ${tail[0]}s removed` : ''})`);
say('== transcript (start  word)');
const lines = []; for (let i = 0; i < words.length; i += 8) lines.push(words.slice(i, i + 8).map(w => `${w.start.toFixed(2)} ${w.text}`).join('   '));
say(lines.join('\n') || '(no speech)');
say('== pitch-black ranges (cover each with a full-screen graphic; slide in before, out after)');
say(black.filter(r => r !== tail).map(([a, b]) => `${a.toFixed(2)} → ${b.toFixed(2)}`).join('\n') || 'none');
