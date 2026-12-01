#!/usr/bin/env node
// Cut a b-roll stretch to 1080x1920 30fps SDR h264 (auto-rotates phone/drone footage, converts HDR).
// usage: node engine/scripts/cut-broll.mjs <src> <start_s> <dur_s> <out.mp4> [speed=1]   (speed 1.5 = 1.5x faster, still dur_s long)
import { run, probe, tonemapFilter } from './lib.mjs';
const [src, s, dur, out, sp = '1'] = process.argv.slice(2);
if (!out) { console.error('usage: cut-broll.mjs <src> <start_s> <dur_s> <out.mp4> [speed]'); process.exit(1); }
const info = probe(src);
const vf = [info.hdr ? tonemapFilter() : null, `setpts=PTS/${sp}`, 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920', 'fps=30', 'format=yuv420p'].filter(Boolean);
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', s, '-t', String(+dur * +sp), '-i', src, '-an', '-vf', vf.join(','),
  '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-g', '15', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out]);
console.log(`${out}  ${probe(out).duration}s`);
