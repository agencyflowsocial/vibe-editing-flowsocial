#!/usr/bin/env node
// Word-level transcript of any audio/video, on this computer (local Whisper via HyperFrames — nothing uploaded).
// usage: node engine/scripts/transcribe.mjs "<video or audio>" <out.json> [--model small.en|medium.en|small|medium|large-v3] [--language en]
// out.json = [{ text, start, end }]
import fs from 'node:fs';
import path from 'node:path';
import { NPX, run, normaliseWords, tmpDir } from './lib.mjs';
const [src, out, ...rest] = process.argv.slice(2);
const opt = k => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : undefined; };
if (!src || !out || !fs.existsSync(src)) { console.error('usage: transcribe.mjs "<video or audio>" <out.json> [--model small.en] [--language en]'); process.exit(1); }
const T = tmpDir();
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', path.join(T, 'a.wav')]);
const args = ['--yes', 'hyperframes@latest', 'transcribe', path.join(T, 'a.wav'), '--engine', 'whisper', '--model', opt('--model') || 'small.en', '--dir', T, '--json'];
if (opt('--language')) args.push('--language', opt('--language'));
console.log('transcribing on this computer…');
run(NPX, args, { quiet: true });
const words = normaliseWords(JSON.parse(fs.readFileSync(path.join(T, 'transcript.json'), 'utf8')));
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(words, null, 1));
fs.rmSync(T, { recursive: true, force: true });
console.log(`${words.length} words → ${out}${words.length ? ` (${words[0].start}s – ${words.at(-1).end}s)` : ''}`);
