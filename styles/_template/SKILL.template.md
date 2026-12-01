---
name: style-{{style-name}}
description: The "{{Style name}}" editing style for {{brand/creator}} — {{one line: captions type, colours, graphics vibe}}. Use whenever the user wants a video edited for {{brand/creator/client names and nicknames}}, sends footage for them, mentions the "{{style-name}}" style, or gives notes on a project made in this style — even if they don't name the style.
---

# {{Style name}} style

This style was learned from the reference videos in `references/{{style-name}}/`.

1. Read `styles/{{style-name}}/STYLE.md` (the judgement) and `styles/{{style-name}}/style.json` (the numbers).
2. Read the last ~40 lines of `styles/{{style-name}}/NOTES.md`.
3. Follow the **edit-video** skill (`.claude/skills/edit-video/SKILL.md`) with `style: '{{style-name}}'`.
4. When the user gives a note that this style should always follow, add it to STYLE.md → "Learned from revisions".
