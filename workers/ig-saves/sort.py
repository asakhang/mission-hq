"""Sort Instagram saved posts into buckets with plain keyword rules (no AI).

Input:  data/saves.json           (exported from the browser, see README)
        data/account_labels.json  (optional: {"<username>": "<bucket>"} - you labelled the whole account)
        data/bios.json            (optional: account bios + IG category, looked up only for leftover accounts)
        data/llm_labels.json      (optional: labels from the Haiku step for posts nothing else could call)
        data/overrides.json       (optional: {"<post code>": "<bucket>"} - your manual calls always win)

Order for a post the keyword rules can't call: your account label, then the same account's other saves,
then the account bio, then Haiku. Still unclear with no money/productivity signal at all = "unfiled" (left alone).
Output: data/sorted.csv           (every post, its bucket, why, and the scores)
        data/unclear.json         (posts the rules couldn't call, for the Haiku step)
        prints a count per bucket

Run:    python sort.py
"""

from __future__ import annotations

import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
SERIOUS = ("finance", "productivity")


def load_json(path: Path, default):
    if not path.exists():
        return default
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def compile_caption_terms(terms: list[str]) -> list[tuple[str, re.Pattern]]:
    """Whole-word match for word terms; plain substring for emoji and symbols like '%'."""
    out = []
    for t in terms:
        t = t.lower()
        if re.fullmatch(r"[\w' ’:-]+", t):
            pat = re.compile(r"(?<!\w)" + re.escape(t) + r"(?!\w)")
        else:
            pat = re.compile(re.escape(t))
        out.append((t, pat))
    return out


class Rules:
    def __init__(self, raw: dict):
        self.weights = raw["weights"]
        self.min_score = raw["decide"]["min_score"]
        self.ratio = raw["decide"]["min_lead_ratio"]
        self.cats = {}
        for cat, lists in raw["categories"].items():
            self.cats[cat] = {
                "name": [t.lower() for t in lists["name"]],
                "hashtag": [t.lower() for t in lists["hashtag"]],
                "caption": compile_caption_terms(lists["caption"]),
            }
        self.useful = compile_caption_terms(raw["money_memes"]["useful_caption"])
        self.bio_terms = {c: compile_caption_terms(t) for c, t in raw.get("bio_terms", {}).items()
                          if not c.startswith("_") and c in self.cats}
        self.needs_content = set(raw["decide"].get("serious_needs_content", []))
        self.unfiled_without_serious = bool(raw["decide"].get("unfiled_without_money_or_productivity", False))


HASHTAG = re.compile(r"#(\w+)", re.UNICODE)
SHORT = 4  # terms this short need a word boundary, or substrings like "ceo" in "princeonpluto" would match


def name_hit(term: str, user: str, full_name: str) -> bool:
    if len(term) > SHORT:
        return term in re.sub(r"[^a-z0-9]", "", user + full_name)
    tokens = set(re.split(r"[^a-z]+", user + " " + full_name))
    flat_user = re.sub(r"[^a-z]", "", user)
    return term in tokens or flat_user.startswith(term) or flat_user.endswith(term)


def tag_hit(term: str, tags: list[str]) -> bool:
    if len(term) > SHORT:
        return any(term in tag for tag in tags)
    return term in tags


def score_post(post: dict, rules: Rules):
    """Return (scores, content_scores, hits, useful). content_scores leave out account-name hits."""
    user = (post.get("user") or "").lower()
    full_name = (post.get("full_name") or "").lower()
    caption = (post.get("caption") or "").lower()
    tags = [t.lower() for t in HASHTAG.findall(caption)]
    caption_no_tags = HASHTAG.sub(" ", caption)

    scores: dict[str, int] = {}
    content: dict[str, int] = {}
    hits: dict[str, list[str]] = {}
    for cat, r in rules.cats.items():
        s, cs, h = 0, 0, []
        for t in r["name"]:
            if name_hit(t, user, full_name):
                s += rules.weights["name"]
                h.append(f"name:{t}")
        for t in r["hashtag"]:
            if tag_hit(t, tags):
                s += rules.weights["hashtag"]
                cs += rules.weights["hashtag"]
                h.append(f"#{t}")
        for t, pat in r["caption"]:
            if pat.search(caption_no_tags):
                s += rules.weights["caption"]
                cs += rules.weights["caption"]
                h.append(f"cap:{t}")
        scores[cat], content[cat], hits[cat] = s, cs, h

    useful = [t for t, pat in rules.useful if pat.search(caption_no_tags)]
    return scores, content, hits, useful


def decide(scores: dict[str, int], content: dict[str, int], useful: list[str], rules: Rules) -> tuple[str, str]:
    bucket, reason = _decide(scores, useful, rules)
    if bucket in rules.needs_content and content.get(bucket, 0) == 0:
        return "unclear", f"{bucket} account name only, nothing in the post itself"
    return bucket, reason


def _decide(scores: dict[str, int], useful: list[str], rules: Rules) -> tuple[str, str]:
    """Return (bucket, reason). bucket 'unclear' means: send to the Haiku step."""
    memes = scores.get("memes", 0)
    serious_cat = max(SERIOUS, key=lambda c: scores.get(c, 0))
    serious = scores.get(serious_cat, 0)
    other_serious = scores.get([c for c in SERIOUS if c != serious_cat][0], 0)

    if max(scores.values()) == 0:
        return "unclear", "no keyword signals"

    # Your rule: joking about money/productivity without dropping game = meme.
    if memes >= rules.min_score and serious > 0:
        if not useful:
            return "memes", f"meme signals + {serious_cat} topic but nothing useful"
        if serious >= rules.min_score and serious >= memes:
            if serious >= rules.ratio * max(other_serious, 1) or other_serious == 0:
                return serious_cat, f"meme-ish but has useful content ({', '.join(useful[:3])})"
        return "unclear", "mixed meme + serious signals"

    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    (top, top_s), (_, second_s) = ranked[0], ranked[1]
    if top_s >= rules.min_score and (second_s == 0 or top_s >= rules.ratio * second_s):
        return top, "clear keyword lead"
    return "unclear", "weak or tied signals"


def account_majority(first_pass: list[tuple[dict, str]]) -> dict[str, str]:
    """For each account, the bucket the rules gave most of its posts (only when there is one clear winner)."""
    per: dict[str, Counter] = {}
    for p, bucket in first_pass:
        if bucket != "unclear":
            per.setdefault(p.get("user"), Counter())[bucket] += 1
    out = {}
    for user, c in per.items():
        top = c.most_common(2)
        if len(top) == 1 or top[0][1] > top[1][1]:
            out[user] = top[0][0]
    return out


def add_bio(scores, content, hits, bio: dict, rules: Rules) -> None:
    """Add hits from the account's bio and Instagram category (bio_terms in rules.json). Counts as content."""
    text = " ".join(filter(None, [bio.get("biography"), bio.get("category")])).lower()
    for cat, terms in rules.bio_terms.items():
        for t, pat in terms:
            if pat.search(text):
                scores[cat] += rules.weights["bio"]
                content[cat] += rules.weights["bio"]
                hits[cat].append(f"bio:{t}")


def main() -> int:
    saves_path = DATA / "saves.json"
    if not saves_path.exists():
        print(f"Missing {saves_path}. Export it from the browser first (see README).")
        return 1

    rules = Rules(load_json(HERE / "rules.json", None))
    saves = load_json(saves_path, [])
    account_labels = load_json(DATA / "account_labels.json", {})  # {"username": "memes"}: you labelled the account
    bios = load_json(DATA / "bios.json", {})                      # {"username": {"biography", "category", ...}}
    llm = load_json(DATA / "llm_labels.json", {})
    overrides = load_json(DATA / "overrides.json", {})
    buckets_ok = set(rules.cats) | {"other", "review", "unfiled"}

    # Pass 1: keyword rules only.
    first = []
    for p in saves:
        scores, content, hits, useful = score_post(p, rules)
        first.append((p, decide(scores, content, useful, rules)[0]))
    majority = account_majority(first)

    rows, unclear = [], []
    for p in saves:
        code, user = p["code"], p.get("user")
        scores, content, hits, useful = score_post(p, rules)
        bucket, reason = decide(scores, content, useful, rules)
        source = "rules"

        if bucket == "unclear" and user in account_labels:
            bucket, reason, source = account_labels[user], "you labelled this account", "you (account)"
        if bucket == "unclear" and user in majority:
            bucket, reason, source = majority[user], "same account's other saves", "same account"
        if bucket == "unclear" and user in bios:
            add_bio(scores, content, hits, bios[user], rules)
            b_bucket, b_reason = decide(scores, content, useful, rules)
            if b_bucket != "unclear":
                bucket, reason, source = b_bucket, f"with bio: {b_reason}", "bio"
        if bucket == "unclear" and code in llm:
            lab = str(llm[code]).lower()
            bucket = lab if lab in buckets_ok else "review"
            reason, source = f"haiku said {lab}", "haiku"
        if bucket == "unclear" and rules.unfiled_without_serious and not any(scores[c] for c in SERIOUS):
            bucket, reason, source = "unfiled", "no money or productivity signal at all", "rules"
        if code in overrides:
            bucket, reason, source = overrides[code], "your override", "you"
        if bucket == "unclear":
            unclear.append({"code": code, "user": user, "full_name": p.get("full_name"),
                            "caption": (p.get("caption") or "")[:400]})

        rows.append({
            "bucket": bucket,
            "source": source,
            "reason": reason,
            "url": f"https://www.instagram.com/p/{code}/",
            "user": user,
            "full_name": p.get("full_name"),
            "caption": (p.get("caption") or "").replace(chr(10), " ")[:200],
            **{f"score_{c}": scores[c] for c in rules.cats},
            "hits": "; ".join(h for c in rules.cats for h in hits[c]),
            "code": code,
        })

    with (DATA / "sorted.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    with (DATA / "unclear.json").open("w", encoding="utf-8") as f:
        json.dump(unclear, f, ensure_ascii=False, indent=0)

    counts = Counter(r["bucket"] for r in rows)
    sources = Counter(r["source"] for r in rows)
    print(f"{len(rows)} posts")
    for b, n in counts.most_common():
        print(f"  {b:<13} {n}")
    print("decided by: " + ", ".join(f"{s} {n}" for s, n in sources.most_common()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
