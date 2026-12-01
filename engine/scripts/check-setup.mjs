#!/usr/bin/env node
// Plain-English health check. usage: node engine/scripts/check-setup.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { ROOT, NPX, IS_WIN, run, has } from './lib.mjs';

const items = [];
const add = (name, ok, need, fix) => items.push({ name, ok, need, fix });
const nodeMajor = +process.versions.node.split('.')[0];
add('Node.js 22 or newer', nodeMajor >= 22, 'required', IS_WIN ? 'winget install OpenJS.NodeJS.LTS' : 'brew install node');
add('ffmpeg + ffprobe', has('ffmpeg') && has('ffprobe'), 'required', IS_WIN ? 'winget install Gyan.FFmpeg' : 'brew install ffmpeg');
let hf = false; try { hf = run(NPX, ['--yes', 'hyperframes@latest', '--version'], { quiet: true, allowFail: true }).code === 0; } catch { }
add('HyperFrames (video renderer)', hf, 'required', 'npx --yes hyperframes@latest doctor');
add('git', has('git', ['--version']), 'required', IS_WIN ? 'winget install Git.Git' : 'xcode-select --install');
const py = has(IS_WIN ? 'python' : 'python3', ['--version']);
add('Python 3 (only for Frame.io/Monday, YouTube posting)', py, 'optional', IS_WIN ? 'winget install Python.Python.3.12' : 'brew install python');
add('rclone (only for Google Drive downloads)', has('rclone', ['version']), 'optional', IS_WIN ? 'winget install Rclone.Rclone' : 'brew install rclone');
add('yt-dlp (only for YouTube links)', has('yt-dlp', ['--version']), 'optional', IS_WIN ? 'winget install yt-dlp.yt-dlp' : 'brew install yt-dlp');
const freeGB = (() => { try { const s = fs.statfsSync(ROOT); return Math.round(s.bavail * s.bsize / 1e9); } catch { return null; } })();
add(`Free disk space${freeGB != null ? ` (${freeGB} GB)` : ''}`, freeGB == null || freeGB >= 15, 'required', 'free up space — renders and footage need 15 GB+');
const styles = fs.readdirSync(path.join(ROOT, 'styles')).filter(d => !d.startsWith('_') && fs.existsSync(path.join(ROOT, 'styles', d, 'style.json')));
add(`Editing styles learned (${styles.join(', ') || 'none yet'})`, styles.length > 0, 'setup', 'put reference videos in references/<style-name>/ and say "learn my style"');

if (process.argv.includes('--json')) { console.log(JSON.stringify({ platform: process.platform, arch: os.arch(), items }, null, 2)); process.exit(0); }
console.log(`\nVibe Editing check — ${IS_WIN ? 'Windows' : process.platform === 'darwin' ? 'Mac' : process.platform} (${os.arch()})\n`);
for (const i of items) console.log(`${i.ok ? '✓' : i.need === 'required' ? '✗' : '–'} ${i.name}${i.ok ? '' : `   (${i.need}) fix: ${i.fix}`}`);
const missing = items.filter(i => !i.ok && i.need === 'required');
console.log(missing.length ? `\n${missing.length} required item(s) missing.` : '\nReady to edit.');
