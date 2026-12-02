---
name: learn-style
description: Learn an editing style from the reference videos in references/<style-name>/ and save it as a reusable style (styles/<style-name>/ + its own skill in .claude/skills/style-<style-name>/). Studies pacing, cuts, captions (font, size, case, colour, position, words per caption), colours, graphics, transitions, b-roll, music and hooks, then writes STYLE.md + style.json. Use when the user says "learn my style", "train on these", "I added videos to references", "make a style from these", "update my style", "add another style", or drops reference videos — also to refine an existing style with new references.
---

# Learn a style from reference videos

Claude can't retrain itself. What this does instead: study every reference video carefully, write down exactly what
makes the style, and save it as files plus a skill that every future edit follows. Say this plainly if asked.

## 0. Which style
- List `references/` subfolders. If there are videos directly in `references/` (no subfolder), ask what to call the
  style and move them into `references/<name>/` (lowercase-dashes name).
- If several folders are new, ask which one(s) to learn now; do one at a time.
- If `styles/<name>/` already exists, this is an **update**: keep everything under "Learned from revisions" and in
  NOTES.md, and say what changed afterwards.
- Also read any notes the user left in the folder (`notes.txt`, `*.md`) and ask: "Anything I should know about
  these? e.g. 'I like the captions from video 2 and the colours from video 4'." Respect those preferences over averages.

## 1. Measure each video (on this computer, nothing uploaded)
For each video (`.mp4 .mov .m4v .webm`; screenshots `.png .jpg` are welcome too as caption/look references):
```
node engine/scripts/analyze-reference.mjs "references/<name>/<video>" "styles/<name>/_analysis/<video-basename>"
```
Videos take ~1 min each (first run downloads the speech model). Run them one after another and tell the user progress
("3 of 7 done"). The report covers pacing, cuts, white flashes, black ranges, colours, loudness, music under the voice,
speech rate, hook and ending.

## 2. LOOK at every video — this is the real learning
Read the images, don't skip them: `shots.jpg`, `hook.jpg`, `timeline.jpg`, and every `frames/*.jpg` (full size).
For each video write down (in `styles/<name>/_analysis/<video>/observations.md`):
- **Captions:** word-by-word vs groups vs sentences; words per caption; font family guess (geometric sans like
  Poppins/Montserrat, condensed like Bebas/Anton, serif, handwritten); weight; case; size as % of frame width;
  colour; outline/shadow/box/pill; emphasis colour and which words get it; y position (in 1920 px); animation hints
  (pop, fade, karaoke highlight); whether captions sit behind the head (if they do, ask the person whether they want
  that on every video; write it into STYLE.md only on a yes, otherwise it stays an on-request extra).
- **Graphics:** which kinds appear (full-screen b-roll with title, stat/number, list, card, lower third, CTA button,
  comment bubble, logo sting, progress bar, emoji/sticker), when they appear (on which words), how long, how they enter
  and leave.
- **Framing:** head room, how tight, zoom/punch-ins and how often, speaker centred or offset, 9:16 native or reframed.
- **Cutting:** jump cuts between sentences? pauses removed? b-roll covering cuts? how the hook opens (first words,
  first visual), how it ends.
- **Colour/grade:** warm/cool, contrast, any filter; brand colours from the report's *saturated* list
  (ignore skin, sky, walls).
- **Sound:** music energy/genre, music level vs voice (report gives dB), SFX on transitions.
Use `transcript.json` to tie graphics to words ("the stat appears on the number word").

## 3. Find the pattern
Compare the videos. What's consistent = the style. What varies = options (write both, say which is more common).
If the references disagree strongly (two different looks), ask the user which one they want, or offer two styles.

Turn measurements into settings:
- caption size: % of frame width × 1080 ≈ px; y position from the frames; `mode` word/chunk; `case`; `pill`.
- `motion.enter/exit` faster (0.4) for high-energy styles, slower (0.8) for calm/luxury.
- music `volume`: voice-to-music gap ~20 dB → 0.08, ~14 dB → 0.15, ~28 dB → 0.04.
- pacing → STYLE.md (the builder doesn't cut; the editor follows it).

## 4. Brand assets
Ask (one at a time, skip what the references already answer):
1. "Do you have the logo file? A transparent PNG is best." → `styles/<name>/assets/logos/`
2. "Brand fonts? Only files you're allowed to use." → `assets/fonts/` + `fonts.files` in style.json. If the references
   use a font they don't have, pick the closest free one (Poppins ships with the kit; Google Fonts are free, e.g.
   Montserrat, Inter, Bebas Neue, Anton, Playfair Display — download the .ttf into `assets/fonts/` with their OK).
3. "Exact brand colours (hex codes)?" Prefer theirs over sampled ones.
4. "Music you're licensed to use for this style?" → `assets/music/`. Never download copyrighted songs.
5. Who/what the brand is, the tone of on-screen copy, any "never do this" rules.

## 5. Write the style
Copy `styles/_template/` → `styles/<name>/` (keep existing files on an update) and fill in:
- `style.json` — real values, no `{{placeholders}}` left. Delete keys you have no evidence for (defaults apply).
- `STYLE.md` — every section, concrete and specific ("captions: Montserrat ExtraBold 88 px ALL CAPS, white, yellow
  #FFD400 on numbers, y≈1280, one word at a time, 0.1 s pop"). Quote the evidence ("in 6 of 7 references").
- `NOTES.md` — header plus a line "style learned from N references on <date>".
- `.claude/skills/style-<name>/SKILL.md` — from `styles/_template/SKILL.template.md`. The description must list every
  name the user might use for this brand/client so it triggers on its own.
Delete `styles/<name>/_analysis/*/frames` only if the user asks (they're useful for later updates; they're gitignored).

## 6. Prove it
Build a 10–20 s test with the new style on one of the reference videos (or a clip the user gives):
`prep.mjs <name> style-test-<name> "<video>"`, write an `edit.mjs` that uses the style's typical scenes, then
`node engine/scripts/check.mjs style-test-<name> <key times>` (build, lint, snapshot in one). Show the snapshots next to the matching reference frames and ask: "Does this feel like your style? What's
off?" Adjust `style.json`/STYLE.md until they say yes. Then delete the test project.

## 7. Tell them
"Your **<name>** style is saved. From now on, say 'edit this for <name>' (or just send a video if it's your only style).
Add more reference videos to `references/<name>/` any time and say 'update my <name> style'."
Note in the reply that skills load when Claude Code starts in this folder: if the new style skill doesn't trigger, a
restart picks it up (editing still works: edit-video reads styles/ directly).
