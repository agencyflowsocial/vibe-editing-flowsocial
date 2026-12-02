---
name: edit-video
description: Edit a video in one of the user's learned styles — captions throughout, motion graphics, b-roll, emphasis phrases, CTA, music, Instagram/TikTok-safe layout — preview first, render only when asked, saved to edited/<style>/. Works on a finished cut (add the graphics layer) or a raw take (trim flubs first). Use whenever the user sends or drops a video, says "edit this", "add captions", "make this look like my style", "edit this for <brand>", names a style or client, gives notes on an edit, or says "render", "export", "save it".
---

# Edit a video in a learned style

The user sends a video. You add the graphics layer in their style, show a preview, render only when asked.
Everything runs on their computer: never upload footage, never use cloud AI (no `--engine heygen`, no
`snapshot --describe`).

Read first, every time: `engine/principles/editing-principles.md` (the craft rules) and the style's
`styles/<style>/STYLE.md` and `style.json`. For the log, run `node engine/scripts/notes-trim.mjs <style>` (archives old
entries, nothing deleted), then read only the last ~40 lines of `NOTES.md`.

## Work lean (fewer tokens, faster, same quality)
Every check still happens; this is about not paying for the same information twice.
- **Captions go in front of the video.** Behind-the-head (the `matte` cut-out) only when the person asks for it in this
  request, or their STYLE.md has a rule they confirmed ("always behind the head"). It is the slowest step: never unasked.
- **Read only what this video needs.** `engine/SCENES.md`: search for the scene types you plan to use. `engine/build.mjs`:
  search for the option and read just that part, never the whole builder. Older NOTES: search `NOTES-archive.md`.
- **prep's printout is the transcript.** Fix words with small edits to `transcript.json`; don't read the whole JSON back.
- **Start from the closest earlier `edit.mjs`** (copy it), then change it with small Edit calls. Don't rewrite the whole
  file for a note, and don't read it back after an edit.
- **One command to check:** `node engine/scripts/check.mjs <slug> <t1,t2,…>` builds, lints, snapshots and prints only
  problems plus the contact-sheet path. Look at contact sheets, not single stills.
- **On a revision, re-check only the moments that changed.** `--inspect` only when a sheet shows something cut off.
- **Long jobs (render, matte, transcribing long videos) run in the background.** Don't poll; you're told when they end.
- **Short messages:** what's ready, the link, the one decision you need.

## 0. Which style, which video
- No styles yet (`styles/` has only `_example`/`_template`) → follow the **setup** / **learn-style** skill first.
  Offer to edit with `_example` meanwhile if they're in a hurry, and say it's a neutral placeholder look.
- One style → use it, say which. Several → match the video/brand to a style; if unclear ask "Which style: A or B?".
- Find the video: a path they typed, a file dragged into the chat, or "the newest video in Downloads/Desktop" (look,
  then confirm the file name back to them).
- Finished cut or raw take? Look at it (step 2). Raw takes with flubs/retakes → trim first (step 1b).
- Long recording (podcast, talk, >3 min) where they want short clips → use the **make-clips** skill instead.

## 1. Prep
```
node engine/scripts/prep.mjs <style> <slug> "<video>"
```
Slug: short-lowercase-dashes from the content, e.g. `ad7-rooftop-tour`, `tip-03-pricing`. It makes
`projects/<slug>/` (1080×1920 SDR `src.mp4`, `audio.m4a`, `transcript.json`, `meta.json`), converts iPhone HDR, and
prints the words with times and every **pitch-black range**.
Landscape source → run `node engine/scripts/reframe.mjs "<video>" <tmp>.mp4` first (follows the speaker), then prep that.
Non-English → add `--model small --language <code>`. Bad transcript on names → `--model medium.en`.

### 1b. Raw take → trim it
`node engine/scripts/cut.mjs projects/<slug>/src.mp4 projects/<slug>/transcript.json --list` → pick spans of word
indices (best complete take, no flubs) → write `spans.json` → `cut.mjs … spans.json <tmp>.mp4 [--tighten 0.4]` →
prep the result under the same slug. Follow `engine/principles/cutting.md`. Report the opener.

## 2. Watch it
`node engine/scripts/verify-render.mjs projects/<slug>/src.mp4 projects/<slug>/raw-sheet.jpg` writes a 12-frame sheet of
the raw video — look at it (grab a single frame with ffmpeg only if the sheet can't answer a question). Know the framings:
where the face and head sit, seated vs full-body vs selfie, the user's own cuts and flash transitions.
Fix obvious transcript errors with small edits to `transcript.json` (names, brand words, numbers); keep times. Ask about any name you're
unsure of. Never guess a spelling.

## 3. Plan (tell the user in 4–6 lines before building if the video is long or important)
Map the script to beats:
- which sentences get emphasis **phrase captions**;
- where **b-roll** covers a point or a cut (the user's real media; ask for it if the point needs media you don't have);
- this video's **unique graphic** (check NOTES.md / SCENES.md so it's new);
- full-screen graphics over every **black range**;
- the **CTA** if the video asks the viewer to act; a **comment bubble** if it answers a question;
- music: from `styles/<style>/assets/music/` or one they give you. Never download copyrighted music.

## 4. Write `projects/<slug>/edit.mjs`
Copy the closest earlier project's `edit.mjs` in the same style (NOTES.md says which), or start from the skeleton in
`engine/SCENES.md` (search it for the scene types you need rather than reading all of it).
Header comment: source path, duration, what's unique, user notes. Copy b-roll/photos into `projects/<slug>/assets/`.
Cut b-roll with `node engine/scripts/cut-broll.mjs <src> <start> <dur> projects/<slug>/assets/<name>.mp4`.
Trim music to the length with a fade:
`ffmpeg -y -ss <start> -t <D+1> -i <track> -af "afade=t=in:d=0.3,afade=t=out:st=<D-1.5>:d=1.5" -b:a 192k projects/<slug>/music.mp3`
Edit `edit.mjs`, never `index.html` (it's regenerated).

## 5–6. Build, lint and check it yourself — before the user sees anything
One command, with every scene entry and exit, each phrase caption, the CTA, the first and last second:
```
node engine/scripts/check.mjs <slug> 1.2,4.5,…
```
It stops on build/lint errors (`word "@x" not found after t` → spelling differs from transcript.json, or pass a number).
LOOK at the contact sheet it prints. If anything looks cut off, run `node engine/scripts/check.mjs <slug> --inspect`
(mid-swipe frames, count-ups and CTA "clipped_text" are known false positives). Walk `engine/principles/qa-checklist.md`.
Fix, then re-check only the moments you changed, until clean.

## 7. Preview
```
cd projects/<slug> && npx hyperframes preview --port <N>
```
Run it in the background. Get a free port with `node engine/scripts/free-port.mjs`. Give the user
`http://127.0.0.1:<N>/` (127.0.0.1, not localhost — some browsers resolve localhost differently and get refused).
Say what's in it in 3–5 lines and ask for notes.

## 8. Notes → revise
Apply notes in `edit.mjs` with small edits, then `node engine/scripts/check.mjs <slug> <the noted moments>`, say what changed. See "Revisions" in
editing-principles.md. If a note is something this style should always do, add it to STYLE.md → "Learned from
revisions" and tell them you did.

## 9. Render — only when asked ("render", "export", "save it", "looks good, finish it")
Run the render in the background (don't poll; you're told when it finishes):
```
cd projects/<slug> && npx hyperframes render -q delivery -o "../../edited/<style>/<Original Name>.mp4"
node ../../engine/scripts/verify-render.mjs "../../edited/<style>/<Original Name>.mp4"
```
Keep the user's original file name. Look at the frame sheet. The render log must say `"hasHdrContent":false`
(prep converts HDR; b-roll from iPhones must go through cut-broll.mjs). Then open the folder for them
(`open -R <file>` on Mac, `explorer /select,<file>` on Windows), append a line to the style's NOTES.md, and tell them
where it is in plain words.

## 10. Same edit, new cut
"Edit this revised cut the same way": compare duration + transcript with the old project. Same timing → copy the
project (without src.mp4/audio.m4a/.snaps), drop in the new prep, re-check every caption against the new framing.
Timing changed → re-time `t0`/`t1` (prefer `'@word'` times; they move with the speech automatically).

## Gotchas
- `@word` matches the first occurrence at/after the scene start; for a repeated word give the scene a later `t0` or use
  `'@word+0'` after a nearer anchor, or a number.
- A literal `$` inside a JS template string in custom html must be written `$${…}` only when followed by `{`.
- Keep `edit.mjs` valid JavaScript: edit with the Edit tool, not sed.
- Long renders: tell the user it takes about 3–6× the video length.
