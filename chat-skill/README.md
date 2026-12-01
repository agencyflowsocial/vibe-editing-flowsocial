# Chat skill — use the style coach in the Claude chat app

The full editor runs in **Claude Code** (it renders video on your computer). This lighter skill works in the
**Claude chat app** (web, desktop, mobile): learn a style from screenshots, plan edits from a transcript, write caption
files, review drafts from frames. It writes the same `STYLE.md` / `style.json` files the full editor uses.

## Install it in Claude chat
1. Download `video-style-coach.zip` from this folder.
2. In Claude: **Settings → Capabilities → Skills → Upload skill**, choose the zip. (Skills need to be turned on for your
   plan/organisation; an admin may need to allow it.)
3. In any chat: share screenshots of videos you like and say "learn this editing style".

## Rebuild the zip after editing the skill
Mac: `cd chat-skill && zip -r video-style-coach.zip video-style-coach`
Windows (PowerShell): `cd chat-skill; Compress-Archive -Force video-style-coach video-style-coach.zip`
