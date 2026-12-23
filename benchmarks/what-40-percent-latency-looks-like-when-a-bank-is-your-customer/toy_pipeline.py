#!/usr/bin/env python3
"""Toy document pipeline: which change moves the median, and which moves the tail?

A simulation in simulated milliseconds. Nothing here is timed on a real clock,
so a busy machine cannot change the result. It is not any bank's system and the
service times are invented round numbers. Standard library only.
"""
import argparse
import csv
import heapq
import math
import random
import statistics
import sys

# --- The toy, chosen before the first run and not tuned afterwards ---------
ARRIVALS_PER_S = 2.5     # documents per second, on average
BURST_SHARE = 0.10       # 1 arrival in 10 is a burst ...
BURST_SIZE = 6           # ... of six documents at once
BIG_SHARE = 0.10         # 1 document in 10 is an oversized scan ...
BIG_FACTOR = 3.0         # ... that takes three times as long at every stage
SIGMA = 0.25             # log-normal noise on every stage, mean 1
STAGES = {               # name: (ms for a normal document, workers)
    "prepare": (80, 4),
    "read": (200, 1),
    "fields": (120, 1),
    "check": (80, 1),
    "format": (40, 4),
}
MIDDLE = ("read", "fields", "check")  # need "prepare", not each other
CACHE_HIT_SHARE = 0.20   # 1 document in 5 is an exact repeat
CACHE_MS = 5
BATCH_MAX = 8            # batching applies to "read" only
BATCH_WAIT_MS = 30
BATCH_FIXED = 0.5        # half of the "read" cost is paid once per batch
SIZE_CAP = 1.5           # resize rule: no document costs more than 1.5x

VARIANTS = {
    "sequence": (),
    "parallel": ("parallel",),
    "cache": ("cache",),
    "batching": ("batching",),
    "size cap": ("cap",),
    "parallel+cache": ("parallel", "cache"),
    "parallel+cache+batching": ("parallel", "cache", "batching"),
    "all four": ("parallel", "cache", "batching", "cap"),
}


def make_documents(seed, n, rate=ARRIVALS_PER_S):
    """The same seed gives every variant the same documents and arrival times."""
    rng = random.Random(seed)
    per_event = 1 + BURST_SHARE * (BURST_SIZE - 1)
    gap_ms = 1000.0 * per_event / rate
    docs, now = [], 0.0
    while len(docs) < n:
        now += rng.expovariate(1.0 / gap_ms)
        for _ in range(BURST_SIZE if rng.random() < BURST_SHARE else 1):
            docs.append({
                "at": now,
                "size": BIG_FACTOR if rng.random() < BIG_SHARE else 1.0,
                "repeat": rng.random() < CACHE_HIT_SHARE,
                "noise": {s: math.exp(rng.gauss(-SIGMA * SIGMA / 2, SIGMA)) for s in STAGES},
            })
    return docs[:n]


def serve(ready, cost, workers):
    """First come, first served, with a fixed number of workers."""
    free = [0.0] * workers
    done = {}
    for i in sorted(ready, key=lambda k: (ready[k], k)):
        start = max(ready[i], heapq.heappop(free))
        done[i] = start + cost[i]
        heapq.heappush(free, done[i])
    return done


def serve_batched(ready, cost):
    """One worker. Waits up to BATCH_WAIT_MS for company, then takes up to BATCH_MAX."""
    order = sorted(ready, key=lambda k: (ready[k], k))
    done, free, i = {}, 0.0, 0
    while i < len(order):
        window_end = ready[order[i]] + BATCH_WAIT_MS
        if i + BATCH_MAX <= len(order):
            window_end = min(window_end, ready[order[i + BATCH_MAX - 1]])
        start = max(free, window_end)
        batch = [k for k in order[i:i + BATCH_MAX] if ready[k] <= start]
        costs = [cost[k] for k in batch]
        free = start + BATCH_FIXED * max(costs) + (1 - BATCH_FIXED) * sum(costs)
        for k in batch:
            done[k] = free
        i += len(batch)
    return done


def simulate(docs, options):
    todo = [i for i, d in enumerate(docs) if not ("cache" in options and d["repeat"])]

    def cost(stage):
        cap = SIZE_CAP if "cap" in options else BIG_FACTOR
        base = STAGES[stage][0]
        return {i: base * min(docs[i]["size"], cap) * docs[i]["noise"][stage] for i in todo}

    def run(stage, ready):
        if stage == "read" and "batching" in options:
            return serve_batched(ready, cost(stage))
        return serve(ready, cost(stage), STAGES[stage][1])

    ready = run("prepare", {i: docs[i]["at"] for i in todo})
    if "parallel" in options:
        ends = [run(stage, ready) for stage in MIDDLE]
        ready = {i: max(e[i] for e in ends) for i in todo}
    else:
        for stage in MIDDLE:
            ready = run(stage, ready)
    done = run("format", ready)
    return [done[i] - d["at"] if i in done else CACHE_MS for i, d in enumerate(docs)]


def percentile(ordered, p):
    """Nearest rank: the smallest value with at least p% of the sample at or below it."""
    return ordered[max(0, math.ceil(p / 100 * len(ordered)) - 1)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", type=int, default=20)
    ap.add_argument("--docs", type=int, default=20000, help="documents per run")
    ap.add_argument("--warmup", type=int, default=1000, help="first documents to drop")
    ap.add_argument("--rate", type=float, default=ARRIVALS_PER_S, help="documents per second")
    ap.add_argument("--csv", default="results.csv")
    args = ap.parse_args()

    rows, tail_big, tail_count = [], 0, 0
    for seed in range(1, args.runs + 1):
        docs = make_documents(seed, args.docs + args.warmup, args.rate)
        for name, options in VARIANTS.items():
            times = simulate(docs, options)[args.warmup:]
            ordered = sorted(times)
            row = {"variant": name, "seed": seed, "mean": statistics.fmean(times)}
            row.update({f"p{p}": percentile(ordered, p) for p in (50, 95, 99)})
            rows.append(row)
            if name == "sequence":
                sizes = [d["size"] for d in docs[args.warmup:]]
                slow = [s for t, s in zip(times, sizes) if t >= row["p99"]]
                tail_big += sum(s > 1 for s in slow)
                tail_count += len(slow)

    with open(args.csv, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["variant", "seed", "mean", "p50", "p95", "p99"],
                           lineterminator="\n")
        w.writeheader()
        for r in rows:
            w.writerow({k: f"{v:.1f}" if isinstance(v, float) else v for k, v in r.items()})

    metrics = ("mean", "p50", "p95", "p99")
    base = {r["seed"]: r for r in rows if r["variant"] == "sequence"}
    print(f"Python {sys.version.split()[0]}, {args.runs} runs of {args.docs} documents at {args.rate:g}/s, simulated ms")
    print("Each cell: median over runs [lowest run to highest run]\n")
    print("| variant | " + " | ".join(metrics) + " |")
    print("|---|" + "---|" * len(metrics))
    for name in VARIANTS:
        mine = [r for r in rows if r["variant"] == name]
        cells = []
        for m in metrics:
            v = [r[m] for r in mine]
            cells.append(f"{statistics.median(v):.0f} [{min(v):.0f} to {max(v):.0f}]")
        print(f"| {name} | " + " | ".join(cells) + " |")
    print("\nChange against 'sequence' on the same documents, same format\n")
    print("| variant | " + " | ".join(metrics) + " |")
    print("|---|" + "---|" * len(metrics))
    for name in list(VARIANTS)[1:]:
        mine = [r for r in rows if r["variant"] == name]
        cells = []
        for m in metrics:
            v = [100 * (r[m] / base[r["seed"]][m] - 1) for r in mine]
            cells.append(f"{statistics.median(v):+.0f}% [{min(v):+.0f} to {max(v):+.0f}]")
        print(f"| {name} | " + " | ".join(cells) + " |")
    print(f"\nOversized scans: {100 * BIG_SHARE:.0f}% of documents, "
          f"{100 * tail_big / tail_count:.0f}% of the slowest 1% in 'sequence'")


if __name__ == "__main__":
    main()
