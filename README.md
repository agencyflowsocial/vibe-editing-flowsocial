# Vibe Editing — Claude video-editing template

**Your footage in, finished vertical videos out, in *your* editing style.** Claude learns the style from reference
videos you drop into a folder, saves it as a skill, then edits every new video to the same standard: captions,
motion graphics, b-roll, emphasis phrases, CTA, music, platform-safe layout, preview, then render.

- **Runs on your computer.** Mac or Windows. No cloud AI, no API keys, no uploading your footage.
- **Any style.** Nothing is hard-coded to one brand. Each style is a folder of rules, colours, fonts and logos.
- **Several styles.** One per brand or client (`references/client-a/`, `references/client-b/`, …).
- **Same quality bar for everyone.** The craft rules (safe zones, never covering faces, graphics that animate out,
  clean cuts, verify every render) come from a production pipeline and apply to every style.

**New here? Open [START-HERE.md](START-HERE.md)** and copy-paste its prompt into Claude Code.
Every other prompt you might need (styles, edits, changes, clips, delivery) is in **[PROMPTS.md](PROMPTS.md)**.

## How it works
1. Drop 3–10 example videos into `references/<style-name>/`.
2. Say **"learn my style"**. Claude measures pacing, cuts, colours, loudness, music and speech, looks at frames for
   caption font/size/position and graphics, and writes `styles/<style-name>/` plus a `style-<style-name>` skill.
3. Send a video and say **"edit this"**. Claude transcribes it locally, plans the graphics, builds an HTML composition,
   checks it with snapshots, gives you a preview link, then renders an MP4 when you say so.

## What's inside
| Folder | What |
|---|---|
| `.claude/skills/` | setup · learn-style · edit-video · make-clips · deliver-review · youtube-mids · drive-fetch |
| `engine/` | `build.mjs` (style-driven graphics builder), `SCENES.md` (every scene type), `principles/` (the craft rules), `scripts/` (prep, cut, reframe, analyse, verify — all Node, Mac + Windows) |
| `styles/` | learned styles; `_template/` (blank style), `_example/` (neutral demo look) |
| `references/` | your reference videos, one folder per style (videos aren't committed) |
| `integrations/` | optional: Frame.io + Monday review delivery, YouTube draft scheduling (your own accounts) |
| `chat-skill/` | a lighter skill for the Claude chat app: style analysis and edit planning from screenshots |

## Requirements (setup installs them for you)
Node.js 22+, ffmpeg, git, and HyperFrames (`npx hyperframes`, downloaded automatically). Optional: Python 3 (Frame.io/
Monday, YouTube), rclone (Google Drive), yt-dlp (YouTube links). About 15 GB free disk for renders.

## Commands Claude runs (for the curious)
```
node engine/scripts/check-setup.mjs
node engine/scripts/analyze-reference.mjs "<reference.mp4>" styles/<style>/_analysis/<name>
node engine/scripts/prep.mjs <style> <slug> "<video.mp4>"
node engine/scripts/cut.mjs <video> <transcript.json> <spans.json> <out.mp4>
node engine/scripts/reframe.mjs <landscape.mp4> <vertical.mp4>
node engine/scripts/check.mjs <slug> <t1,t2,…>        # build + lint + snapshot, prints only problems
npx hyperframes preview projects/<slug>  ·  npx hyperframes render -q delivery -o edited/<style>/<name>.mp4
node engine/scripts/verify-render.mjs edited/<style>/<name>.mp4
```

## Credits
Built from Flow Social's production editing workflow, the open-source **Vibe Editing** starter kit (MIT) and the
**captions** skill technique, rendered with **HyperFrames** (Apache-2.0). See [CREDITS.md](CREDITS.md).
