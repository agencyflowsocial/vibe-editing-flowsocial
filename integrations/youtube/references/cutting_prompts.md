# How a long recording becomes mids

Claude does both stages itself in the session, from the local transcript. No AI API, nothing uploaded.

## Stage 1 — segment (mine)
Read the word-level transcript (from `engine/scripts/transcribe.mjs`) and split the recording into topical segments:
one per question, story or teaching point. For each: a working title, start/end time, a one-line summary.
- Snap every start/end to a word boundary from the transcript, then to the acoustic onset/offset (`cut.mjs` does this).
- Segments are contiguous and don't overlap.
- Mark pure filler as filler and drop it from the candidates: hype, "who's next", mic checks, ad reads, housekeeping.

## Stage 2 — cut one segment (hook → meat → payoff)
Decide per sentence: keep, remove, or trim (trim may only drop words, never add or reorder words inside a sentence).
- **Hook** — open on the problem or question, ideally from the person who has it, with any real numbers. Not on a
  greeting, not on "so…", not on the host warming up.
- **Meat** — the exchange that builds to the insight. Keep enough that the payoff makes sense to a stranger.
- **Payoff** — the clear answer, reframe or instruction. **End right after the last payoff.** Nothing trails: no
  sign-off, no "thanks for coming on", no banter.

Then write the kept spans to `spans.json` and cut with `node engine/scripts/cut.mjs` (keeps 16:9).

## For a 16:9 highlights channel
- Goal is subscribers, so ranking and titles follow `selection_rules.md` and `title_rules.md`, not raw views.
- No vertical reframe here (that's make-clips for 9:16 shorts).
- Mids run about 3–10 minutes: keep the full exchange, don't squeeze it into a 60-second short.
