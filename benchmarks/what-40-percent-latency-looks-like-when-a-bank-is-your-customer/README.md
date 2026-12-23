# Toy pipeline: does a change move the median or the tail?

**This is a toy. It is not the bank's system, and none of these numbers describe it.** The service times are invented round numbers. Only the comparison between variants is of interest.

## Question

The post says the average can hide the part a customer feels. Can one change move the median and leave the tail, and can another do the reverse?

## Method

A queueing simulation in simulated milliseconds. No clock is read, so a busy machine cannot change the result.

- Five stages: prepare (80 ms, 4 workers), read (200 ms, 1), fields (120 ms, 1), check (80 ms, 1), format (40 ms, 4). Every stage serves first come, first served, with log-normal noise (sigma 0.25).
- Documents arrive at 2.5 per second on average. One arrival in ten is a burst of six documents.
- One document in ten is an oversized scan that costs three times as much at every stage.
- `parallel`: read, fields and check start together after prepare.
- `cache`: one document in five is an exact repeat and returns in 5 ms.
- `batching`: read waits up to 30 ms for company and takes up to 8 documents. Half of its cost is paid once per batch.
- `size cap`: a resize rule limits any document to 1.5 times the normal cost.
- 20 runs with seeds 1 to 20. Each run has 21,000 documents and drops the first 1,000. Within a run, every variant gets the same documents and arrival times.
- Percentiles use the nearest rank. Tables show the median over runs, then the lowest and highest run.

The parameters were set before the first run and were not tuned afterwards.

## Run it

```bash
python3 toy_pipeline.py > results.md
python3 toy_pipeline.py --rate 1.5 --csv /dev/null > results-1.5-per-second.md
python3 toy_pipeline.py --rate 3 --csv /dev/null > results-3-per-second.md
```

Standard library only. The recorded results come from Python 3.9.6 on an Apple M4 with macOS, about 30 seconds of CPU time for each command.

## Results

[results.md](results.md) has the tables and `results.csv` has every run. Change against the plain sequence at 2.5 documents per second:

| Change, alone | Average | p50 | p95 | p99 |
|---|---|---|---|---|
| Parallel stages | -19% | -24% | -10% | -7% |
| Cache | -38% | -43% | -30% | -31% |
| Batching | -4% | +3% | -14% | -24% |
| Size cap | -24% | -26% | -29% | -30% |
| All four | -65% | -63% | -66% | -69% |

Batching depends on load. At 1.5 documents per second it made the average 9% worse and p99 only 4% better. At 3 per second it cut p99 by 38%.

## Limits

- Different service times, worker counts or arrival patterns give different percentages.
- The p99 of one run is noisy: the plain sequence ranged from 4,558 to 6,103 ms.
- The cache and the size cap look good partly because the toy says how many repeats and oversized scans exist. Measure your own share first.
- The simulation says nothing about accuracy. A size cap or a cache can hurt it in a real system.
- Bursts always contain six documents, workers never fail and the network costs nothing.
