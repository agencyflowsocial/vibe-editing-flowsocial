# Pre-delivery checklist — run on EVERY video, EVERY render (including revisions)

Do this before showing the user anything. Report the results in plain words.

**Build**
- [ ] `node engine/build.mjs <slug>` and `npx hyperframes lint` → 0 errors.
- [ ] `npx hyperframes inspect --json --at-transitions` → no real clipping (mid-swipe frames and count-ups are false positives).

**Look (snapshots at every scene entry/exit, every phrase caption, the CTA, first and last second)**
- [ ] No caption or text cut off. No caption over the face.
- [ ] Everything inside the safe zone (x 70–940, y 250–1450).
- [ ] No footage flashing for a split second between two graphics.
- [ ] Every black range covered. Every beat on screen ≥ 2.5 s.
- [ ] Logo is the real file, not distorted, legible.
- [ ] The unique graphic for this video is there.

**Cut (only if you cut anything)**
- [ ] Opens on the hook word; speech within ~50 ms of frame 1.
- [ ] No filler, false start or double-take. Re-transcript read start to finish.
- [ ] Ends on a complete sentence, on the brand person, hard end (no fade to black).

**Render**
- [ ] `verify-render.mjs`: right size, audio present, 0 black frames, frame sheet looked at.
- [ ] Render log says `"hasHdrContent":false`.
- [ ] Music under the voice, not fighting it.

**Hand over**
- [ ] Tell the user where the file is, what's in it, and anything not perfect.
- [ ] Append a line to `styles/<style>/NOTES.md` (date, slug, scenes, unique graphic, fixes).
