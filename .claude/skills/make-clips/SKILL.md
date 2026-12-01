---
name: make-clips
description: Turn a long recording (podcast, interview, talk, Q&A, livestream, YouTube video) into finished vertical short clips in a learned style — finds the strongest moments with a real editorial rubric, hand-cuts them cleanly, follows the speaker into 9:16, then captions and finishes each one with edit-video. Use for "make clips from this", "cut this into shorts", "find the best moments", "podcast clips", "reels from this video", or any long video / YouTube link where the user wants several short clips.
---

# Long recording → short clips

Everything runs locally. Read `engine/principles/cutting.md` before picking anything; it is the editorial brain.

## 0. Interview (one question at a time, skip what's obvious)
1. Which style? (see edit-video step 0)
2. How many clips, and roughly how long? (default: up to 5, 20–60 s)
3. Who is the brand person on camera? (they must carry every clip)
4. Anything to avoid or focus on? (topics, a sponsor read, names not to show)

## 1. Get the footage
- Local file → use it in place (never modify or delete the original).
- YouTube/URL (their own content or content they have rights to) → `yt-dlp -f "bv*+ba/b" --merge-output-format mp4 -o "projects/_sources/<slug>.mp4" "<url>"` (install yt-dlp with their OK).
- Google Drive link → the **drive-fetch** skill.

## 2. Transcribe the whole thing
```
node engine/scripts/transcribe.mjs "<source>" projects/_sources/<slug>.words.json
```
(`--model medium.en` for better names, `--model small --language <code>` for other languages.)
Long files take a while; run it in the background and tell the user. Two speakers: note who is who from context and
frames (no diarization service is used).

## 3. Mine candidates
Read the full transcript. Propose candidates with the rubric in cutting.md: open type, exit type, structure, the
concrete vehicle, what to cut. Rank them. Show the user a short table:
`# · start–end · opens on "…" · ends on "…" · why` and ask which to make (default: the top N).

## 4. Cut each clip
For each chosen clip: word-index spans (`node engine/scripts/cut.mjs "<source>" projects/_sources/<slug>.words.json --list`)
→ `node engine/scripts/cut.mjs "<source>" projects/_sources/<slug>.words.json spans.json projects/_sources/<clip>.mp4`.
One clip at a time, boundaries decided with the words around each seam (never batch-move boundaries by a rule).

## 5. Vertical
Horizontal source → `node engine/scripts/reframe.mjs projects/_sources/<clip>.mp4 projects/_sources/<clip>-v.mp4`
(follows the speaker, resets at each camera cut). Check a few frames: head room, nobody cut off. Tight desk shots often
want `--zoom 1.3`.

## 6. Finish each clip with edit-video
`prep.mjs <style> <clip-slug> projects/_sources/<clip>-v.mp4` → this re-transcribes the cut: READ it (opener, seams,
no double-takes, ends on a finished sentence). Then edit-video steps 2–9 (captions, graphics, music, check, preview).
Every clip gets a different music track.

## 7. Before showing anything
Run the checklist on EVERY clip, not just one. Report per clip:
`<name> — opens "<first words>" @<N> ms · <duration> s · music <track> · ✓`
Previews first; render the batch when they say so, into `edited/<style>/<batch-name>/`.
