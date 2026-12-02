#!/usr/bin/env node
// One-command check: build → lint → snapshot → contact-sheet path. Prints only what matters (errors, warnings, the
// sheet to LOOK at), so checking an edit stays short and cheap.
// usage: node engine/scripts/check.mjs <slug> <t1,t2,...>    snapshot those times (on a revision: only the changed moments)
//        node engine/scripts/check.mjs <slug> --inspect      clipping check instead (use when a sheet shows something cut off)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, NPX, run } from './lib.mjs';

const [slug, at] = process.argv.slice(2);
if (!slug || !at) { console.error('usage: node engine/scripts/check.mjs <slug> <t1,t2,...> | --inspect'); process.exit(1); }
const P = path.join(ROOT, 'projects', slug);
if (!fs.existsSync(path.join(P, 'edit.mjs'))) { console.error(`no projects/${slug}/edit.mjs`); process.exit(1); }

console.log('== build');
const b = run(process.execPath, [path.join(ROOT, 'engine', 'build.mjs'), slug], { allowFail: true });
if (b.code !== 0) { console.log((b.err || b.out).trim().split('\n').slice(-15).join('\n')); process.exit(2); }
console.log(b.out.trim().split('\n').filter(l => /built|warn|not found|⚠/i.test(l)).join('\n') || 'ok');

console.log('== lint');
const l = run(NPX, ['hyperframes', 'lint', P], { allowFail: true });
const lint = (l.out + l.err).split('\n').filter(x => x.trim() && !x.startsWith('◆'));
if (l.code === 0 && lint.some(x => /0 errors, 0 warnings/.test(x))) console.log('ok');
else { console.log(lint.slice(-25).join('\n')); if (l.code !== 0) { console.log('lint errors: fix them before snapshotting'); process.exit(2); } }

if (at === '--inspect') {
  console.log('== inspect (mid-swipe frames, count-ups and CTA "clipped_text" are known false positives)');
  const r = run(NPX, ['hyperframes', 'inspect', P, '--json', '--at-transitions'], { allowFail: true });
  try {
    const j = JSON.parse(r.out); const f = j.findings || j.issues || j.flags || [];
    console.log(f.length ? f.slice(0, 25).map(x => `${x.time ?? x.t ?? ''}s ${x.type ?? x.kind ?? ''} ${x.selector ?? x.id ?? ''} ${x.message ?? ''}`.trim()).join('\n') : 'no flags');
  } catch { console.log((r.out + r.err).slice(-1500)); }
  process.exit(0);
}

console.log('== snapshot');
const out = path.join(P, '.snaps', 'check');
fs.rmSync(out, { recursive: true, force: true });
const s = run(NPX, ['hyperframes', 'snapshot', P, '--no-end', '-o', out, '--at', at, '--timeout', '150000'], { allowFail: true });
if (s.code !== 0) { console.log((s.err || s.out).trim().split('\n').slice(-10).join('\n')); process.exit(3); }
const sheets = fs.existsSync(out) ? fs.readdirSync(out).filter(f => /^contact-sheet.*\.jpg$/.test(f)) : [];
console.log(sheets.length ? sheets.map(f => path.join(out, f)).join('\n') : `no contact sheet; stills are in ${out}`);
console.log('← look at the contact sheet(s), not each still');
