# Gate simulation

**Question.** When a publishing gate gets stricter, how do precision, coverage and review load move together? And at a fixed precision target, how much does a better checker help?

**This is synthetic.** The scores are random numbers. No Growtrics data, settings or results are used, and nothing here measures that product.

## Method

- Each run draws 10,000 candidates. 80% are fine, 20% are wrong.
- A checker gives every candidate a score from a normal distribution with standard deviation 1. Fine and wrong candidates have different means. The distance between the means is the checker's strength: weak 1.5, base 2.0, strong 2.5.
- The gate publishes scores at or above a cut and holds the rest. Cuts for the base checker: loose -0.75, medium 0, strict 0.75.
- Review time assumes 3 minutes per held item.
- For the 99% target, the cut is chosen on one labelled sample of 10,000 and measured on a fresh sample of 10,000.
- 20 runs with fixed seeds.

## Run it

```bash
python3 simulate_gate.py > results.json
```

Python standard library only. The committed `results.json` came from Python 3.9.6 on an Apple M4, in about 6 seconds.

## Results

Mean of 20 runs, per 1,000 candidates. Lowest and highest run in brackets.

| Gate | Published | Wrong published | Held | Fine but held | Precision | Review hours |
| --- | --- | --- | --- | --- | --- | --- |
| Loose | 849 (843 to 855) | 81 (76 to 85) | 151 (145 to 157) | 32 (29 to 34) | 90.5% (90.0 to 91.0) | 7.6 (7.3 to 7.8) |
| Medium | 704 (696 to 713) | 32 (29 to 34) | 296 (287 to 304) | 127 (123 to 131) | 95.5% (95.1 to 95.9) | 14.8 (14.3 to 15.2) |
| Strict | 487 (482 to 494) | 8 (7 to 9) | 513 (506 to 518) | 320 (312 to 331) | 98.4% (98.1 to 98.7) | 25.6 (25.3 to 25.9) |

Aiming for 99% precision, 80% of candidates fine:

| Checker | Published | Precision on the fresh sample |
| --- | --- | --- |
| Weak | 130 (73 to 211) | 99.0% (98.5 to 99.4) |
| Base | 374 (302 to 429) | 99.0% (98.6 to 99.5) |
| Strong | 587 (547 to 618) | 99.0% (98.7 to 99.3) |

`results.json` also has the 99% target with 70% and 90% of candidates fine. The strong checker publishes the most in all three cases.

## Limits

- The shape follows from the assumptions. Real scores are rarely two tidy bell curves, so do not use these counts to plan a real queue.
- The weak checker's result moves a lot between runs, because few items clear a 99% cut.
- A cut that reached 99% on the labelled sample sometimes landed below 99% on the fresh one. A real gate needs a safety margin and a second measurement.
- The reviewer's own mistakes are not modelled.
