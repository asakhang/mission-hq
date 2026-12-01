# ig-saves: Instagram saves sorter (PC worker)

Sorts Asa's Instagram saved posts into collections: **Finance**, **Productivity**, **Memes**, **Anime**, **Sports**,
**Other**, plus **Review** for the few nobody can call. The point is finding the money and productivity saves, so a
post with no sign of either is left **unfiled** instead of being reviewed.

## How it decides (cheapest first)
1. **Keyword rules** (`rules.json`, no AI). Scores the username, display name, hashtags and caption. A post is filed
   only when one bucket clearly leads. Finance and Productivity also need a hit in the post itself, not just the
   account name. Money rule: a post that jokes about money or hustle but drops no actual game (no tips, steps,
   numbers) is a **meme**.
2. **Your account labels** (`data/account_labels.json`): accounts that show up 3+ times, labelled once on a tap page.
3. **Same account**: if the rules filed another save from that account, use that bucket.
4. **Bios** (`data/bios.json`, optional): account bio and Instagram category, scored with `bio_terms`.
5. **Haiku** (`data/llm_labels.json`): only the posts still unclear, caption and account name only.
6. Still unclear and no money/productivity word anywhere = **unfiled**.
7. **Your per-post calls** (`data/overrides.json`, `{"<post code>": "<bucket>"}`) always win.

Nothing moves on Instagram until Asa has checked the Finance and Productivity posts and approved. Filing then goes in
slow batches, and posts stay in "All posts".

## Files
| File | What |
|---|---|
| `rules.json` | Keyword lists, weights and thresholds. Edit and re-run. |
| `sort.py` | Applies everything above. Writes `data/sorted.csv` and `data/unclear.json`, prints counts per bucket. |
| `data/` | **Gitignored, stays on this PC** (the repo is public): the saves export, labels, bios, outputs, tap page. |

## Run
```bash
cd workers/ig-saves
python sort.py
```

## Getting `data/saves.json`
Collected from Instagram's saved feed in Asa's logged-in Chrome (read only, one page of ~20 posts every ~3 seconds),
saved to Downloads and moved here. Fields per post: `code`, `user`, `user_id`, `full_name`, `verified`, `caption`,
`taken`, `type`, `likes`, `collections`. The saved feed stopped at exactly 3,500 posts; that may be Instagram's cap.

## Notes
- Instagram's old profile-info endpoint (`web_profile_info`) returns 404 now, and `users/<id>/info` rate-limits
  quickly right after a big collection run. Look bios up on a later day, slowly, or skip them.
- Labels are tapped on a private claude.ai page (not in this repo) and copied into `data/` from the chat.

## Later (HQ M1)
Becomes a room in HQ: counts per bucket, the Review pile as answer buttons, and an Approve button before anything is
filed on Instagram.
