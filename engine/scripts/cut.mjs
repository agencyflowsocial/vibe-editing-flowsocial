#!/usr/bin/env node
// Cut a talking-head take down to the kept words — cleanly.
// usage: node engine/scripts/cut.mjs <video> <transcript.json> <spans.json> <out.mp4> [--tighten 0.45]
//
// spans.json = [[firstWordIndex, lastWordIndex], ...]   (indices into transcript.json; print them with --list)
//              optional 3rd value = end tail in seconds for that seam (default 0.15; use ~0.06 when the next, cut word is loud)
// node engine/scripts/cut.mjs <video> <transcript.json> --list     prints "index start word" for picking spans
//
// The cutting rules (from the vibe-editing playbook):
//  • every splice starts at the word's MEASURED acoustic onset and ends at its measured decay (Whisper labels are often
//    0.1–0.3 s off), with ≥12 ms audio fades → no clicks, no chopped first letters, no clipped soft endings
//  • source frame rate is preserved
//  • --tighten N removes pauses longer than N s INSIDE a span, but only where the speaker barely moves across the gap
//    (removing a pause while they gesture makes them teleport — a jump cut)
// After cutting: re-transcribe the result (prep.mjs does it) and read it — stutters hide in the raw transcript.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { run, probe, rmsEnvelope } from './lib.mjs';

const [src, tf, sf, out, ...rest] = process.argv.slice(2);
const words = JSON.parse(fs.readFileSync(tf, 'utf8'));
if (sf === '--list') { words.forEach((w, i) => console.log(`${String(i).padStart(4)}  ${w.start.toFixed(2).padStart(7)}  ${w.text}`)); process.exit(0); }
if (!out) { console.error('usage: cut.mjs <video> <transcript.json> <spans.json> <out.mp4> [--tighten 0.45]'); process.exit(1); }
const ti = rest.indexOf('--tighten'); const tighten = ti >= 0 ? +rest[ti + 1] : 0;
const spansIn = JSON.parse(fs.readFileSync(sf, 'utf8'));
const info = probe(src);

const env = rmsEnvelope(src);
function motion(t0, t1) {
  const grab = t => spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', src, '-frames:v', '1', '-vf', 'scale=64:-2,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 24 }).stdout;
  const a = grab(t0), b = grab(t1); if (!a.length || a.length !== b.length) return 99;
  let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length;
}

// expand spans, optionally splitting at long pure-silence pauses with low motion
const spans = [];
for (const [a, b, tail = 0.15] of spansIn) {
  let cur = a;
  if (tighten) for (let i = a; i < b; i++) {
    const gap = words[i + 1].start - words[i].end;
    if (gap > tighten) {
      const m = motion(words[i].end, words[i + 1].start);
      if (m <= 14) { spans.push([cur, i, 0.12]); cur = i + 1; console.log(`  tightened ${gap.toFixed(2)}s pause after "${words[i].text}" (motion ${m.toFixed(1)})`); }
      else console.log(`  kept ${gap.toFixed(2)}s pause after "${words[i].text}" — speaker moves (motion ${m.toFixed(1)}), cutting it would jump`);
    }
  }
  spans.push([cur, b, tail]);
}

// Whisper's word times can be off by 0.1–0.3 s (more at zero-gap boundaries). Find the REAL acoustic edges:
// walk outward from the label until the level drops well below this word's own speech level for ≥30 ms.
const dbAt = t => { const i = Math.round((t - env[0].t) / 0.01); return env[Math.max(0, Math.min(env.length - 1, i))]?.db ?? -99; };
const speechDb = (w) => { const v = env.filter(x => x.t >= w.start && x.t <= w.end).map(x => x.db).sort((p, q) => q - p); return v.length ? v[Math.floor(v.length * 0.3)] : -30; };
function onset(w, lowBound) {
  const th = speechDb(w) - 12;
  for (let t = w.start + 0.02; t > Math.max(lowBound, w.start - 0.4); t -= 0.01) if (dbAt(t) < th && dbAt(t - 0.01) < th && dbAt(t - 0.02) < th) return t - 0.01;
  return Math.max(lowBound, w.start - 0.12);
}
function offset(w, highBound) {
  const th = speechDb(w) - 12;
  for (let t = w.end - 0.02; t < Math.min(highBound, w.end + 0.4); t += 0.01) if (dbAt(t) < th && dbAt(t + 0.01) < th && dbAt(t + 0.02) < th) return t + 0.01;
  return Math.min(highBound, w.end + 0.15);
}
const segs = spans.map(([a, b, tail]) => {
  const wa = words[a], wb = words[b], prev = words[a - 1], next = words[b + 1];
  const start = Math.max(0, onset(wa, prev ? prev.start + 0.08 : 0));
  const trueEnd = offset(wb, next ? next.end - 0.08 : info.duration);
  const end = Math.min(info.duration, trueEnd + Math.min(tail, 0.06));
  return { start: +start.toFixed(3), end: +end.toFixed(3), fadeOutFrom: +(Math.max(start, Math.min(end - 0.012, trueEnd - 0.01))).toFixed(3), text: words.slice(a, b + 1).map(w => w.text).join(' ') };
});

const fc = []; const n = segs.length;
segs.forEach((s, i) => {
  const d = s.end - s.start, fo = Math.max(0.012, s.end - s.fadeOutFrom);
  fc.push(`[0:v]trim=start=${s.start}:end=${s.end},setpts=PTS-STARTPTS[v${i}]`);
  fc.push(`[0:a]atrim=start=${s.start}:end=${s.end},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${(d - fo).toFixed(3)}:d=${fo.toFixed(3)}[a${i}]`);
});
fc.push(`${segs.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${n}:v=1:a=1[v][a]`);
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-filter_complex', fc.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', out]);
const o = probe(out);
console.log(`\ncut ${n} segment(s) → ${out}  (${o.duration}s, ${o.fps}fps; source ${info.fps}fps)`);
segs.forEach((s, i) => console.log(`  ${String(i + 1).padStart(2)}. ${s.start.toFixed(2)}–${s.end.toFixed(2)}  "${s.text.slice(0, 90)}${s.text.length > 90 ? '…' : ''}"`));
console.log('\nNext: re-transcribe the cut (prep.mjs does it) and read it — check the opener, every seam, no double-takes, and that it ends on a finished sentence.');
