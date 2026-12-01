#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
//  Vibe Editing graphics builder (brand-neutral)
//
//  projects/<slug>/edit.mjs  +  projects/<slug>/transcript.json  +  styles/<style>/style.json
//        → projects/<slug>/index.html   (a HyperFrames composition, rendered to MP4 by `npx hyperframes render`)
//
//  usage:  node engine/build.mjs <slug>            (run from the repo root, or pass a path)
//
//  Edit edit.mjs, never index.html — index.html is regenerated on every build.
//  Every colour, font, logo and caption setting comes from the style. Nothing is hard-coded to one brand.
// ─────────────────────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(ENGINE, '..');
const W = 1080, H = 1920;

// ── load project ─────────────────────────────────────────────────────────────
const arg = process.argv[2];
if (!arg) { console.error('usage: node engine/build.mjs <slug>'); process.exit(1); }
const P = fs.existsSync(arg) && fs.statSync(arg).isDirectory() ? path.resolve(arg) : path.join(ROOT, 'projects', arg);
if (!fs.existsSync(path.join(P, 'edit.mjs'))) { console.error(`no edit.mjs in ${P}`); process.exit(1); }
const E = (await import(pathToFileURL(path.join(P, 'edit.mjs')).href + '?t=' + Date.now())).default;
const words = fs.existsSync(path.join(P, 'transcript.json')) ? JSON.parse(fs.readFileSync(path.join(P, 'transcript.json'), 'utf8')) : [];
const meta = fs.existsSync(path.join(P, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(P, 'meta.json'), 'utf8')) : {};

// ── load style ───────────────────────────────────────────────────────────────
const styleName = E.style || meta.style;
if (!styleName) { console.error('edit.mjs must say which style to use: style: "<name>" (a folder in styles/)'); process.exit(1); }
const SD = path.join(ROOT, 'styles', styleName);
if (!fs.existsSync(path.join(SD, 'style.json'))) { console.error(`style "${styleName}" not found (expected styles/${styleName}/style.json)`); process.exit(1); }
const S = deepMerge(JSON.parse(fs.readFileSync(path.join(ENGINE, 'default-style.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(SD, 'style.json'), 'utf8')));
const theme = E.theme && S.themes?.[E.theme] ? deepMerge(S, S.themes[E.theme]) : S;
const C = theme.colors, CAP = deepMerge(theme.captions, E.captions || {}), SAFE = theme.safeZone, MO = theme.motion;

const DUR = +(E.duration ?? meta.duration ?? (words.length ? words[words.length - 1].end + 0.6 : 10)).toFixed(3);
const SRC = E.src ?? 'src.mp4';
const AUDIO = E.audio ?? 'audio.m4a';

// ── helpers ──────────────────────────────────────────────────────────────────
function deepMerge(a, b) {
  if (Array.isArray(b) || typeof b !== 'object' || b === null) return b ?? a;
  const o = { ...(a || {}) };
  for (const k of Object.keys(b)) o[k] = (typeof b[k] === 'object' && b[k] && !Array.isArray(b[k]) && typeof a?.[k] === 'object') ? deepMerge(a[k], b[k]) : b[k];
  return o;
}
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9$%.,']/g, '').replace(/[.,]+$/, '');
const r3 = n => Math.round(n * 1000) / 1000;
// '@word' → time of the first spoken word at/after `after` that matches; '@word+0.2' offsets; numbers pass through.
function at(v, after = 0) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string' || !v.startsWith('@')) throw new Error(`bad time "${v}" — use a number or '@word'`);
  const m = v.slice(1).match(/^(.*?)([+-]\d*\.?\d+)?$/);
  const target = norm(m[1]), off = m[2] ? +m[2] : 0;
  const w = words.find(w => w.start >= after - 0.05 && norm(w.text) === target)
        ?? words.find(w => w.start >= after - 0.05 && norm(w.text).startsWith(target));
  if (!w) throw new Error(`word "@${m[1]}" not found after t=${after} — check the spelling in transcript.json or pass a number`);
  return r3(w.start + off);
}
const asset = p => p; // paths are relative to the project folder

const H_ = [];   // root-level html (inside #main)
const A = [];    // GSAP lines on the main timeline
const CSS = [];  // extra css
let track = 10;  // timed clips need their own tracks when they can overlap
let uid = 0;
const id = p => `${p}${++uid}`;
const T = (sel, vars, t) => A.push(`tl.to(${JSON.stringify(sel)}, ${JSON.stringify(vars)}, ${r3(t)});`);
const F = (sel, from, to, t) => A.push(`tl.fromTo(${JSON.stringify(sel)}, ${JSON.stringify(from)}, ${JSON.stringify(to)}, ${r3(t)});`);
const SET = (sel, vars, t) => A.push(`tl.set(${JSON.stringify(sel)}, ${JSON.stringify(vars)}, ${r3(t)});`);

// full-screen windows (so captions/matte know when footage is covered); CTA windows (captions move above the button)
const fullWindows = [];
const ctaWindows = [];

// Full-screen scene in/out. enter: 'up' (default) | 'right' | 'left' | 'down' | 'fade' | 'flash' | 'cut'; exit: 'up' | 'left' | 'right' | 'down' | 'fade' | 'cut'
function fullIn(sel, sc) {
  const d = MO.enter, e = sc.enter || 'up';
  if (e === 'cut') return SET(sel, { opacity: 1, x: 0, y: 0 }, sc.t0);
  if (e === 'fade') return F(sel, { opacity: 0 }, { opacity: 1, duration: d * 0.8, ease: 'power2.out' }, sc.t0);
  if (e === 'flash') { flash(sc.t0); return SET(sel, { opacity: 1, x: 0, y: 0 }, sc.t0); }
  const from = { up: { y: H }, down: { y: -H }, right: { x: W }, left: { x: -W } }[e];
  F(sel, { opacity: 1, ...from }, { x: 0, y: 0, duration: d, ease: MO.ease }, sc.t0 - d * 0.55);
}
function fullOut(sel, sc) {
  const d = MO.exit, e = sc.exit || 'up';
  if (e === 'cut') return SET(sel, { opacity: 0 }, sc.t1);
  if (e === 'fade') return T(sel, { opacity: 0, duration: d * 0.8, ease: 'power2.in' }, sc.t1 - d * 0.8);
  const to = { up: { y: -H }, down: { y: H }, left: { x: -W }, right: { x: W } }[e];
  T(sel, { ...to, duration: d, ease: MO.easeIn }, sc.t1 - d * 0.45);
  SET(sel, { opacity: 0 }, sc.t1 + d * 0.6);
}
function flash(t) { const f = id('fl'); H_.push(`<div id="${f}" class="flash"></div>`); F('#' + f, { opacity: 0 }, { opacity: 1, duration: 0.08 }, t - 0.08); T('#' + f, { opacity: 0, duration: 0.35, ease: 'power1.out' }, t); }
function popIn(sel, t, extra = {}) { F(sel, { opacity: 0, scale: 0.85, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.8)', ...extra }, t); }
function fadeUp(sel, t, d = 0.5) { F(sel, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: d, ease: 'power3.out' }, t); }
function outAll(sel, t) { T(sel, { opacity: 0, y: -20, duration: 0.3, ease: 'power2.in', stagger: 0.04 }, t - 0.3); }
// kinetic title: each word a span that rises in; '/' = line break
function kinetic(text, cls = 'k-title fit') { return `<div class="${cls}">${String(text).split('/').map(l => `<div class="kl">${l.trim().split(/\s+/).map(w => `<span class="kw">${esc(w)}</span>`).join(' ')}</div>`).join('')}</div>`; }
function kineticIn(sel, t, step = 0.07) { F(`${sel} .kw`, { opacity: 0, y: 60, rotate: 3 }, { opacity: 1, y: 0, rotate: 0, duration: 0.55, ease: 'power3.out', stagger: step }, t); }
function chips(list, cls = '') { return list?.length ? `<div class="chips ${cls}">${list.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div>` : ''; }
// timed video (must be a direct clip, wrapped by a non-timed div we can animate)
function videoClip(src, t0, t1, { mediaStart = 0, cls = 'vfill', loop = false } = {}) {
  const v = id('v');
  return `<video id="${v}" class="clip ${cls}" src="${esc(asset(src))}" data-start="${r3(t0)}" data-duration="${r3(t1 - t0)}" data-media-start="${r3(mediaStart)}" data-track-index="${++track}" muted playsinline></video>`;
}
function mediaBox(src, t0, t1, cls = 'vfill', mediaStart = 0) {
  if (!src) return '';
  return /\.(mp4|mov|webm|m4v)$/i.test(src) ? videoClip(src, t0, t1, { cls, mediaStart }) : `<img class="${cls}" src="${esc(asset(src))}">`;
}
function countUp(sel, num, t, d = 1.2) {
  const n = String(num), dec = (n.split('.')[1] || '').length;
  A.push(`(function(){var o={v:0},el=document.querySelector(${JSON.stringify(sel)});tl.to(o,{v:${+String(num).replace(/,/g, '')},duration:${d},ease:'power2.out',onUpdate:function(){el.textContent=o.v.toLocaleString('en-US',{minimumFractionDigits:${dec},maximumFractionDigits:${dec}})}},${r3(t)});})();`);
}

// ── scenes ───────────────────────────────────────────────────────────────────
const sceneHandlers = {
  // Full-screen b-roll (video or photo) with optional kicker / kinetic title / count-up / chips. `beats` change the
  // media + text every few seconds so long overlays keep evolving.
  broll(sc) {
    const s = id('br');
    const beats = sc.beats?.length ? sc.beats : [{ ...sc, t: sc.t0 }];
    const parts = beats.map((b, i) => {
      const bt = i === 0 ? sc.t0 : at(b.t, sc.t0), bn = i + 1 < beats.length ? at(beats[i + 1].t, sc.t0) : sc.t1;
      b._t = bt; b._n = bn; b._id = `${s}b${i}`;
      return `<div class="beat" id="${b._id}">
        <div class="bm">${mediaBox(b.video || b.image, Math.max(0, bt - 0.6), bn + 0.6, 'vfill', b.mediaStart || 0)}</div>
        <div class="shade ${sc.shade || ''}"></div>
        <div class="btext" style="top:${b.top ?? sc.top ?? 520}px">
          ${b.kicker ? `<div class="kicker">${esc(b.kicker)}</div>` : ''}
          ${b.title ? kinetic(b.title) : ''}
          ${b.num != null ? `<div class="bignum fit"><span class="pre">${esc(b.prefix || '')}</span><span class="n">${esc(b.from ?? 0)}</span><span class="suf">${esc(b.suffix || '')}</span></div>` : ''}
          ${b.label ? `<div class="label">${esc(b.label)}</div>` : ''}
          ${chips(b.chips)}
        </div></div>`;
    });
    H_.push(`<div id="${s}" class="full scene broll">${parts.join('')}</div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    beats.forEach((b, i) => {
      const sel = '#' + b._id;
      if (i > 0) F(sel, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' }, b._t - 0.25); else SET(sel, { opacity: 1 }, sc.t0 - 1);
      if (i < beats.length - 1) T(sel, { opacity: 0, duration: 0.4 }, b._n - 0.2);
      const tt = i === 0 ? sc.t0 + 0.25 : b._t + 0.15;
      if (b.kicker) fadeUp(`${sel} .kicker`, tt);
      if (b.title) kineticIn(sel, tt + 0.1);
      if (b.num != null) { fadeUp(`${sel} .bignum`, tt + 0.1); countUp(`${sel} .bignum .n`, b.num, tt + 0.15, b.countDur || 1.2); }
      if (b.label) fadeUp(`${sel} .label`, tt + 0.3);
      if (b.chips) popIn(`${sel} .chip`, tt + 0.45, { stagger: 0.12 });
      A.push(`tl.fromTo(${JSON.stringify(sel + ' .bm')}, {scale:1.0}, {scale:1.08, duration:${r3(b._n - b._t + 1)}, ease:'none'}, ${r3(b._t - 0.5)});`);
    });
    fullOut('#' + s, sc);
  },

  // Paper background, a photo/video card, kinetic headline. `beats` swap the card + text.
  card(sc) {
    const s = id('cd');
    const beats = sc.beats?.length ? sc.beats : [{ ...sc, t: sc.t0 }];
    const parts = beats.map((b, i) => {
      const bt = i === 0 ? sc.t0 : at(b.t, sc.t0), bn = i + 1 < beats.length ? at(beats[i + 1].t, sc.t0) : sc.t1;
      b._t = bt; b._n = bn; b._id = `${s}b${i}`;
      return `<div class="beat" id="${b._id}">
        ${b.over ? `<div class="over">${esc(b.over)}</div>` : ''}
        ${b.title ? kinetic(b.title, 'k-title ink fit') : ''}
        <div class="pcard">${mediaBox(b.video || b.image, Math.max(0, bt - 0.6), bn + 0.6, 'vfill', b.mediaStart || 0)}${b.tag ? `<span class="tag">${esc(b.tag)}</span>` : ''}</div>
        ${b.bottom ? `<div class="bottom fit">${esc(b.bottom)}</div>` : ''}
        ${chips(b.chips)}
      </div>`;
    });
    H_.push(`<div id="${s}" class="full scene card paper">${parts.join('')}</div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    beats.forEach((b, i) => {
      const sel = '#' + b._id;
      if (i > 0) F(sel, { opacity: 0, x: 80 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' }, b._t - 0.2); else SET(sel, { opacity: 1 }, sc.t0 - 1);
      if (i < beats.length - 1) T(sel, { opacity: 0, x: -80, duration: 0.4, ease: 'power2.in' }, b._n - 0.25);
      const tt = i === 0 ? sc.t0 + 0.2 : b._t + 0.1;
      if (b.over) fadeUp(`${sel} .over`, tt);
      if (b.title) kineticIn(sel, tt + 0.05);
      popIn(`${sel} .pcard`, tt + 0.2);
      if (b.bottom) fadeUp(`${sel} .bottom`, tt + 0.45);
      if (b.chips) popIn(`${sel} .chip`, tt + 0.6, { stagger: 0.1 });
    });
    fullOut('#' + s, sc);
  },

  // The speaker's own footage shrinks into a card at the top; items pop in as pills below, each on its spoken word.
  list(sc) {
    const s = id('ls');
    const items = sc.items.map(it => typeof it === 'string' ? { text: it } : it);
    H_.push(`<div id="${s}" class="full scene list paper">
      ${sc.title ? kinetic(sc.title, 'k-title ink fit') : ''}
      <div class="footcard">${videoClip(SRC, sc.t0 - 0.6, sc.t1 + 0.6, { mediaStart: sc.t0 - 0.6, cls: 'vfill' })}</div>
      <div class="pills ${sc.cols === 1 ? 'one' : ''}">${items.map(it => `<div class="pill"><span class="dot"></span><span class="pt fit">${esc(it.text)}</span></div>`).join('')}</div>
    </div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    if (sc.title) kineticIn('#' + s, sc.t0 + 0.2);
    popIn(`#${s} .footcard`, sc.t0 + 0.1);
    items.forEach((it, i) => popIn(`#${s} .pill:nth-child(${i + 1})`, it.t != null ? at(it.t, sc.t0) : sc.t0 + 0.5 + i * 0.35));
    fullOut('#' + s, sc);
  },

  // Footage drops into the lower half; a media card with title/tag/chips takes the top half.
  split(sc) {
    const s = id('sp');
    H_.push(`<div id="${s}" class="full scene split paper">
      <div class="top">${mediaBox(sc.video || sc.image, sc.t0 - 0.6, sc.t1 + 0.6, 'vfill', sc.mediaStart || 0)}<div class="shade"></div>
        <div class="sptext">${sc.tag ? `<span class="tag">${esc(sc.tag)}</span>` : ''}${sc.title ? kinetic(sc.title) : ''}${chips(sc.chips)}</div></div>
      <div class="bot">${videoClip(SRC, sc.t0 - 0.6, sc.t1 + 0.6, { mediaStart: sc.t0 - 0.6, cls: 'vfill' })}</div>
    </div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    if (sc.tag) popIn(`#${s} .tag`, sc.t0 + 0.2);
    if (sc.title) kineticIn('#' + s, sc.t0 + 0.3);
    if (sc.chips) popIn(`#${s} .chip`, sc.t0 + 0.7, { stagger: 0.12 });
    fullOut('#' + s, sc);
  },

  // Big count-up number (prices, stats). prefix '$', suffix '%' / 'K' / '+', label under it, chips.
  stat(sc) {
    const s = id('st');
    const bg = sc.video || sc.image;
    H_.push(`<div id="${s}" class="full scene stat ${bg ? '' : 'brandbg'}">
      ${bg ? `<div class="bm">${mediaBox(bg, sc.t0 - 0.6, sc.t1 + 0.6)}</div><div class="shade"></div>` : ''}
      <div class="stwrap">${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ''}
        <div class="bignum huge fit"><span class="pre">${esc(sc.prefix || '')}</span><span class="n">0</span><span class="suf">${esc(sc.suffix || '')}</span></div>
        ${sc.label ? `<div class="label">${esc(sc.label)}</div>` : ''}${chips(sc.chips)}</div></div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    const t = sc.t != null ? at(sc.t, sc.t0) : sc.t0 + 0.2;
    if (sc.kicker) fadeUp(`#${s} .kicker`, sc.t0 + 0.15);
    fadeUp(`#${s} .bignum`, t); countUp(`#${s} .bignum .n`, sc.num, t + 0.05, sc.countDur || 1.4);
    if (sc.label) fadeUp(`#${s} .label`, t + 0.4);
    if (sc.chips) popIn(`#${s} .chip`, t + 0.7, { stagger: 0.12 });
    fullOut('#' + s, sc);
  },

  // Full-screen statement. Words rise in on their spoken times when `t: '@word'` is given per line.
  title(sc) {
    const s = id('ti');
    const lines = (sc.lines || [{ text: sc.text }]).map(l => typeof l === 'string' ? { text: l } : l);
    H_.push(`<div id="${s}" class="full scene title ${sc.bg === 'paper' ? 'paper' : 'brandbg'}">${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ''}
      ${lines.map((l, i) => `<div class="tline l${i} ${l.v || ''} fit">${esc(l.text)}</div>`).join('')}</div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    if (sc.kicker) fadeUp(`#${s} .kicker`, sc.t0 + 0.1);
    lines.forEach((l, i) => F(`#${s} .l${i}`, { opacity: 0, y: 50, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out' }, l.t != null ? at(l.t, sc.t0) : sc.t0 + 0.2 + i * 0.35));
    fullOut('#' + s, sc);
  },

  // Logo lockup. Uses the style's logo unless `logo` is given.
  brand(sc) {
    const s = id('bd');
    const logo = sc.logo || theme.brand?.logo;
    H_.push(`<div id="${s}" class="full scene brandscene ${sc.bg === 'paper' ? 'paper' : 'brandbg'}">
      ${logo ? `<img class="logo" src="${esc(logo)}">` : ''}
      ${sc.name ?? theme.brand?.name ? `<div class="bname">${esc(sc.name ?? theme.brand.name)}</div>` : ''}
      ${sc.tagline ?? theme.brand?.tagline ? `<div class="btag">${esc(sc.tagline ?? theme.brand.tagline)}</div>` : ''}</div>`);
    fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]);
    F(`#${s} .logo`, { opacity: 0, scale: 0.6, rotate: -8 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.8, ease: 'back.out(1.6)' }, sc.t0 + 0.15);
    fadeUp(`#${s} .bname`, sc.t0 + 0.5); fadeUp(`#${s} .btag`, sc.t0 + 0.7);
    fullOut('#' + s, sc);
  },

  // Call-to-action button over footage, tap + ripple on the spoken word.
  cta(sc) {
    const s = id('ct');
    const ctop = sc.top ?? CAP.ctaTop ?? 1240;
    ctaWindows.push([sc.t0, sc.t1, sc.captionTop ?? CAP.topAboveCta ?? ctop - 150]);
    H_.push(`<div id="${s}" class="ov cta" style="top:${ctop}px">
      ${sc.over ? `<div class="ctaover">${esc(sc.over)}</div>` : ''}
      <div class="btn"><span class="ico">${sc.icon ?? '→'}</span><span class="bt fit">${esc(sc.text)}</span><span class="ripple"></span></div>
      <div class="finger"></div></div>`);
    popIn('#' + s, sc.t0);
    if (sc.over) fadeUp(`#${s} .ctaover`, sc.t0 + 0.1);
    const tap = sc.tapT != null ? at(sc.tapT, sc.t0) : sc.t0 + 1;
    F(`#${s} .finger`, { opacity: 0, x: 140, y: 160 }, { opacity: 1, x: 0, y: 0, duration: 0.45, ease: 'power2.out' }, tap - 0.5);
    T(`#${s} .btn`, { scale: 0.93, duration: 0.09, yoyo: true, repeat: 1 }, tap);
    F(`#${s} .ripple`, { opacity: 0.7, scale: 0 }, { opacity: 0, scale: 3, duration: 0.7, ease: 'power2.out' }, tap);
    T(`#${s} .finger`, { opacity: 0, duration: 0.3 }, tap + 0.5);
    T('#' + s, { opacity: 0, y: 30, duration: 0.35, ease: 'power2.in' }, sc.t1 - 0.35);
  },

  // Name + role bar.
  lowerThird(sc) {
    const s = id('lt');
    H_.push(`<div id="${s}" class="ov lower" style="top:${sc.top ?? 1180}px"><div class="lbar"></div><div class="lname fit">${esc(sc.name)}</div>${sc.role ? `<div class="lrole">${esc(sc.role)}</div>` : ''}</div>`);
    F(`#${s} .lbar`, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, sc.t0);
    fadeUp(`#${s} .lname`, sc.t0 + 0.15); fadeUp(`#${s} .lrole`, sc.t0 + 0.3);
    outAll(`#${s} > *`, sc.t1);
  },

  // Small corner/top chip over footage (e.g. "PRIVATE VIEWING", "STEP 2").
  badge(sc) {
    const s = id('bg');
    H_.push(`<div id="${s}" class="ov badge" style="top:${sc.top ?? 300}px">${esc(sc.text)}</div>`);
    popIn('#' + s, sc.t0); T('#' + s, { opacity: 0, scale: 0.9, duration: 0.3 }, sc.t1 - 0.3);
  },

  flash(sc) { flash(at(sc.t ?? sc.t0)); },

  // A one-off graphic written for this video: { html, css, js, full: true }. In `js`, use tl, t0, t1, root (the
  // scene's selector) and the helpers fadeUp/popIn/kineticIn as strings, e.g. "tl.from(root+' .x',{opacity:0},t0+0.3)".
  custom(sc) {
    const s = id('cu');
    H_.push(`<div id="${s}" class="${sc.full ? 'full scene' : 'ov'} custom ${sc.cls || ''}">${sc.html || ''}</div>`);
    if (sc.css) CSS.push(sc.css.replaceAll('ROOT', '#' + s));
    if (sc.full) { fullIn('#' + s, sc); fullWindows.push([sc.t0, sc.t1]); } else popIn('#' + s, sc.t0);
    if (sc.js) A.push(`(function(root,t0,t1){${sc.js}})(${JSON.stringify('#' + s)},${sc.t0},${sc.t1});`);
    if (sc.full) fullOut('#' + s, sc); else T('#' + s, { opacity: 0, duration: 0.3 }, sc.t1 - 0.3);
  },
};
sceneHandlers.price = sc => sceneHandlers.stat({ prefix: '$', ...sc });
sceneHandlers.gallery = sceneHandlers.broll;
sceneHandlers.pills = sceneHandlers.list;

for (const sc of E.scenes || []) {
  const h = sceneHandlers[sc.type];
  if (!h) throw new Error(`unknown scene type "${sc.type}" — see engine/SCENES.md`);
  sc.t0 = at(sc.t0); sc.t1 = sc.t1 != null ? at(sc.t1, sc.t0) : DUR;
  h(sc);
}

// ── comment bubble ("Reply to X's comment") ──────────────────────────────────
if (E.comment) {
  const c = E.comment, s = 'cmt';
  c.t0 = at(c.t0); c.t1 = at(c.t1, c.t0);
  H_.push(`<div id="${s}" class="ov bubble" style="top:${c.top ?? 300}px"><div class="bh">Reply to <b>${esc(c.handle)}</b>'s comment</div><div class="bb fit">${esc(c.text)}</div></div>`);
  if (c.from) F('#' + s, { opacity: 0, scale: 0.2, x: c.from[0] - W / 2, y: c.from[1] - (c.top ?? 300) }, { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.6, ease: 'back.out(1.4)' }, c.t0);
  else popIn('#' + s, c.t0);
  T('#' + s, { opacity: 0, y: -20, duration: 0.35 }, c.t1 - 0.35);
  if (c.sfx !== false && theme.sfx?.notify) (E.sfx ||= []).push({ src: theme.sfx.notify, t: c.t0, volume: 0.6 });
}

// ── captions ─────────────────────────────────────────────────────────────────
// mode 'word'  : one word at a time (ALL CAPS by default)
// mode 'chunk' : 3–5 word one-line groups (pill or plain), never ending on a weak word, never crossing a sentence end
// phrase groups: big emphasis lines that fade in word by word as spoken and fade out in reverse
const CH = [];  // caption html
const CA = [];  // caption timeline lines
const capTop = t => { const r = (CAP.ranges || []).find(r => t >= r.t0 && t < r.t1); if (r) return r.top; const c = ctaWindows.find(([a, b]) => t >= a - 0.3 && t < b); return c ? c[2] : (fullWindows.some(([a, b]) => t >= a && t < b) ? (CAP.topOverGraphics ?? CAP.top) : CAP.top); };
const hidden = t => (CAP.hide || []).some(([a, b]) => t >= a && t < b) || CAP.mode === 'none';
const phraseGroups = (CAP.groups || []).map(g => ({ ...g, t0: at(g.t0), t1: at(g.t1, at(g.t0)) }));
const inPhrase = t => phraseGroups.some(g => t >= g.t0 - 0.05 && t < g.t1);
const tx = w => CAP.case === 'upper' ? w.toUpperCase() : CAP.case === 'lower' ? w.toLowerCase() : w;
const clean = w => CAP.punctuation === false ? w.replace(/[.,!?;:]+$/g, '') : w;
const WEAK = new Set(['of', 'the', 'to', 'a', 'an', 'if', 'and', 'or', 'in', 'i', 'but', 'so', 'for', 'with', 'my', 'your', 'at', 'on']);
const emph = new Set((CAP.emphasis || []).map(norm));
const isEmph = w => emph.has(norm(w)) || (CAP.emphasizeNumbers !== false && /\d|\$|%/.test(w));

const live = words.filter(w => w.start < DUR && !inPhrase(w.start) && !hidden(w.start));
if (CAP.mode === 'word') {
  live.forEach((w, i) => {
    const n = live[i + 1], end = Math.min(n ? n.start : DUR, w.end + (CAP.hold ?? 0.6), DUR);
    const cid = `w${i}`;
    CH.push(`<div id="${cid}" class="cap cword ${isEmph(w.text) ? 'em' : ''}" style="top:${capTop(w.start)}px"><span class="ct fit">${esc(tx(clean(w.text)))}</span></div>`);
    CA.push(`ct.set('#${cid}',{opacity:1},${r3(w.start)});ct.fromTo('#${cid} .ct',{scale:${CAP.popFrom ?? 0.9}},{scale:1,duration:0.12,ease:'power2.out'},${r3(w.start)});ct.set('#${cid}',{opacity:0},${r3(end)});`);
  });
} else if (CAP.mode === 'chunk') {
  const groups = []; let g = [];
  const maxW = CAP.maxWords ?? 5, minW = CAP.minWords ?? 3;
  live.forEach((w, i) => {
    g.push(w);
    const n = live[i + 1];
    const sentenceEnd = /[.?!]$/.test(w.text), gap = n ? n.start - w.end : 99;
    const full = g.length >= maxW, enough = g.length >= minW;
    const weak = WEAK.has(norm(w.text));
    if (!n || sentenceEnd || gap > 0.6 || (full && !weak) || (enough && /,$/.test(w.text) && !weak) || g.length >= maxW + 2) { groups.push(g); g = []; }
  });
  if (g.length) groups.push(g);
  // merge 1–2 word orphans into neighbours when they don't cross a sentence end
  for (let i = groups.length - 1; i > 0; i--) if (groups[i].length < 3 && !/[.?!]$/.test(groups[i - 1].at(-1).text) && groups[i - 1].length + groups[i].length <= maxW + 1) { groups[i - 1].push(...groups[i]); groups.splice(i, 1); }
  groups.forEach((gr, i) => {
    const n = groups[i + 1], t0 = gr[0].start, last = gr.at(-1);
    const end = Math.min(n && n[0].start - last.end < 0.5 ? n[0].start : last.end + 0.35, DUR);
    const cid = `c${i}`;
    CH.push(`<div id="${cid}" class="cap cchunk ${CAP.pill ? 'cpill' : ''}" style="top:${capTop(t0)}px"><span class="ct fit">${gr.map(w => `<span class="${isEmph(w.text) ? 'em' : ''}">${esc(tx(clean(w.text)).replace(/[–—]/g, ','))}</span>`).join(' ')}</span></div>`);
    CA.push(`ct.set('#${cid}',{opacity:1},${r3(t0)});ct.fromTo('#${cid} .ct',{scale:${CAP.popFrom ?? 0.92}},{scale:1,duration:0.13,ease:'power2.out'},${r3(t0)});ct.set('#${cid}',{opacity:0},${r3(end)});`);
  });
}
phraseGroups.forEach((g, gi) => {
  const gid = `ph${gi}`;
  const lines = g.lines.map(l => typeof l === 'string' ? { text: l } : l);
  CH.push(`<div id="${gid}" class="cap phrase" style="top:${g.top ?? CAP.phraseTop ?? capTop(g.t0)}px">${lines.map((l, li) => `<div class="pl ${l.v || 'light'} fit">${l.text.split('/').map(seg => `<div class="pseg">${seg.trim().split(/\s+/).map(w => `<span class="pw">${esc(l.v && /caps/i.test(l.v) ? w.toUpperCase() : w)}</span>`).join(' ')}</div>`).join('')}</div>`).join('')}</div>`);
  CA.push(`ct.set('#${gid}',{opacity:1},${r3(g.t0 - 0.05)});`);
  let cursor = g.t0;
  lines.forEach((l, li) => {
    const lt = l.t != null ? at(l.t, cursor) : cursor;
    const ws = l.text.replace(/\//g, ' ').split(/\s+/);
    // each word appears on its own spoken time when found, else staggers
    let wt = lt;
    ws.forEach((w, wi) => {
      const found = words.find(x => x.start >= wt - 0.05 && x.start < g.t1 && norm(x.text) === norm(w));
      const t = found ? found.start : wt + 0.12; wt = t + 0.01;
      CA.push(`ct.fromTo(document.querySelectorAll('#${gid} .pl')[${li}].querySelectorAll('.pw')[${wi}],{opacity:0,y:24,filter:'blur(6px)'},{opacity:1,y:0,filter:'blur(0px)',duration:0.28,ease:'power2.out'},${r3(t)});`);
    });
    cursor = wt;
  });
  CA.push(`ct.to(Array.from(document.querySelectorAll('#${gid} .pw')).reverse(),{opacity:0,y:-16,filter:'blur(6px)',duration:0.22,stagger:0.025,ease:'power2.in'},${r3(g.t1 - 0.35)});ct.set('#${gid}',{opacity:0},${r3(g.t1 + 0.2)});`);
});

// ── matte (captions behind the speaker's head) ───────────────────────────────
let matteHtml = '';
if (E.matte) {
  matteHtml = `<div id="mattewrap" class="wrap" style="z-index:40">${videoClip(E.matte, 0, DUR, { cls: 'vfill matte' })}</div>`;
  for (const [a, b] of fullWindows) { T('#mattewrap', { opacity: 0, duration: 0.25 }, a - 0.3); T('#mattewrap', { opacity: 1, duration: 0.25 }, b + 0.2); }
}

// ── punch-ins (off unless the style or edit asks) ────────────────────────────
for (const z of E.punch || []) { const t0 = at(z.t0), t1 = at(z.t1, t0); T('#footwrap', { scale: z.scale ?? 1.12, duration: z.ease === 'cut' ? 0.01 : 0.35, ease: 'power2.out' }, t0); T('#footwrap', { scale: 1, duration: 0.01 }, t1); if (E.matte) { T('#mattewrap', { scale: z.scale ?? 1.12, duration: z.ease === 'cut' ? 0.01 : 0.35 }, t0); T('#mattewrap', { scale: 1, duration: 0.01 }, t1); } }

// ── audio ────────────────────────────────────────────────────────────────────
const audio = [`<audio id="voice" src="${esc(AUDIO)}" data-start="0" data-duration="${DUR}" data-track-index="1" data-volume="${E.voiceVolume ?? 1}"></audio>`];
if (E.music) audio.push(`<audio id="music" src="${esc(E.music.src)}" data-start="${E.music.t0 ?? 0}" data-duration="${r3(DUR - (E.music.t0 ?? 0))}" data-media-start="${E.music.mediaStart ?? 0}" data-track-index="2" data-volume="${E.music.volume ?? theme.music?.volume ?? 0.08}" data-fade-in="${E.music.fadeIn ?? 0.3}" data-fade-out="${E.music.fadeOut ?? 1.5}"></audio>`);
(E.sfx || []).forEach((x, i) => { const t = at(x.t); audio.push(`<audio id="sfx${i}" src="${esc(x.src)}" data-start="${r3(t)}" data-track-index="${++track}" data-volume="${x.volume ?? 0.5}"></audio>`); });

// ── fonts + css vars ─────────────────────────────────────────────────────────
const fontFaces = (theme.fonts?.files || []).map(f => `@font-face{font-family:'${f.family}';src:url('${f.src}');font-weight:${f.weight ?? 400};font-style:${f.style ?? 'normal'};}`).join('\n');
const vars = `:root{--primary:${C.primary};--accent:${C.accent};--paper:${C.paper};--ink:${C.ink};--text:${C.text};--shade:${C.shade};
--font:'${theme.fonts.body}',sans-serif;--display:'${theme.fonts.display}',sans-serif;--radius:${theme.shape.radius}px;
--cap-size:${CAP.size}px;--cap-weight:${CAP.weight};--cap-color:${CAP.color};--cap-em:${CAP.emphasisColor};--cap-stroke:${CAP.stroke ?? 0}px;--cap-stroke-color:${CAP.strokeColor ?? '#000'};--cap-shadow:${CAP.shadow ?? 'none'};
--cap-pill:${CAP.pillColor ?? C.accent};--cap-pill-text:${CAP.pillTextColor ?? C.ink};--cap-track:${CAP.letterSpacing ?? '0em'};--cap-maxw:${CAP.maxWidth ?? (SAFE.right - SAFE.left)}px;
--safe-l:${SAFE.left}px;--safe-r:${SAFE.right}px;--chip-bg:${theme.chips?.bg ?? C.primary};--chip-text:${theme.chips?.text ?? C.text};}`;

// ── assemble ─────────────────────────────────────────────────────────────────
const html = `<!doctype html>
<!-- GENERATED by engine/build.mjs from edit.mjs + styles/${styleName}/style.json — do not edit by hand -->
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=${W}, height=${H}">
<title>${esc(path.basename(P))}</title>
<script src="vendor/gsap.min.js"></script>
<link rel="stylesheet" href="engine.css">
<style>${fontFaces}
${vars}
${theme.css || ''}
${CSS.join('\n')}</style></head>
<body><div id="main" data-composition-id="main" data-start="0" data-width="${W}" data-height="${H}">
<div id="footwrap" class="wrap" style="z-index:1"><video id="src" class="clip vfill" src="${esc(SRC)}" data-start="0" data-duration="${DUR}" data-track-index="0" muted playsinline></video></div>
<div id="gfx" class="layer" style="z-index:20">
${H_.filter(h => !h.includes('class="ov')).join('\n')}
</div>
<div id="captions" class="layer" data-composition-id="captions" data-start="0" data-track-index="3" data-width="${W}" data-height="${H}" data-timeline-role="captions" data-track-kind="captions" data-caption-root="true" style="z-index:30">
${CH.join('\n')}
<script>(function(){var ct=gsap.timeline({paused:true});
${CA.join('\n')}
ct.set({},{},${DUR});window.__timelines=window.__timelines||{};window.__timelines["captions"]=ct;})();</script>
</div>
${matteHtml}
<div id="front" class="layer" style="z-index:50">
${H_.filter(h => h.includes('class="ov')).join('\n')}
</div>
${audio.join('\n')}
</div>
<script>
// auto-fit: shrink any .fit text wider than its box (keeps captions/titles inside the safe zone)
function fitAll(){document.querySelectorAll('.fit').forEach(function(el){var max=parseFloat(getComputedStyle(el).getPropertyValue('--fitw'))||el.parentElement.clientWidth||${SAFE.right - SAFE.left};el.style.fontSize='';var fs=parseFloat(getComputedStyle(el).fontSize),i=0;while(el.scrollWidth>max+1&&i++<60){fs*=0.96;el.style.fontSize=fs+'px';}});}
fitAll(); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitAll);
var tl=gsap.timeline({paused:true});
${A.join('\n')}
tl.set({},{},${DUR});
window.__timelines=window.__timelines||{};window.__timelines["main"]=tl;
</script></body></html>`;

fs.writeFileSync(path.join(P, 'index.html'), html);

// copy engine assets the page needs
fs.mkdirSync(path.join(P, 'vendor'), { recursive: true });
fs.copyFileSync(path.join(ENGINE, 'vendor', 'gsap.min.js'), path.join(P, 'vendor', 'gsap.min.js'));
fs.copyFileSync(path.join(ENGINE, 'engine.css'), path.join(P, 'engine.css'));
copyDir(path.join(ENGINE, 'fonts'), path.join(P, 'fonts'));
copyDir(path.join(ENGINE, 'sfx'), path.join(P, 'sfx'));
if (fs.existsSync(path.join(SD, 'assets'))) copyDir(path.join(SD, 'assets'), path.join(P, 'style-assets'));
function copyDir(a, b) { if (!fs.existsSync(a)) return; fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }

const nScenes = (E.scenes || []).length;
console.log(`built ${path.relative(ROOT, path.join(P, 'index.html'))} — style "${styleName}", ${DUR}s, ${nScenes} scene(s), ${CH.length} caption block(s)${E.matte ? ', captions behind speaker' : ''}`);
