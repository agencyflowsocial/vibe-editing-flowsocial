# Styles

Each folder is one learned editing style, written by the **learn-style** skill:

| file | what |
|---|---|
| `STYLE.md` | the judgement: captions, pacing, graphics, sound, "never" rules, rules learned from revisions |
| `style.json` | the numbers the builder uses: colours, fonts, caption settings, motion, music level |
| `NOTES.md` | log of every video edited in this style (uniqueness check, fixes) |
| `assets/` | logo, fonts, music, sound effects (copied into each project as `style-assets/`) |

`_template/` is the blank starting point. `_example/` is a neutral demo look for testing before any style is learned.
Every style also gets a skill in `.claude/skills/style-<name>/` so Claude picks it up when you mention the brand.
