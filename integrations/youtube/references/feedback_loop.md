# Tuning on the user's own channel

```
long recording → transcribe (engine/scripts/transcribe.mjs) → segment + score + rank (Claude, selection_rules.md)
 → cut 16:9 (engine/scripts/cut.mjs) [+ optional styles/<style>/assets/cta/outro.mp4]
 → the user uploads them as private drafts in YouTube Studio
 → titles (Claude, title_rules.md) + scheduling (highlight_post.py) on THEIR channel
 → a few weeks later: their Studio numbers re-rank patterns.json
```

## Re-ranking (about once a month, when the user asks)
1. The user exports their YouTube Studio table: **Studio → Analytics → Advanced mode → Content**, metrics *Views* and
   *Subscribers*, date range = since the first mids, **Export → CSV**. They drop the CSV into the chat.
2. Claude computes subscribers per 1,000 views for each video and groups the titles by pattern (the regexes in
   `patterns.json`). Only trust a pattern with 5+ videos.
3. Claude shows a small table (pattern · videos · median subs per 1k) and proposes new `points`. Change
   `patterns.json` only after the user agrees, and note the date and what changed in the style's `NOTES.md`.

## Checking that it worked
Compare the median subscribers per 1,000 views of titles written after a re-rank with the ones before. If it didn't
move, keep the old points.
