Python 3.9.6, 20 runs of 20000 documents at 3/s, simulated ms
Each cell: median over runs [lowest run to highest run]

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| sequence | 1849 [1786 to 1971] | 1452 [1390 to 1557] | 4677 [4485 to 5385] | 6820 [5985 to 9274] |
| parallel | 1566 [1505 to 1689] | 1156 [1090 to 1257] | 4324 [4159 to 5052] | 6494 [5625 to 9020] |
| cache | 1019 [973 to 1058] | 738 [711 to 765] | 2858 [2689 to 3002] | 4153 [3792 to 4709] |
| batching | 1516 [1483 to 1580] | 1347 [1319 to 1409] | 3285 [3154 to 3367] | 4195 [3949 to 4512] |
| size cap | 1288 [1235 to 1326] | 1019 [974 to 1070] | 3057 [2856 to 3370] | 4271 [3926 to 5138] |
| parallel+cache | 798 [756 to 836] | 507 [486 to 535] | 2490 [2306 to 2625] | 3771 [3402 to 4236] |
| parallel+cache+batching | 655 [632 to 674] | 487 [471 to 500] | 1776 [1700 to 1841] | 2445 [2327 to 2565] |
| all four | 529 [514 to 539] | 448 [440 to 456] | 1290 [1245 to 1319] | 1691 [1613 to 1741] |

Change against 'sequence' on the same documents, same format

| variant | mean | p50 | p95 | p99 |
|---|---|---|---|---|
| parallel | -15% [-16 to -14] | -20% [-22 to -19] | -7% [-8 to -6] | -5% [-6 to -3] |
| cache | -45% [-48 to -43] | -49% [-51 to -47] | -39% [-47 to -36] | -39% [-51 to -33] |
| batching | -18% [-23 to -16] | -7% [-11 to -5] | -30% [-37 to -27] | -38% [-51 to -29] |
| size cap | -30% [-33 to -29] | -30% [-33 to -29] | -35% [-40 to -31] | -36% [-45 to -29] |
| parallel+cache | -57% [-59 to -56] | -65% [-66 to -63] | -47% [-53 to -45] | -45% [-56 to -41] |
| parallel+cache+batching | -65% [-67 to -63] | -67% [-68 to -65] | -62% [-67 to -61] | -64% [-73 to -59] |
| all four | -71% [-73 to -70] | -69% [-71 to -68] | -72% [-76 to -71] | -75% [-82 to -72] |

Oversized scans: 10% of documents, 22% of the slowest 1% in 'sequence'
