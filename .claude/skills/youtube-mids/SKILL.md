---
name: youtube-mids
description: Highlights-channel workflow for horizontal 16:9 YouTube "mid" videos (3–10 min) optimised for subscriber growth — MINE a long Q&A/podcast/hotline recording into ranked mids and cut them, then POST mode titles and schedules drafts the user already uploaded to their OWN channel via their own Google sign-in. Use for "mine highlights", "make mids", "highlights channel", "post and schedule these", "schedule my drafts", "title and schedule".
---

# YouTube mids (16:9) — mine, then title + schedule

KPI = **subscribers per 1,000 views**, not views or click-through. Mids stay **16:9**; for 9:16 shorts use make-clips.
References in `integrations/youtube/references/`: `cutting_prompts.md` (how a long recording gets segmented and cut), `selection_rules.md`
(scored fields), `title_rules.md` (titles), `feedback_loop.md` (tuning on their data); weights in `patterns.json`.

## MINE (recording → finished mids, delivered locally)
1. Transcribe locally as in make-clips step 2.
2. Read `cutting_prompts.md` + `selection_rules.md`; segment the recording, score each candidate, rank them.
   Show a review table; the user picks. Post-worthy = clear payoff.
3. Cut each with `node engine/scripts/cut.mjs "<source>" <words.json> spans.json "edited/<style>/mids/<name>.mp4"`
   (keeps 16:9). Opens on the caller's/guest's problem (with numbers), ends the instant the payoff lands.
4. Optional outro: if the style has `assets/cta/outro.mp4`, append it:
   `ffmpeg -i mid.mp4 -i outro.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" out.mp4`
   (scale the outro to the mid's size first if they differ).
5. STOP. The user uploads the mids to YouTube Studio as private drafts themselves.

## POST (their uploaded drafts → titled + scheduled on THEIR channel)
One-time setup, with them, one step at a time:
- Google Cloud project → enable **YouTube Data API v3** → OAuth client type **Desktop app** → download JSON →
  save as `~/.config/vibe-editing/youtube/youtube_client_secret.json` (outside the repo).
- `pip install google-api-python-client google-auth-oauthlib` (with their OK).
- Their channel id (`UC…`, Studio → Settings → Channel → Advanced).
Then:
```
python3 integrations/youtube/highlight_post.py --channel-id UC… --list        # drafts as JSON; first run opens their Google sign-in
```
Write a title per draft yourself from `title_rules.md` (lead with Watch-this-if / You / the quoted question; keep quote marks;
never clickbait) into `<dir>/titles.json` `{ "<videoId>": "<title>" }`. Show them the titles, then:
```
python3 integrations/youtube/highlight_post.py --channel-id UC… --titles <dir>/titles.json --dry-run
python3 integrations/youtube/highlight_post.py --channel-id UC… --titles <dir>/titles.json --slots 12:00,18:00 --tz <their tz>
```
Run the real one only after they approve the dry-run. It schedules as private + publishAt (reversible in Studio).
Acts only on the channel their own sign-in owns.
