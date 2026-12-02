# Scene catalog — what `edit.mjs` can ask the builder for

Every scene takes `t0` and `t1` (seconds, or `'@word'` = the first time that word is spoken at/after the scene start;
`'@word+0.3'` offsets). Words with digits stay one token: `'@350k'`, `'@1,600'`. If a word isn't found the build
stops and tells you — check the spelling in `transcript.json` or pass a number.

Full-screen scenes accept `enter: 'up' | 'down' | 'right' | 'left' | 'fade' | 'flash' | 'cut'` and
`exit: 'up' | 'down' | 'left' | 'right' | 'fade' | 'cut'` (default: slide up in, slide up out).
All colours/fonts come from the style. Paths are relative to the project folder (`assets/…`, `style-assets/…`).

## edit.mjs skeleton
```js
export default {
  style: 'acme',                 // folder in styles/
  theme: 'dark',                 // optional: a named variant inside style.json "themes"
  // duration: 42.5,             // optional, defaults to meta.json (black export tail already removed)
  music: { src: 'music.mp3', volume: 0.08, mediaStart: 0 },
  sfx: [{ src: 'sfx/pop.mp3', t: '@deal', volume: 0.5 }],
  matte: 'assets/matte.webm',    // only if asked: captions behind the speaker's head (see below)
  punch: [],                     // optional punch-ins [{ t0, t1, scale: 1.12 }] — only if the style uses them
  captions: {                    // anything here overrides the style's caption settings for this video
    ranges: [{ t0: 12.0, t1: 15.5, top: 300 }],          // move captions (e.g. above the head)
    hide: [[30.2, 31.0]],
    groups: [                                              // emphasis phrases
      { t0: '@every', t1: '@so', lines: [{ text: 'Every / Single Day', v: 'capsStack', t: '@every' }] },
    ],
  },
  comment: { handle: 'LakeView_Lena', text: 'Is now a good time to buy?', t0: 0.2, t1: 3.0, from: [540, 1500] },
  scenes: [ /* below */ ],
};
```

## Captions (style.json `captions.mode`, overridable per video)
| mode | look |
|---|---|
| `word` | one word at a time, big, usually ALL CAPS |
| `chunk` | 3–5 word one-line groups; `pill: true` puts them on a coloured box |
| `none` | no running captions (phrases still work) |

Phrase variants (`v`): `light`, `bold`, `caps`, `capsStack`, `stack`, `outline`, `tracked`, `accent`. `/` breaks a line.
Common pattern: a `light` lead-in line, then a `capsStack` punch line.

## Workhorse scenes (reuse freely)
| type | shows | key options |
|---|---|---|
| `broll` (alias `gallery`) | full-screen video/photo, kicker, kinetic title, count-up number, chips | `video`/`image`, `kicker`, `title`, `num`+`prefix`/`suffix`, `label`, `chips[]`, `top`, `shade: 'brand'`, `beats[]` (each beat: `t` + same fields) |
| `card` | paper background, photo/video card, headline, bottom line | `over`, `title`, `image`/`video`, `tag`, `bottom`, `chips`, `beats[]` |
| `list` (alias `pills`) | the speaker's own footage in a card, items pop in as pills on their words | `title`, `items: [{ text, t: '@word' }]`, `cols: 1` |
| `split` | media + title on top half, the speaker's footage on the bottom half | `video`/`image`, `tag`, `title`, `chips` |
| `stat` / `price` | big count-up number (`price` adds `$`) | `num`, `prefix`, `suffix`, `kicker`, `label`, `chips`, `t` (when it counts), optional background `video`/`image` |
| `title` | full-screen statement, lines rise on their words | `lines: [{ text, v: 'light' \| 'accent' \| 'outline', t }]`, `kicker`, `bg: 'paper'` |
| `brand` | real logo + name + tagline | uses the style's logo; `logo`, `name`, `tagline`, `bg` |
| `cta` | button with icon, finger tap + ripple on the spoken word | `text`, `icon`, `over`, `tapT: '@word'`, `top`, `captionTop` (captions move above it automatically) |
| `lowerThird` | name + role bar | `name`, `role`, `top` |
| `badge` | small label over footage | `text`, `top` |
| `flash` | white flash at `t` (for the user's own flash transitions) | `t` |
| `comment` (top level) | "Reply to X's comment" bubble, pops or flies from `from: [x,y]` | `handle`, `text`, `top`, `sfx: false` |

## Unique graphics: `custom`
Each video should get one graphic no earlier video used. Write it as a `custom` scene:
```js
{ type: 'custom', full: true, t0: '@three', t1: '@so',
  html: `<div class="steps"><div class="s">1</div><div class="s">2</div><div class="s">3</div></div>`,
  css:  `ROOT { background: var(--paper); } ROOT .steps { position:absolute; top:700px; left:140px; display:flex; gap:40px }
         ROOT .s { width:240px; height:240px; border-radius:var(--radius); background:var(--primary); color:var(--text);
                   font: 800 120px var(--display); display:grid; place-items:center }`,
  js:   `tl.from(root+' .s', { opacity:0, y:80, stagger:0.25, duration:0.5, ease:'back.out(1.6)' }, t0+0.3);` }
```
`ROOT` in css becomes the scene's selector; in `js` you get `tl`, `root`, `t0`, `t1`. Use only the style's CSS
variables (`--primary --accent --paper --ink --text --font --display --radius`). Every element must animate out or the
scene slides away. When a custom graphic works well, log it in the style's `NOTES.md` so the next video doesn't reuse
it as its "unique" piece (it can still be a workhorse later).

## Captions behind the speaker's head (only when the person asks, or their STYLE.md says always)
1. `npx --yes hyperframes@latest remove-background projects/<slug>/src.mp4 -o projects/<slug>/assets/matte.webm`
   (local model, slow: one video at a time). Look at 3 frames: hair and hands cut cleanly?
2. `matte: 'assets/matte.webm'` in edit.mjs. The matte hides itself under full-screen graphics automatically.
3. Place captions so the head covers only 5–20% of a caption; never break the safe zone for the effect.

## Builder rules for adding new scene types to `engine/build.mjs`
Back up first. New class names get a short unique prefix (generic names like `.pill` collide with captions).
Every element animates out. Text that could overflow gets `fit`. New options must default to the old behaviour,
because every style shares this builder.
