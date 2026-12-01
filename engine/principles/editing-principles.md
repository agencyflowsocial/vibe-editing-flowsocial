# Editing principles — the quality bar every style inherits

These rules apply to every edit, whatever the style. A learned style (`styles/<name>/STYLE.md`) decides the *look*
(colours, fonts, caption type, graphics, pacing, music). These rules decide the *craft*. Where a style says something
different, the style wins for look; the craft rules below still hold unless the user explicitly overrides one.

Every rule here was a real revision note once. Do them at creation time, so the user never has to ask.

## 1. Verify by measurement, never by eye
- Positions, timings, loudness, black frames, onsets: measure them (snapshots, `inspect`, RMS, ffprobe).
- After every render, run `engine/scripts/verify-render.mjs` and LOOK at the frame sheet. A preview can be fine while a
  render is broken.
- A revision is a render: re-check everything, not only the thing you changed.
- "I edited the config" is not "fixed". Prove the specific defect is gone on the rendered file.

## 2. Captions
- Captions run across the whole video, including over graphics, unless the style says otherwise.
- No caption may be cut off the frame. The builder auto-fits; still look at long words.
- **Never over the face.** If the speaker leans in or the shot is full-body, move that range above the head
  (`captions.ranges`).
- **Instagram/TikTok safe zone (1080×1920):** keep everything inside x 70–940, y 250–1450. The bottom ~470 px is covered
  by the platform's caption, username and music line; the right ~140 px by the like/comment/share buttons.
  Captions over footage: top ≈ 1250–1340. Emphasis phrases ≈ 1050–1130. CTA ≈ 1200–1290, captions above a CTA ≈ 1100.
- Never invent or remove the speaker's words. Fix spelling of names/brands (ask if unsure), keep the times.
- No em or en dashes in captions. A comma or a period instead.
- Chunk captions (3–5 words): never end a caption on *of, the, to, a, an, if, and, or, in, I*; never cross a sentence end.
- Numbers read as numbers: `$350K`, `20%`, `#1`. Emphasis colour on numbers and the key noun of the payoff.

## 3. Graphics
- **Graphics animate in and out.** Never hard-cut back to footage; no cross-dissolve that ghosts text over a face.
  Full-screen scenes slide (default up); chain `exit: 'left'` → `enter: 'right'` so no footage flashes between two.
  If the user's cut has its own flash transition, put the scene entry under the flash peak with `enter: 'flash'`.
- **Long overlays evolve.** Change the image/text every ~3–5 s as a new point is made (`beats`). One look held for
  8 s reads as boring.
- **Nothing disappears too fast.** Every beat gets at least ~2.5 s. A point too short for its own beat becomes a chip on
  the neighbouring beat.
- **Pitch black = motion graphics.** Every black range prep reports must be covered by a full-screen graphic about what
  is being said; slide in before the black, out after. Black at the very end is an export tail: end the comp before it.
- **Each video gets one unique graphic** built from its own content that no earlier video used (check the style's
  `NOTES.md`). Series formats share a template but vary one reveal.
- **Brand moments use the real logo file** from the style's assets. Never redraw, recolour or re-letter a logo.
- **CTA at the end** with the tap on the spoken word, when the video asks the viewer to act.

## 4. Media
- B-roll = the user's real media first. Never AI images of a real, named place, product or person.
- Generic AI/stock images only for generic concepts, and only if the user supplies them (this kit generates none).
- Listing/product photos stay as supplied: no crops that remove watermarks or branding, no retouching.
- A subject with no media → ask the user for media rather than substituting something else.
- Keep each client's media in its own videos.

## 5. Cutting (for raw takes and long-form clips — see `cutting.md`)
- Lead with the payoff. Open on the hook word, no throat-clearing, first sound within ~50 ms of frame 1.
- Finish the point. End on a complete sentence, never mid-thought, never on a connector word. Hard end, no fade to black.
- Kill filler, false starts and double-takes on the first pass.
- Cut only at sentence or clause boundaries. Never splice mid-phrase.
- Never trim a pause while the speaker is moving (it teleports them). `cut.mjs --tighten` checks motion for you.
- Whisper word times are often 0.1–0.3 s off. Cut on measured audio edges (`cut.mjs` does this), not labels.

## 6. Audio
- Voice first. Music is a bed: about 20–24 dB under the voice (`volume` ≈ 0.06–0.10 in edit.mjs), fade in 0.3 s, out 1.5 s.
- Match the music to *this* video's feeling, not "a good song". A different track per video in a batch.
- Check a music file for a spoken intro before using it; start past it (`music.mediaStart`).
- Sound effects are sparing: a notification ding on a comment bubble, a pop or whoosh on a fly-in.

## 7. Revisions
- Apply the note in `edit.mjs`, rebuild, re-snapshot the exact moment mentioned, say what changed.
- "Captions blocked by Instagram" → move up into the safe zone. "Covers the face" → move above the head for that range.
- "Disappears too quickly" → lengthen the beat or fold it into a chip.
- Footage flashing for a split second before a graphic → start the graphic earlier, or `enter: 'flash'`.
- Same video re-sent → check whether a newer file was meant and say what you did.
- Every revision the user had to ask for is a rule the style was missing: add it to the style's `STYLE.md`
  ("Learned from revisions") so it never needs asking again.

## 8. Never
- Never upload the user's footage anywhere. Everything runs on their computer.
- Never use a cloud AI service (no `--engine heygen`, no `snapshot --describe`, no API keys for AI).
- Never delete the user's source files. Never overwrite a delivered file without saying so.
- Never publish or post without the user asking for that exact action.
