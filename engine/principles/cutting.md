# Cutting — raw takes and long recordings → clean clips

Tool: `engine/scripts/cut.mjs`. It cuts on measured audio edges, fades every splice (≥12 ms), keeps the source frame
rate, and only trims a pause when the speaker is still across it. Use `--list` to see word indices.

## Picking what to keep (long-form → short clips)
Read the whole transcript first. A moment is a clip only if it clears all three:
1. **A self-contained arc** that a cold viewer with zero context understands.
2. **A clear payoff**: a concrete principle, story resolution, number or reframe the viewer keeps.
3. **A workable open** that is not a question and lands the hook in the first ~1.5 s.

Ranking signals (from a study of 600+ finished reels matched to their source; >1 = above average):

| Open on | lift | | End on | lift | | Structure | lift |
|---|---|---|---|---|---|---|---|
| the payoff itself | 1.68 | | the emotional/comedic peak | 1.61 | | trim only the preamble | 1.48 |
| a striking number | 1.43 | | a complete strong sentence | 1.39 | | pull the best arc to the front | 1.33 |
| the source's own cold open | 1.43 | | a short command that resolves | 1.33 | | ship a tight take ~as-is | 1.16 |
| the viewer's exact situation | 1.28 | | a tidy maxim | 0.89 | | many interior trims | 0.72 |
| a bold claim / anecdote alone | ~0.97 | | right before "the reason is…" | 0.35 | | | |
| a literal question | **0.18** | | | | | | |

**Never open on a literal question.** Rewrite the open as the claim it implies, using the speaker's own words.
If a window needs many interior cuts to work, it is the wrong window.

Keep the concrete vehicle (story, number, worked example). Cut, roughly in this order: tangents, restatements,
"in this video… number one" scaffolding, false starts, "you know / like / right?", personal preamble, abstract
justification, a weaker second example, outro/CTA (unless it's an ad), empty name-drops.

Hook types that work (strongest first): contrarian ("Most people think X. It's not."), a specific story moment,
a specific surprising number, a confession, concrete stakes. Score a hook high only when it is specific.

## The clip rules (each one was a paid revision)
1. **Lead with the payoff.** If the gold is in the middle, move it to the front.
2. **Cold-viewer context.** No dangling "that/this/also/he" pointing at something cut. A reaction or answer clip must
   carry the question or setup it answers; open on it.
3. **The brand person carries the clip** and is on screen at the last frame.
4. **Finish the point.** Never end on a half-made point or mid-sentence. If the same speaker keeps going on the same
   clause in the source, extend to the true sentence end.
5. **Earn the length.** Don't ship a thin 10 s clip when the moment supports 40 s.
6. **No leading fluff, no filler**, on the first pass.

## Seams
- Splice only at sentence/clause boundaries. A head-position jump at a sentence boundary is fine; mid-sentence reads broken.
- Prefer one continuous span per phrase.
- A fused stumble word can't be trimmed out: start the span one word later, or drop the phrase.
- A loud next word that you cut can leak in the tail: give that seam a short tail (3rd value `0.06` in spans.json).
- Two cameras/mics: kept source ranges must not overlap, or lines repeat via mic bleed.

## After the cut
- Re-transcribe the result (run `prep.mjs` on it) and READ it: stutters and double-takes surface on the clean audio.
- Report each clip's opener: `opens on "<first words>", speech at <N> ms`.
- Clipped words are invisible to a transcript. If a seam sounds wrong, check the audio level, not the text.

## Raw take with several attempts
Pick the cleanest complete take (usually the last), or assemble the best line from each with spans, cutting only at
sentence ends. Hide unavoidable jump cuts under full-screen graphics.
