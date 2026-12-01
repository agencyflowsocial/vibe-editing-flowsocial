---
name: drive-fetch
description: Download raw footage from a Google Drive folder or file link to this computer fast and verified, using rclone with the user's own read-only Google sign-in. Use when the user pastes a drive.google.com link and wants the footage — "download this footage", "grab this drive folder", "pull these clips".
---

# Google Drive → local footage (rclone)

Never the browser (slow, zips fail on big folders). rclone does parallel, resumable, verified downloads.

## One-time setup (with them, one step at a time)
1. Install rclone with their OK: `brew install rclone` (Mac) / `winget install -e --id Rclone.Rclone` (Windows).
2. Create a read-only Google Drive remote named `gdrive`, in a terminal tab where they can follow along:
   `rclone config create gdrive drive scope=drive.readonly`
   It opens their browser for their own Google sign-in. Tell them that's expected.
3. Test: `rclone lsd gdrive: --max-depth 1`.

## Each download
- Folder link `…/folders/<ID>` → one project. File link `…/file/d/<ID>/…` → its own project.
- Destination: `projects/_sources/<YYYY-MM-DD>_<slug>/` (or where they ask; external drive for 100 GB+).
1. Reachable + size: `rclone size gdrive: --drive-root-folder-id=<ID>` (folders). An error = not shared with that account.
2. Free space first (Mac `df -g .`, Windows `Get-PSDrive`). Need size + 15 GB. If short, stop and say so.
3. Folder:
   `rclone copy gdrive: "<dest>" --drive-root-folder-id=<ID> --transfers=8 --multi-thread-streams=8 --drive-acknowledge-abuse --stats=10s --stats-one-line -v --log-file "<dest>/_fetch.log"`
   File:
   `rclone backend copyid gdrive: <ID> "<dest>/" --multi-thread-streams=8 --drive-acknowledge-abuse`
   Run big ones in the background and report progress from the log when asked.
4. Verify folders: `rclone check gdrive: "<dest>" --drive-root-folder-id=<ID> --one-way`. Report file count + size.
Then hand off to edit-video or make-clips.
