---
name: deliver-review
description: Upload finished videos to the user's own Frame.io for review and create linked Monday.com items, with saved per-brand routes, standard file names, review links and version stacking. Use for "push these to Frame and Monday", "send these for review", "upload to Frame.io", "/monday". Never uploads anything the user didn't name in that request.
---

# Frame.io + Monday delivery

Scripts: `integrations/frameio-monday/` (Python 3, standard library only). Full references in its `references/`
folder: `onboarding.md` (first-time connection), `configuration.md` (routes), `revisions.md` (new versions).
Credentials and routes live privately in `~/.config/vibe-editing/delivery/` — outside the repo, never committed.
Run Python as `python3` on Mac and `python` on Windows.

## First use
If credentials or this brand's route are missing, follow `references/onboarding.md`: one question at a time, their
own accounts only. Secrets go into the hidden prompts of `connect.py credentials` (run it in a terminal tab where they
can type) — never into the chat, never into files in the repo. Setup checks access without uploading a test file.

## Deliver
1. Resolve exactly which local files they asked for. "Push these to Frame and Monday" authorizes that batch; editing
   or rendering alone never does. Ask only for what's unresolved (files, brand, destination, naming).
2. Load the brand's route (default format: shorts / `SF`).
3. Write `<project or edited folder>/delivery/clips.json`: each clip's path, source code, TitleCase title, shoot date
   (not today's date unless it is), version. Remote name: `BRAND_SF_SOURCE_Title_Editor_YYYYMMDD_V#.mp4`.
4. Plan, summarise (count, brand, an example name, destination), then push:
```
python3 integrations/frameio-monday/deliver.py plan --brand <brand-slug> --clips <dir>/delivery/clips.json --out <dir>/delivery/plan.json
python3 integrations/frameio-monday/deliver.py push --plan <dir>/delivery/plan.json --ledger <dir>/delivery/batch.ledger.json --approved
```
5. Resume with the same plan and ledger if interrupted. Pending transcoding is "pending", not "delivered".
6. Return each Frame and Monday link.

No deletes, public share links, unrelated board changes, social posting or messages to teammates.
