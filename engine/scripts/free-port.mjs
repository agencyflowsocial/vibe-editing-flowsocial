#!/usr/bin/env node
// Print a free port for `npx hyperframes preview --port <N>` (not in use right now). Mac + Windows.
// usage: node engine/scripts/free-port.mjs [start=4310] [end=4399]
import net from 'node:net';
const start = +(process.argv[2] || 4310), end = +(process.argv[3] || 4399);
const free = p => new Promise(r => { const s = net.createServer().once('error', () => r(false)).once('listening', () => s.close(() => r(true))).listen(p, '127.0.0.1'); });
for (let p = start; p <= end; p++) if (await free(p)) { console.log(p); process.exit(0); }
console.error(`no free port in ${start}-${end}`); process.exit(1);
