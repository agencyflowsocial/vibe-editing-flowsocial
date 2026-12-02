# Vibe Editing (Flow Social template) — how to run this folder

This is a video-editing kit that Claude runs. The person using it is probably **not technical**: do the work yourself,
never make them type commands or edit files, explain each step in plain words, ask one question at a time, and
never assume (which style, which file, which brand — ask when unsure).

Everything runs on their computer: Node + ffmpeg + HyperFrames (open-source HTML→video renderer) + local Whisper for
transcripts. **No cloud AI, no API keys for AI, no uploading footage.** Never use `hyperframes transcribe --engine heygen`,
`snapshot --describe`, `hyperframes share/publish`, or any paid/cloud model.

## Route the request
| They say / do | Skill |
|---|---|
| pasted the START-HERE prompt, "set me up", a tool is missing, first time | `.claude/skills/setup` |
| "learn my style", added videos to `references/`, "update my style" | `.claude/skills/learn-style` |
| sends a video, "edit this", "edit this for <brand>", notes, "render" | `.claude/skills/edit-video` (+ the matching `style-<name>` skill) |
| long recording / YouTube link → several shorts | `.claude/skills/make-clips` |
| "push to Frame and Monday", "send for review" | `.claude/skills/deliver-review` |
| 16:9 highlight "mids", "schedule my YouTube drafts" | `.claude/skills/youtube-mids` |
| Google Drive link with footage | `.claude/skills/drive-fetch` |

No style learned yet (only `styles/_example`, `styles/_template`) and they want an edit → setup/learn-style first,
or offer `_example` as a temporary neutral look.

## Folders
- `references/<style>/` — their example videos (gitignored media). `styles/<style>/` — learned style: `STYLE.md`
  (judgement), `style.json` (numbers), `NOTES.md` (log), `assets/` (logo, fonts, music, sfx).
- `projects/<slug>/` — work in progress (gitignored). `edited/<style>/` — finished videos (gitignored).
- `engine/` — builder (`build.mjs`), scene catalog (`SCENES.md`), craft rules (`principles/`), scripts (`scripts/`).
- `integrations/` — optional Frame.io/Monday, YouTube (Python, their own accounts; secrets in `~/.config/vibe-editing/`).
- `chat-skill/` — a lighter version for the Claude chat app (no rendering there).

## Rules
- The craft rules in `engine/principles/editing-principles.md` apply to every edit; the style decides the look.
- Edit `projects/<slug>/edit.mjs`, never the generated `index.html`.
- Captions go in front of the video. Behind-the-head (matte) only when they ask, or their STYLE.md says always.
- Work lean: read only the parts of files you need, check with `engine/scripts/check.mjs`, run renders in the background.
- Preview before rendering. Render only when they ask. Never delete or overwrite their source files.
- Never put secrets in the repo or the chat. Never publish/upload/post anything without that exact request.
- When they correct something a style should always do, write it into that style's STYLE.md ("Learned from revisions").
- Commands work on Mac and Windows: use `node engine/scripts/*.mjs`, not shell-specific scripts. Python is `python3` on
  Mac, `python` on Windows.
- Changing `engine/build.mjs` or `engine.css` affects every style: back up first, new options default to old behaviour.
