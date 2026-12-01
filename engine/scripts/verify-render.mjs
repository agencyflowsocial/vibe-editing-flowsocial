#!/usr/bin/env node
// Check a finished render: duration, size, black frames (must be 0 unless intended), audio present, and a 12-frame sheet to LOOK at.
// usage: node engine/scripts/verify-render.mjs <render.mp4> [sheet.jpg]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { run, probe, blackRanges } from './lib.mjs';
const [f, sheetArg] = process.argv.slice(2);
if (!f || !fs.existsSync(f)) { console.error('usage: verify-render.mjs <render.mp4> [sheet.jpg]'); process.exit(1); }
const sheet = sheetArg || path.join(os.tmpdir(), `verify-${path.basename(f, path.extname(f)).replace(/\W+/g, '_')}.jpg`);
const i = probe(f);
const mb = (fs.statSync(f).size / 1048576).toFixed(1);
const black = blackRanges(f, 0.05);
console.log(`file:     ${f}`);
console.log(`size:     ${i.width}x${i.height} @ ${i.fps}fps, ${i.duration}s, ${mb} MB, colour ${i.transfer}`);
console.log(`audio:    ${i.hasAudio ? 'yes' : 'NO AUDIO ✗'}`);
console.log(`black:    ${black.length ? black.map(([a, b]) => `${a.toFixed(2)}–${b.toFixed(2)}`).join(', ') + ' ✗' : '0 ✓'}`);
const n = Math.max(1, Math.floor(i.duration * i.fps / 12));
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', f, '-vf', `select='not(mod(n\\,${n}))',scale=270:480,tile=6x2`, '-frames:v', '1', '-update', '1', sheet]);
console.log(`sheet:    ${sheet}   ← look at it: previews can be fine while a render is broken`);
process.exitCode = (!i.hasAudio || black.length) ? 2 : 0;
