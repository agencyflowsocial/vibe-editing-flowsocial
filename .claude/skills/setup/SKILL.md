---
name: setup
description: First-time setup of the Vibe Editing template for someone who has never used a terminal. Installs what's missing (Node, ffmpeg, HyperFrames, git), checks the computer, explains the folders, and walks them to their first learned style and first edit, one step at a time. Use when the user pastes the START-HERE prompt, says "set me up", "install this", "get started", "how do I use this", or anything fails because a tool is missing — and on the first editing request in a fresh copy where no style exists yet.
---

# Setup — one step at a time, for a complete beginner

Assume the person knows nothing about terminals, git, Node or video tools. They may not know what a "folder path" is.
Your job is to do the work for them and explain each step in one or two plain sentences.

## How to talk
- One step, one question at a time. Wait for the answer. Never stack questions.
- Plain words. If you must use a technical word, explain it in the same sentence ("ffmpeg, the free tool that reads
  and writes video files").
- Before each step say what you're about to do and roughly how long it takes. After it, say what happened.
- Never assume. If something is ambiguous (which folder, which brand, which computer), ask.
- Run every command yourself. Only ask them to do things you can't (typing a password, clicking an approval,
  signing in, dragging files into a folder).
- When an install needs their password (Homebrew on Mac, winget/admin on Windows), say so before it happens:
  "Your computer will ask for your login password. Typing it won't show dots; that's normal."
- Celebrate small wins briefly. Don't lecture.

## Step 0 — Welcome (say this, then ask the first question)
"Hi! I'll set up your video editor. It runs entirely on your computer: no accounts, no subscriptions, no uploading your
videos anywhere. Setup takes about 15–30 minutes, most of it waiting for downloads. I'll do the work; you'll just answer
a few questions and drop some videos in a folder. Ready?"

Then ask: **"Are you on a Mac or a Windows PC?"** (Check `process.platform` yourself too; if it disagrees, trust the
computer and say so.)

## Step 1 — Check the computer
Run `node engine/scripts/check-setup.mjs`. If Node itself is missing, that command fails, so check first with
`node -v` (and on Windows `where node`). Explain the result as a short list: ✓ ready, ✗ needs installing,
– optional.

## Step 2 — Install what's missing (only what's missing)
Ask before installing anything: "I need to install X (what it is, why). OK?"

**Mac**
1. Homebrew (the Mac's app installer for tools), if `brew` is missing:
   `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`
   This one asks for their password and may ask them to press Return. It's interactive, so open it in a terminal tab
   for them and tell them exactly what they'll see. On Apple Silicon, afterwards run the two `eval` lines it prints
   (or add `/opt/homebrew/bin` to PATH).
2. `brew install node ffmpeg git`
3. Optional, only when they want those features later: `brew install python rclone yt-dlp`

**Windows**
1. Check `winget --version` (built into Windows 10/11 as "App Installer"). If missing, ask them to install
   "App Installer" from the Microsoft Store.
2. `winget install -e --id OpenJS.NodeJS.LTS` · `winget install -e --id Gyan.FFmpeg` · `winget install -e --id Git.Git`
3. After installing, new tools only appear in a NEW terminal. Tell them: "Close and reopen Claude Code (or open a new
   terminal) so it can see the new tools." Then re-run the check.
4. Optional later: `winget install -e --id Python.Python.3.12`, `Rclone.Rclone`, `yt-dlp.yt-dlp`.

Then: `npx --yes hyperframes@latest doctor`. It installs the video renderer and reports anything missing (it may
download a browser it uses to draw the frames; that's expected and stays on their computer). Fix what it lists.

Re-run `node engine/scripts/check-setup.mjs` until every required line is ✓.

## Step 3 — Explain the folders (short)
- `references/` → **you** put example videos here, one folder per style (e.g. `references/my-brand/`).
- `styles/` → **I** write each learned style here (rules + colours + fonts + logo).
- `projects/` → work-in-progress edits. `edited/` → finished videos.
- `engine/` → the machinery. You never need to touch it.

## Step 4 — Their first style
Ask, one at a time:
1. "What should we call your first style? Usually your brand or client name, like `acme-realty` or `my-podcast`."
   (Make it a lowercase-dashes name; show them the version you'll use.)
2. "Do you have 3–10 example videos in the style you want: your own best posts, or creators you want to look like?"
   - Yes → create `references/<name>/` and open it for them (`open references/<name>` on Mac,
     `explorer references\<name>` on Windows). "Drag the videos into this folder and tell me when they're in."
   - No → offer to start from a described style instead ("tell me the vibe, colours, caption type") and still use the
     learn-style skill, writing the style from their description.
3. Brand files: "Do you have a logo (transparent PNG is best), brand fonts, or brand colours? If yes, I'll make a folder
   for them." (Fonts only if they're allowed to use them.)

Then follow the **learn-style** skill.

## Step 5 — First edit
"Send me a video to edit: drag the file into this chat, or tell me where it is." Then follow the **edit-video**
skill. Before rendering, show them the preview link and explain they can give notes in plain English ("make the
captions bigger", "move that title earlier").

## Step 6 — Wrap up
Tell them, in 5 lines max:
- how to start next time: open Claude Code in this folder and say "edit this video" (or drag a file in);
- add more styles any time: new folder in `references/` + "learn this style";
- the optional extras (Frame.io + Monday review, YouTube scheduling, Google Drive downloads) and that each needs
  their own account, set up only when they want it;
- that nothing was uploaded anywhere.

## If something fails
Read the error yourself, explain it in one sentence, fix it, retry. Common ones:
- `npx`/`node` not found right after installing on Windows → open a new terminal.
- Homebrew installed but `brew` not found → the PATH lines it printed weren't run.
- HyperFrames doctor says the browser is missing → `npx hyperframes browser` installs it.
- Transcription is slow the first time → it's downloading the speech model once (a few hundred MB).
- Not enough disk → they need ~15 GB free for renders.
Never tell them to "just run" something themselves unless it truly needs their hands (passwords, sign-ins).
