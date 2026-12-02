# What makes a postable mid

Claude scores every non-filler segment 0–100 for **subscriber potential** (subscribers per 1,000 views), using the
weights in `patterns.json`, then shows the user a ranked review table. The user picks.

## The 7 scored dimensions (weights sum to 100)

| Dimension | Weight | What earns it |
|---|---|---|
| **Payoff** | 30 | One concrete answer, reframe or instruction the segment lands on. No payoff → not postable. |
| **Portability** | 20 | Useful to a stranger outside that exact situation. Broad lessons beat hyper-niche ones. |
| **Hook numbers** | 15 | The problem is concrete and carries real numbers (price, budget, timeline, results). Numbers = stakes. |
| **Title pattern** | 10 | The best of 3 title options fits a strong pattern in `title_rules.md`. |
| **Duration** | 10 | 3–10 min = full marks. 90 s–3 min ok. Under 90 s or over 20 min loses points. |
| **Self-contained** | 10 | Opens cold on the problem; no "like I said earlier" or references to someone from before. |
| **On-topic** | 5 | Matches the channel's core topics (`on_brand_topics` in `patterns.json`; ask the user to fill it in once). |

`score ≥ 55` = postable (change `min_score_to_post` in `patterns.json`).

## What to write down per candidate (in the review table)
id · start–end · 3 title options · the hook line (verbatim) · the payoff line (verbatim) · payoff strength,
portability and self-contained (0–1 each) · main topic · the numbers mentioned · score · one-line summary.

## Drop the candidate when
- it is filler (hype, "who's next", mic check, ad read);
- there is no identifiable payoff;
- it can't end on the payoff without cutting mid-thought;
- it only makes sense with context from earlier in the recording.

## Not the goal
Raw views or click-through. Curiosity-style titles often win clicks but convert fewer subscribers. A one-off reach
play is fine when the user asks for it; it is not the default.
