#!/usr/bin/env node
// Keep a style's NOTES.md short: past MAX lines, move the oldest entries to NOTES-archive.md (nothing is deleted).
// Splits only before an entry line (a heading, a "- " line or a date). Safe to run every time.
// usage: node engine/scripts/notes-trim.mjs <style> [keep=120] [max=240]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const [style, keepArg, maxArg] = process.argv.slice(2);
if (!style) { console.error('usage: node engine/scripts/notes-trim.mjs <style> [keep] [max]'); process.exit(1); }
const keep = +(keepArg || 120), max = +(maxArg || 240);
const notes = path.join(ROOT, 'styles', style, 'NOTES.md');
if (!fs.existsSync(notes)) { console.log(`no styles/${style}/NOTES.md`); process.exit(0); }
const lines = fs.readFileSync(notes, 'utf8').split('\n');
if (lines.length <= max) { console.log(`NOTES.md ${lines.length} lines, nothing to archive`); process.exit(0); }
const isEntry = l => /^#{1,3} |^- |^\d{4}-\d{2}-\d{2}/.test(l);
// keep the file's header: everything before the first entry
let head = lines.findIndex((l, i) => i > 0 && isEntry(l)); if (head < 0) head = 0;
const cut = lines.findIndex((l, i) => i >= lines.length - keep && isEntry(l));
if (cut <= head) { console.log('no entry boundary to split at; left as is'); process.exit(0); }
const archive = path.join(path.dirname(notes), 'NOTES-archive.md');
const prev = fs.existsSync(archive) ? fs.readFileSync(archive, 'utf8') : `# ${style} NOTES archive (older entries moved from NOTES.md)\n`;
fs.writeFileSync(archive, prev.replace(/\n*$/, '\n\n') + lines.slice(head, cut).join('\n') + '\n');
fs.writeFileSync(notes, [...lines.slice(0, head), '_Older entries: NOTES-archive.md (search it when you need an old project)._', '', ...lines.slice(cut)].join('\n'));
console.log(`moved ${cut - head} lines to NOTES-archive.md`);
