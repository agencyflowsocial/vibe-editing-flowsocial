# Prompts — copy, paste, done

Paste these into Claude Code. Words in `<angle brackets>` are yours to change.
After setup, always open Claude Code **in the "Vibe Editing" folder** so the editing skills load.

## 1. First-time setup
```text
Hi Claude! I want to set up the Vibe Editing template on my computer. I'm not technical, so please do everything for
me, one step at a time, and explain what you're doing in simple words.

1. Download the template from GitHub into a folder called "Vibe Editing" in my Documents folder:
   https://github.com/agencyflowsocial/vibe-editing-flowsocial
   (If git isn't installed, install it for me first.)
2. Read that folder's CLAUDE.md, then follow its setup skill (.claude/skills/setup/SKILL.md) from the beginning.
3. When setup is done, tell me exactly how to open Claude Code in the "Vibe Editing" folder next time, so all the
   editing skills load automatically.

Ask me one question at a time and wait for my answer.
```

## 2. Setup stopped halfway / something's broken
```text
My Vibe Editing setup didn't finish (or something isn't working). Run the setup check, tell me in plain words what's
missing, fix it for me, and continue the setup from where it stopped.
```

## 3. Teach it your style
**First style**
```text
I put my example videos in references/<my-brand>. Learn my editing style from them. Ask me anything you need
(logo, fonts, colours, music) one question at a time, then show me a test so I can tell you if it looks right.
```
**No example videos yet**
```text
I don't have example videos yet. Help me create my editing style by asking me questions: the vibe, caption style,
colours, fonts and the kind of graphics I like. Then save it as my "<my-brand>" style and show me a test.
```
**Another style (e.g. a second client)**
```text
I added videos to references/<client-name>. Learn this as a separate style called "<client-name>". Keep my other
styles as they are.
```
**Improve a style**
```text
I added more videos to references/<my-brand>. Update my <my-brand> style with them and tell me what changed.
```
**Add brand files**
```text
Here's my logo / font / brand colours: <drag files in or paste hex codes>. Add them to my <my-brand> style.
```

## 4. Edit a video
**Finished cut, add captions + graphics**
```text
Edit this video in my <my-brand> style: <drag the video in, or paste its location>. Show me a preview before rendering.
```
**Raw footage with mistakes / several takes**
```text
This is a raw recording with mistakes and retakes: <video>. Cut out the flubs, keep the best take, then edit it in my
<my-brand> style. Show me the preview.
```
**Horizontal (landscape) video → vertical**
```text
This video is horizontal: <video>. Make it vertical, keep the speaker in frame, then edit it in my <my-brand> style.
```
**Captions behind the head**
```text
Edit <video> in my <my-brand> style with the captions behind my head.
```
**Use my b-roll / photos / music**
```text
Use these in the edit: <drag in b-roll clips, photos or a music file>. <Where to use them, e.g. "the photos when I talk
about the kitchen">.
```
**Ad with a call to action**
```text
This is an ad. End it with a "<Book a call / Get the list / DM me>" button that gets tapped when I say "<word>".
```

## 5. Changes and export
```text
Changes: <e.g. "captions bigger", "move the title earlier", "the price graphic disappears too fast",
"captions cover my face at 0:12", "use a calmer song">.
```
```text
Looks good, render it and save it.
```
```text
Always do this for my <my-brand> style from now on: <the rule>.
```

## 6. Long videos → short clips
```text
Make <5> short vertical clips from this <podcast / interview / talk> in my <my-brand> style: <video or YouTube link>.
Show me the moments you picked before you cut them.
```
```text
Make horizontal 3–10 minute highlight videos for my YouTube channel from this recording: <video>.
```

## 7. Optional extras (each uses your own account)
**Google Drive footage**
```text
Download the footage from this Google Drive link: <link>. Set it up for me if it's the first time.
```
**Frame.io + Monday review**
```text
Set up Frame.io and Monday delivery for me, one step at a time.
```
```text
Push these videos to Frame and Monday for review: <which videos>.
```
**YouTube scheduling**
```text
I uploaded my videos to YouTube as private drafts. Write titles and schedule them on my channel. Show me the plan first.
```

## 8. Keeping it updated
```text
Update my Vibe Editing template to the latest version from GitHub without touching my styles, references or projects.
```

## Claude chat app (no rendering, just style + planning)
Upload `chat-skill/video-style-coach.zip` in **Settings → Capabilities → Skills**, then:
```text
Here are screenshots from videos I love. Learn this editing style and write it as STYLE.md and style.json for my
Vibe Editing template.
```
```text
Here's my script. Plan the edit: which lines get big captions, where graphics and b-roll go, and the call to action.
```
