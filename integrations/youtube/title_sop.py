"""
Key-free fallback titler used by highlight_post.py when a draft has no title in --titles.

Normally Claude writes each title itself from references/title_rules.md (no AI API key, nothing leaves the computer).
local_title() only runs for drafts Claude didn't title: it picks the strongest line from the transcript, preferring
a question a viewer would also ask, then a "You/Your ..." sentence, then the first substantive sentence with a number.
"""
import re


# ----------------------------------------------------------------- key-free local titler
_FILLER = {"so", "now", "okay", "yeah", "right", "well", "and", "but", "the", "a"}


def local_title(transcript: str, max_len: int = 70) -> str:
    """Fallback for drafts Claude did not title: pick the strongest line from the transcript.

    Preference order, all subs-first:
      1. A clean quoted-style question a viewer would also ask  -> keep it as a "quoted question".
      2. A blunt "You/Your ..." sentence.
      3. The first substantive sentence (numbers preferred), trimmed to length.
    """
    text = re.sub(r"\s+", " ", (transcript or "")).strip()
    if not text:
        return "Untitled clip"
    sents = [s.strip() for s in re.split(r"(?<=[.?!])\s+", text) if s.strip()]

    def short(s):
        s = s.strip(" .,-")
        return s if len(s) <= max_len else s[:max_len - 1].rstrip() + "…"

    # 1. question a viewer would ask (short, starts like a question)
    for s in sents:
        if s.endswith("?") and 12 <= len(s) <= max_len and re.match(
                r"(?i)^(how|what|should|why|can|do|is|when|where|i )\b", s):
            return f'"{short(s)}"'
    # 2. "You/Your" declarative
    for s in sents:
        if re.match(r"(?i)^(you|your|you're|you’re)\b", s) and 10 <= len(s):
            return short(s)
    # 3. first substantive sentence, numbers preferred
    numbered = [s for s in sents if re.search(r"[\$£€]|\b\d", s)]
    for s in (numbered or sents):
        words = s.split()
        if len(words) >= 4 and words[0].lower() not in _FILLER:
            return short(s)
    return short(sents[0])
