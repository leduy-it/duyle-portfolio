Python 3.9.6, 20 runs of 20000 documents at 1.5/s, simulated ms
Each cell: median over runs [lowest run to highest run]

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| sequence | 1063 [1038 to 1090] | 766 [748 to 803] | 2529 [2458 to 2602] | 3530 [3283 to 3728] |
| parallel | 799 [772 to 823] | 535 [517 to 562] | 2085 [1984 to 2166] | 3087 [2843 to 3301] |
| cache | 748 [726 to 763] | 574 [566 to 579] | 2027 [1950 to 2089] | 2840 [2724 to 2927] |
| batching | 1157 [1143 to 1183] | 882 [858 to 913] | 2595 [2538 to 2674] | 3362 [3205 to 3492] |
| size cap | 896 [873 to 911] | 681 [669 to 694] | 1854 [1794 to 1902] | 2608 [2430 to 2762] |
| parallel+cache | 542 [521 to 553] | 362 [356 to 367] | 1581 [1512 to 1631] | 2339 [2231 to 2434] |
| parallel+cache+batching | 537 [520 to 547] | 406 [400 to 411] | 1467 [1409 to 1504] | 1966 [1882 to 2040] |
| all four | 461 [451 to 470] | 398 [394 to 403] | 1112 [1088 to 1132] | 1417 [1346 to 1460] |

Change against 'sequence' on the same documents, same format

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| parallel | -25% [-26 to -24] | -31% [-31 to -30] | -18% [-19 to -16] | -12% [-13 to -11] |
| cache | -30% [-31 to -28] | -25% [-28 to -24] | -20% [-22 to -18] | -19% [-23 to -14] |
| batching | +9% [+8 to +10] | +15% [+13 to +16] | +3% [+1 to +4] | -4% [-7 to +1] |
| size cap | -16% [-17 to -15] | -11% [-14 to -10] | -27% [-28 to -25] | -26% [-28 to -23] |
| parallel+cache | -49% [-50 to -48] | -53% [-54 to -52] | -38% [-39 to -36] | -33% [-37 to -29] |
| parallel+cache+batching | -50% [-50 to -49] | -47% [-49 to -46] | -42% [-44 to -40] | -44% [-47 to -40] |
| all four | -57% [-57 to -56] | -48% [-50 to -47] | -56% [-57 to -55] | -60% [-61 to -57] |

Oversized scans: 10% of documents, 50% of the slowest 1% in 'sequence'
