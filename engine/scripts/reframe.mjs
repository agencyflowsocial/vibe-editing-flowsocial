#!/usr/bin/env node
// Horizontal (16:9) → vertical (9:16) that follows the speaker. Runs on this computer.
// usage: node engine/scripts/reframe.mjs <in.mp4> <out.mp4> [--center] [--zoom 1.0] [--eye 0.5]
//
// How it follows the speaker: HyperFrames' local person cut-out (`remove-background`) runs on a small copy of the video,
// we read the person's left/right edges on every frame, smooth them, reset at every camera cut (so each shot is framed on
// its own and nothing pans across a cut), then crop the full-quality video. --center skips tracking (a fixed centre crop).
// --zoom 1.2 crops tighter (1.0 = full height). Y stays locked; only X follows.
import fs from 'node:fs';
import path from 'node:path';
import { NPX, run, probe, tmpDir } from './lib.mjs';

const [src, out, ...rest] = process.argv.slice(2);
if (!out) { console.error('usage: reframe.mjs <in.mp4> <out.mp4> [--center] [--zoom 1.0] [--eye 0.5]'); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? +rest[i + 1] : d; };
const zoom = opt('--zoom', 1.0), eye = opt('--eye', 0.5);
const info = probe(src);
const ch = Math.round(info.height / zoom / 2) * 2, cw = Math.round(ch * 9 / 16 / 2) * 2;
const cy = Math.round(Math.max(0, Math.min(info.height - ch, (info.height - ch) * eye)));
const fps = Math.round(info.fps) || 30;
let xs = null;

if (!rest.includes('--center')) {
  const T = tmpDir();
  try {
    console.log('finding the speaker in every frame (local cut-out model; first run downloads it)…');
    run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vf', 'scale=480:-2,fps=10', '-an', path.join(T, 'small.mp4')]);
    run(NPX, ['--yes', 'hyperframes@latest', 'remove-background', path.join(T, 'small.mp4'), '-o', path.join(T, 'matte.webm')], { quiet: true });
    const det = run('ffmpeg', ['-hide_banner', '-c:v', 'libvpx-vp9', '-i', path.join(T, 'matte.webm'), '-vf', 'alphaextract,cropdetect=limit=0.25:round=2:reset=1,metadata=print', '-f', 'null', '-'], { allowFail: true }).err;
    const sw = 480, sc = info.width / sw;
    const x1 = [...det.matchAll(/lavfi\.cropdetect\.x1=(\d+)/g)].map(m => +m[1]);
    const x2 = [...det.matchAll(/lavfi\.cropdetect\.x2=(\d+)/g)].map(m => +m[1]);
    if (x1.length > 5) {
      // camera cuts → tracker resets
      const sd = run('ffmpeg', ['-hide_banner', '-i', path.join(T, 'small.mp4'), '-vf', "select='gt(scene,0.3)',showinfo", '-f', 'null', '-'], { allowFail: true }).err;
      const cuts = [...sd.matchAll(/pts_time:([\d.]+)/g)].map(m => Math.round(+m[1] * 10));
      const centres = x1.map((a, i) => ((a + (x2[i] ?? a)) / 2) * sc);
      // smooth inside each shot (1.2 s window) + dead-zone so tiny moves don't drift the frame
      const seg = [0, ...cuts, centres.length]; xs = new Array(centres.length);
      for (let s = 0; s < seg.length - 1; s++) {
        let held = null;
        for (let i = seg[s]; i < seg[s + 1]; i++) {
          const lo = Math.max(seg[s], i - 6), hi = Math.min(seg[s + 1] - 1, i + 6); let sum = 0;
          for (let k = lo; k <= hi; k++) sum += centres[k]; const m = sum / (hi - lo + 1);
          if (held == null || Math.abs(m - held) > cw * 0.06) held = held == null ? m : held + (m - held) * 0.35;
          xs[i] = Math.round(Math.max(0, Math.min(info.width - cw, held - cw / 2)));
        }
      }
    } else console.log('could not find a person — falling back to a centre crop');
  } catch (e) { console.log(`tracking unavailable (${e.message}) — falling back to a centre crop`); }
  fs.rmSync(T, { recursive: true, force: true });
}

const x0 = xs ? xs[0] : Math.round((info.width - cw) / 2);
const vf = [`crop=${cw}:${ch}:${x0}:${cy}`];
if (xs) {
  const cmds = xs.map((x, i) => `${(i / 10).toFixed(2)} crop x ${x};`).join('\n');
  const cf = out + '.cmds.txt'; fs.writeFileSync(cf, cmds);
  vf.unshift(`sendcmd=f='${cf.replace(/\\/g, '/').replace(/:/g, '\\:')}'`);
}
vf.push('scale=1080:1920', `fps=${fps}`, 'format=yuv420p');
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-vf', vf.join(','), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', out]);
if (xs) fs.rmSync(out + '.cmds.txt', { force: true });
console.log(`${out}  ${xs ? 'speaker-tracked' : 'centre crop'}, zoom ${zoom}, ${probe(out).duration}s — look at a few frames: head room, nobody cut off`);
