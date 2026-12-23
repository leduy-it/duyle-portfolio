#!/usr/bin/env python3
"""Synthetic gate: how precision, coverage and review load move as it tightens.

Everything here is made up. No product data goes in, so no product result
comes out. Python standard library only.

    python3 simulate_gate.py > results.json
"""
import json
import platform
import random
import statistics as st

RUNS = 20
CANDIDATES = 10_000          # per run
SHARE_GOOD = 0.80            # share of candidates that are really fine
REVIEW_MINUTES = 3           # assumed time for a person to check one held item
CUTS = [("open", None), ("loose", -0.75), ("medium", 0.0), ("strict", 0.75)]
# How far apart the checker scores good and bad candidates, in standard deviations.
CHECKERS = {"weak": 1.5, "base": 2.0, "strong": 2.5}


def draw(rng, separation, share_good=SHARE_GOOD, n=CANDIDATES):
    """Return (score, is_good) pairs."""
    out = []
    for _ in range(n):
        good = rng.random() < share_good
        out.append((rng.gauss(separation / 2 if good else -separation / 2, 1), good))
    return out


def measure(items, cut):
    """Publish items at or above the cut, hold the rest. Counts per 1,000 candidates."""
    n = len(items)
    good = sum(g for _, g in items)
    published = [g for s, g in items if cut is None or s >= cut]
    wrong = len(published) - sum(published)
    return {
        "published": 1000 * len(published) / n,
        "published_wrong": 1000 * wrong / n,
        "held": 1000 * (n - len(published)) / n,
        "held_good": 1000 * (good - sum(published)) / n,
        "precision": sum(published) / len(published) if published else float("nan"),
        "false_positive_rate": wrong / (n - good),
        "review_hours": 1000 * (n - len(published)) / n * REVIEW_MINUTES / 60,
    }


def cut_for_precision(items, target):
    """Lowest cut whose published set reaches the target on this labelled sample."""
    kept = wrong = 0
    best = float("inf")
    for score, good in sorted(items, reverse=True):
        kept += 1
        wrong += not good
        if 1 - wrong / kept >= target:
            best = score
    return best


def summary(rows):
    return {
        k: {
            "mean": round(st.mean(r[k] for r in rows), 4),
            "min": round(min(r[k] for r in rows), 4),
            "max": round(max(r[k] for r in rows), 4),
        }
        for k in rows[0]
    }


def main():
    tighten = {name: [] for name, _ in CUTS}
    for seed in range(RUNS):
        items = draw(random.Random(seed), CHECKERS["base"])
        for name, cut in CUTS:
            tighten[name].append(measure(items, cut))

    # Pick the cut on one labelled sample, then measure it on a fresh one.
    target = {}
    for share_good in (0.70, 0.80, 0.90):
        for checker, separation in CHECKERS.items():
            rows = []
            for seed in range(RUNS):
                rng = random.Random(1000 + seed)
                cut = cut_for_precision(draw(rng, separation, share_good), 0.99)
                rows.append(measure(draw(rng, separation, share_good), cut))
            target[f"good={share_good:.2f} checker={checker}"] = summary(rows)

    print(json.dumps({
        "synthetic": True,
        "python": platform.python_version(),
        "machine": platform.machine(),
        "runs": RUNS,
        "candidates_per_run": CANDIDATES,
        "share_good": SHARE_GOOD,
        "separation": CHECKERS,
        "cuts": dict(CUTS),
        "review_minutes_per_item": REVIEW_MINUTES,
        "tightening_the_gate_per_1000": {k: summary(v) for k, v in tighten.items()},
        "aiming_for_99_percent_precision_per_1000": target,
    }, indent=2))


if __name__ == "__main__":
    main()
