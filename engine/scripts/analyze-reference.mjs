#!/usr/bin/env node
// Study a reference video so Claude can learn its editing style.
// usage: node engine/scripts/analyze-reference.mjs "<video>" <out-dir> [--no-transcript]
//
// Measures what can be measured (pacing, cuts, flashes, colours, loudness, music bed, speech rate, hook) and writes
// frame sheets for Claude to LOOK at (caption font/size/position/colour, graphics, framing, transitions).
//   <out-dir>/report.json        numbers
//   <out-dir>/report.md          the same, readable
//   <out-dir>/shots.jpg          first frame of each shot (up to 30)
//   <out-dir>/hook.jpg           every 0.5 s of the first 6 s (how the video opens)
//   <out-dir>/timeline.jpg       24 evenly spaced frames across the whole video
//   <out-dir>/frames/f_XX.jpg    8 full-size frames for close reading of captions and graphics
//   <out-dir>/transcript.json    words with times (local whisper)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { NPX, run, probe, blackRanges, rmsEnvelope, normaliseWords, tmpDir } from './lib.mjs';

const [src, outDir, ...flags] = process.argv.slice(2);
if (!src || !outDir || !fs.existsSync(src)) { console.error('usage: analyze-reference.mjs "<video>" <out-dir> [--no-transcript]'); process.exit(1); }
fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });
const info = probe(src);
const D = info.duration;
const ff = (args) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { allowFail: true });

// ── shots (scene changes) ────────────────────────────────────────────────────
const sc = run('ffmpeg', ['-hide_banner', '-i', src, '-vf', "scale=270:-2,select='gt(scene,0.28)',showinfo", '-an', '-f', 'null', '-'], { allowFail: true }).err;
const cuts = [...sc.matchAll(/pts_time:([\d.]+)/g)].map(m => +(+m[1]).toFixed(2)).filter((t, i, a) => i === 0 || t - a[i - 1] > 0.15);
const bounds = [0, ...cuts, D];
const shots = bounds.slice(1).map((b, i) => +(b - bounds[i]).toFixed(2)).filter(x => x > 0.05);
const sorted = [...shots].sort((a, b) => a - b);
const median = sorted[Math.floor(sorted.length / 2)] || D;

// ── brightness per frame (10 fps): white flashes, fades ─────────────────────
const yr = spawnSync('ffmpeg', ['-v', 'error', '-i', src, '-vf', 'fps=10,scale=64:-2,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }).stdout;
const fw = 64, fh = Math.round(64 * info.height / info.width / 2) * 2, fsz = fw * fh, luma = [];
for (let o = 0; o + fsz <= yr.length; o += fsz) { let s = 0; for (let k = 0; k < fsz; k++) s += yr[o + k]; luma.push(s / fsz); }
const flashes = []; for (let i = 1; i < luma.length - 1; i++) if (luma[i] > 200 && luma[i] - luma[i - 1] > 40) flashes.push(+(i / 10).toFixed(1));
const black = blackRanges(src, 0.05);

// ── colours (2 fps, 48 px wide) ─────────────────────────────────────────────
const cw = 48, chh = Math.round(48 * info.height / info.width / 2) * 2;
const rgb = spawnSync('ffmpeg', ['-v', 'error', '-i', src, '-vf', `fps=2,scale=${cw}:${chh}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 }).stdout;
const bins = new Map(), satBins = new Map();
for (let i = 0; i + 2 < rgb.length; i += 3) {
  const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
  const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
  bins.set(key, (bins.get(key) || 0) + 1);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
  // saturated, not skin-ish → usually graphics / brand colours
  const skin = r > g && g > b && r - b > 30 && r - b < 140 && mx > 90;
  if (sat > 0.45 && mx > 60 && !skin) satBins.set(key, (satBins.get(key) || 0) + 1);
}
const hex = k => '#' + [k >> 8, (k >> 4) & 15, k & 15].map(v => (v * 16 + 8).toString(16).padStart(2, '0')).join('').toUpperCase();
const total = rgb.length / 3;
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => ({ hex: hex(k), share: +(c / total * 100).toFixed(2) }));

// ── audio ────────────────────────────────────────────────────────────────────
let loud = null, words = [], speech = null, musicBed = null;
if (info.hasAudio) {
  const e = run('ffmpeg', ['-hide_banner', '-i', src, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).err;
  const I = e.match(/I:\s+(-?[\d.]+) LUFS/g); const TP = e.match(/Peak:\s+(-?[\d.]+) dBFS/g);
  loud = { integratedLUFS: I ? +I.at(-1).match(/-?[\d.]+/)[0] : null, truePeak: TP ? +TP.at(-1).match(/-?[\d.]+/)[0] : null };
  if (!flags.includes('--no-transcript')) {
    const T = tmpDir();
    ff(['-i', src, '-vn', '-ac', '1', '-ar', '16000', path.join(T, 'a.wav')]);
    const r = run(NPX, ['--yes', 'hyperframes@latest', 'transcribe', path.join(T, 'a.wav'), '--engine', 'whisper', '--model', 'small', '--dir', T, '--json'], { allowFail: true, quiet: true });
    if (r.code === 0 && fs.existsSync(path.join(T, 'transcript.json'))) words = normaliseWords(JSON.parse(fs.readFileSync(path.join(T, 'transcript.json'), 'utf8')));
    fs.writeFileSync(path.join(outDir, 'transcript.json'), JSON.stringify(words, null, 1));
    fs.rmSync(T, { recursive: true, force: true });
  }
  const env = rmsEnvelope(src);
  // Label-free: the quiet floor between phrases vs the loud speech level. A floor well above room noise that stays up
  // = something (music) is playing under the voice. Whisper word edges are too loose to find pauses reliably.
  const dbs = env.map(x => x.db).filter(d => d > -90).sort((a, b) => a - b);
  const pct = p => dbs[Math.min(dbs.length - 1, Math.floor(dbs.length * p))];
  const floor = pct(0.08), loudLvl = pct(0.9);
  // how steady is the floor? music keeps quiet moments busy; room tone is flat but low
  musicBed = { speechDb: +loudLvl.toFixed(1), floorDb: +floor.toFixed(1), gapDb: +(loudLvl - floor).toFixed(1),
    verdict: floor > -38 ? 'likely music (or loud background) under the voice' : floor > -48 ? 'maybe quiet music or room noise — listen' : 'probably no music under the voice',
    musicBelowVoiceDb: floor > -48 ? +(loudLvl - floor).toFixed(1) : null };
  if (words.length) {
    const spoken = words.reduce((s, w) => s + (w.end - w.start), 0);
    speech = { words: words.length, wordsPerMinute: Math.round(words.length / ((words.at(-1).end - words[0].start) / 60 || 1)), speechShare: +(spoken / D * 100).toFixed(1), firstWordAt: words[0].start, lastWordAt: words.at(-1).end, hook: words.filter(w => w.start < 3.5).map(w => w.text).join(' '), ending: words.slice(-14).map(w => w.text).join(' '), longestPause: +Math.max(0, ...words.slice(1).map((w, i) => w.start - words[i].end)).toFixed(2) };
  }
}

// ── frame sheets ─────────────────────────────────────────────────────────────
const sheet = (times, file, cols, w = 270) => {
  if (!times.length) return;
  const T = tmpDir();
  times.forEach((t, i) => ff(['-ss', String(Math.max(0, Math.min(t, D - 0.05))), '-i', src, '-frames:v', '1', '-vf', `scale=${w}:-2`, path.join(T, `s${String(i).padStart(3, '0')}.jpg`)]));
  ff(['-framerate', '1', '-i', path.join(T, 's%03d.jpg'), '-vf', `tile=${cols}x${Math.ceil(times.length / cols)}:padding=4:color=white`, '-frames:v', '1', file]);
  fs.rmSync(T, { recursive: true, force: true });
};
sheet([0, ...cuts].slice(0, 30).map(t => t + 0.1), path.join(outDir, 'shots.jpg'), 6);
sheet(Array.from({ length: 12 }, (_, i) => i * 0.5).filter(t => t < D), path.join(outDir, 'hook.jpg'), 6);
sheet(Array.from({ length: 24 }, (_, i) => (i + 0.5) * D / 24), path.join(outDir, 'timeline.jpg'), 8);
const mids = words.length ? Array.from({ length: 8 }, (_, i) => words[Math.floor((i + 0.5) * words.length / 8)].start + 0.15) : Array.from({ length: 8 }, (_, i) => (i + 0.5) * D / 8);
mids.forEach((t, i) => ff(['-ss', String(t), '-i', src, '-frames:v', '1', '-vf', 'scale=1080:-2', '-q:v', '3', path.join(outDir, 'frames', `f_${String(i + 1).padStart(2, '0')}_${t.toFixed(1)}s.jpg`)]));

// ── report ───────────────────────────────────────────────────────────────────
const report = {
  file: path.basename(src), ...info,
  aspect: info.height > info.width ? 'vertical' : info.height === info.width ? 'square' : 'horizontal',
  pacing: { shots: shots.length, cuts: cuts.length, averageShot: +(D / Math.max(1, shots.length)).toFixed(2), medianShot: median, shortestShot: sorted[0], longestShot: sorted.at(-1), cutsPer10s: +(cuts.length / D * 10).toFixed(2), cutTimes: cuts },
  transitions: { whiteFlashesAt: flashes, blackRanges: black, fadesFromBlack: luma.slice(0, 5).every(v => v < 25) },
  colours: { overall: top(bins, 10), saturated: top(satBins, 8) },
  audio: { loudness: loud, music: musicBed },
  speech,
};
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
const md = `# ${report.file}
- ${report.width}x${report.height} ${report.aspect}, ${report.fps} fps, ${D}s
- **Pacing:** ${report.pacing.shots} shots, average ${report.pacing.averageShot}s, median ${median}s (${report.pacing.cutsPer10s} cuts per 10 s)
- **Transitions:** white flashes at ${flashes.join(', ') || 'none'}; black ranges ${black.map(([a, b]) => `${a}–${b}`).join(', ') || 'none'}
- **Saturated colours (likely graphics/brand):** ${report.colours.saturated.map(c => `${c.hex} (${c.share}%)`).join(', ') || 'none'}
- **Overall colours:** ${report.colours.overall.slice(0, 6).map(c => c.hex).join(', ')}
- **Loudness:** ${loud ? `${loud.integratedLUFS} LUFS, peak ${loud.truePeak} dBFS` : 'no audio'}
- **Music:** ${musicBed ? `${musicBed.verdict} (speech ${musicBed.speechDb} dB, quiet floor ${musicBed.floorDb} dB${musicBed.musicBelowVoiceDb != null ? `, bed ≈ ${musicBed.musicBelowVoiceDb} dB under the voice` : ''})` : '-'}
- **Speech:** ${speech ? `${speech.wordsPerMinute} words/min, talking ${speech.speechShare}% of the time, longest pause ${speech.longestPause}s, first word at ${speech.firstWordAt}s` : '-'}
- **Hook (first 3.5 s):** ${speech?.hook || '-'}
- **Ending:** ${speech?.ending || '-'}

Now LOOK at shots.jpg, hook.jpg, timeline.jpg and frames/*.jpg for: caption font, size, case, colour, outline/pill, position (y),
words per caption, emphasis colour; graphics types; framing (head room, zoom); b-roll share; transitions; logo/end card.
`;
fs.writeFileSync(path.join(outDir, 'report.md'), md);
console.log(md);
