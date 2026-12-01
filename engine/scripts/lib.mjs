// Shared helpers for the engine scripts. Works on macOS and Windows (no shell features used).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = path.resolve(ENGINE, '..');
export const IS_WIN = process.platform === 'win32';
export const NPX = IS_WIN ? 'npx.cmd' : 'npx';

export function run(cmd, args, { quiet = false, allowFail = false, input } = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, input, shell: IS_WIN && cmd.endsWith('.cmd') });
  if (r.error && !allowFail) throw new Error(`could not run ${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !allowFail) {
    if (!quiet) process.stderr.write(r.stderr || '');
    throw new Error(`${cmd} ${args.slice(0, 4).join(' ')} … failed (exit ${r.status})`);
  }
  return { out: r.stdout || '', err: r.stderr || '', code: r.status };
}
export const has = (cmd, args = ['-version']) => { try { return run(cmd, args, { quiet: true, allowFail: true }).code === 0; } catch { return false; } };

export function probe(file) {
  const { out } = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=index,codec_type,width,height,r_frame_rate,color_transfer,sample_rate:stream_tags=rotate:stream_side_data=rotation', '-of', 'json', file]);
  const j = JSON.parse(out);
  const v = j.streams.find(s => s.codec_type === 'video') || {};
  const a = j.streams.find(s => s.codec_type === 'audio');
  const [n, d] = String(v.r_frame_rate || '30/1').split('/').map(Number);
  const rot = Math.abs(+(v.tags?.rotate ?? v.side_data_list?.find(x => x.rotation != null)?.rotation ?? 0));
  const swap = rot === 90 || rot === 270;
  return {
    duration: +(+j.format.duration).toFixed(3),
    width: swap ? v.height : v.width, height: swap ? v.width : v.height,
    fps: +(n / (d || 1)).toFixed(3), transfer: v.color_transfer || 'unknown',
    hdr: ['arib-std-b67', 'smpte2084'].includes(v.color_transfer), hasAudio: !!a,
  };
}

// HDR (iPhone HLG / PQ) → SDR bt709. zscale when ffmpeg has it, a simpler fallback otherwise.
export function tonemapFilter() {
  const filters = run('ffmpeg', ['-hide_banner', '-filters'], { quiet: true, allowFail: true }).out;
  if (/\bzscale\b/.test(filters)) return 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p';
  return 'colorspace=all=bt709:iall=bt2020:fast=1,format=yuv420p';
}

export function blackRanges(file, d = 0.1) {
  const { err } = run('ffmpeg', ['-hide_banner', '-i', file, '-vf', `blackdetect=d=${d}:pix_th=0.04`, '-an', '-f', 'null', '-'], { allowFail: true });
  return [...err.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(m => [+m[1], +m[2]]);
}

export function tmpDir(prefix = 've-') { return fs.mkdtempSync(path.join(os.tmpdir(), prefix)); }

// mono 16 kHz float RMS envelope in 10 ms windows → [{t, db}]
export function rmsEnvelope(file, start = 0, dur) {
  const args = ['-v', 'error', '-ss', String(start)]; if (dur) args.push('-t', String(dur));
  args.push('-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-');
  const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 30 });
  const buf = r.stdout; const n = Math.floor(buf.length / 4); const win = 160; const out = [];
  for (let i = 0; i + win <= n; i += win) { let s = 0; for (let k = 0; k < win; k++) { const x = buf.readFloatLE((i + k) * 4); s += x * x; } out.push({ t: start + i / 16000, db: 10 * Math.log10(s / win + 1e-12) }); }
  return out;
}

// Normalise any whisper-style JSON into [{text,start,end}] and merge split tokens ("pre-" + "construction", "1," + "600").
export function normaliseWords(raw) {
  let list = [];
  if (Array.isArray(raw)) list = raw.map(w => ({ text: w.text ?? w.word, start: w.start, end: w.end }));
  else if (raw.segments) for (const s of raw.segments) for (const w of s.words || []) list.push({ text: w.word ?? w.text, start: w.start, end: w.end });
  else if (raw.words) list = raw.words.map(w => ({ text: w.text ?? w.word, start: w.start, end: w.end }));
  list = list.filter(w => w.text != null).map(w => ({ text: String(w.text).trim(), start: +(+w.start || 0).toFixed(2), end: +(+w.end || 0).toFixed(2) })).filter(w => w.text);
  const o = [];
  for (const x of list) {
    const p = o[o.length - 1];
    if (p && (/-$/.test(p.text) || /^[-,.%!?]/.test(x.text) || (/^\d/.test(x.text) && /\d,$/.test(p.text)))) { p.text += x.text; p.end = x.end; }
    else o.push({ ...x });
  }
  return o;
}

export function readJSON(f, fallback) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fallback; } }
export const say = (...a) => console.log(...a);
