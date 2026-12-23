Python 3.9.6, 20 runs of 20000 documents at 2.5/s, simulated ms
Each cell: median over runs [lowest run to highest run]

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| sequence | 1438 [1395 to 1484] | 1143 [1114 to 1197] | 3545 [3346 to 3798] | 5077 [4558 to 6103] |
| parallel | 1161 [1117 to 1204] | 872 [842 to 917] | 3169 [2984 to 3425] | 4739 [4190 to 5747] |
| cache | 900 [865 to 924] | 653 [636 to 667] | 2483 [2362 to 2573] | 3566 [3337 to 3884] |
| batching | 1377 [1350 to 1422] | 1177 [1153 to 1239] | 3020 [2937 to 3106] | 3863 [3680 to 4086] |
| size cap | 1101 [1055 to 1128] | 849 [822 to 877] | 2506 [2335 to 2623] | 3564 [3238 to 3922] |
| parallel+cache | 683 [651 to 705] | 431 [415 to 444] | 2070 [1941 to 2163] | 3123 [2927 to 3515] |
| parallel+cache+batching | 611 [589 to 624] | 454 [441 to 464] | 1657 [1585 to 1713] | 2264 [2152 to 2367] |
| all four | 505 [491 to 513] | 428 [420 to 435] | 1221 [1179 to 1253] | 1589 [1546 to 1654] |

Change against 'sequence' on the same documents, same format

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| parallel | -19% [-20 to -19] | -24% [-25 to -23] | -10% [-11 to -9] | -7% [-8 to -6] |
| cache | -38% [-40 to -36] | -43% [-44 to -41] | -30% [-34 to -26] | -31% [-39 to -23] |
| batching | -4% [-7 to -2] | +3% [+1 to +4] | -14% [-19 to -11] | -24% [-34 to -18] |
| size cap | -24% [-25 to -21] | -26% [-27 to -25] | -29% [-31 to -27] | -30% [-37 to -25] |
| parallel+cache | -53% [-54 to -51] | -63% [-63 to -61] | -42% [-45 to -38] | -38% [-45 to -32] |
| parallel+cache+batching | -58% [-59 to -56] | -61% [-61 to -59] | -53% [-56 to -50] | -56% [-61 to -51] |
| all four | -65% [-66 to -64] | -63% [-64 to -61] | -66% [-68 to -63] | -69% [-73 to -65] |

Oversized scans: 10% of documents, 30% of the slowest 1% in 'sequence'
