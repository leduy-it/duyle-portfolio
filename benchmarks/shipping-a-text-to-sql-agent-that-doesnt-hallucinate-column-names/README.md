# Which check stops which Text-to-SQL fault?

**Question.** A Text-to-SQL agent writes a query. Which mistakes do a parser, a schema check, `EXPLAIN`, a test run and a few simple rules stop, and which pass all of them?

No language model and no real market data are used. Every ticker, company and number is made from a random seed.

## Method

1. `cases.py` builds a small stock database in SQLite: 7 tables, 36 companies, one year of daily prices, two years of quarterly reports.
2. It holds 12 questions, each with a correct query.
3. `run.py` breaks each correct query in every way its rules allow: 396 faults. The names and values it swaps in come from the lists in `cases.py`. The 24 "valid query, different question" faults are written by hand, two per question.
4. Each check runs on each fault, on 20 databases made from seeds 1 to 20.
5. A fault that gives the right answer on one database is not counted there. A fault counts as caught only if it was stopped on every database where its answer was wrong.

| Check | What it does |
| --- | --- |
| parser | sqlglot reads the text as one SQLite `SELECT` |
| schema | sqlglot resolves every table and column against the schema |
| explain | `EXPLAIN <query>` returns no error; its output is not used |
| execute | the query finishes within a step budget |
| result | rules written from the question alone: not empty, expected columns, row limit, unique key, plausible values |
| join_rule | tables are linked, and only through declared keys |
| value_lookup | a text filter on a lookup column uses a value that exists |

The result check never sees the correct answer.

## Run it

```bash
uv run run.py
```

Python 3.12.13, SQLite 3.53.1, sqlglot 30.41.0, Apple M4. It takes about a minute, prints the table below and writes `results.json` with every query and the reason it was stopped. The run has no timing or sampling in it, so two runs give the same file.

## Results

Number of faults each check stops on its own.

| fault | wrong answers | parser | schema | explain | execute | result | join_rule | value_lookup | any check | missed |
|---|---|---|---|---|---|---|---|---|---|---|
| broken syntax | 24 | 24 | 24 | 24 | 24 | 0 | 0 | 0 | 24 | 0 |
| invented column | 43 | 0 | 43 | 43 | 43 | 0 | 9 | 0 | 43 | 0 |
| invented column in "double quotes" | 42 | 0 | 42 | 0 | 0 | 32 | 9 | 0 | 42 | 0 |
| invented table | 20 | 0 | 20 | 20 | 20 | 0 | 17 | 0 | 20 | 0 |
| real table, wrong one | 114 | 0 | 110 | 110 | 110 | 4 | 30 | 0 | 114 | 0 |
| look-alike table with the same columns | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| real column, wrong one | 64 | 0 | 0 | 0 | 0 | 32 | 0 | 7 | 32 | 32 |
| join condition missing | 10 | 0 | 0 | 0 | 0 | 4 | 9 | 0 | 10 | 0 |
| join on the wrong column | 27 | 0 | 0 | 0 | 0 | 24 | 27 | 0 | 27 | 0 |
| filter value that no row has | 5 | 0 | 0 | 0 | 0 | 5 | 0 | 5 | 5 | 0 |
| real filter value, wrong one | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 13 |
| valid query, different question | 24 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 24 |

- 388 of 396 faults broke the query or gave a wrong answer on at least one database. The other 8 always matched the correct answer.
- The first four checks together stopped 239. The other three stopped 78 more. 71 passed everything.
- `EXPLAIN` stopped exactly the faults that running the query stopped.
- An invented column in double quotes passes `EXPLAIN` here. SQLite reads an unknown double-quoted name as text: https://sqlite.org/quirks.html#dblquote
- Correct queries raised 0 false alarms in 240 runs.
- Spread over the 20 databases: 30 to 32 wrong-column faults and 0 to 2 look-alike-table faults passed every check; the other rows did not move, except that one of the 24 "different question" faults gave the right answer on some databases.

## Limits

- The faults were chosen by hand. The counts show what a check can see. They are not the rate at which any model makes these mistakes.
- The same hand wrote the rules and the correct queries, so zero false alarms says little about other schemas.
- The schema is small and clean, with every key declared. A real one is not.
- SQLite is lenient. Other databases reject some of these queries, for example a name in double quotes that does not exist.
- The result check needs someone, or something, to state the expected shape for each question.
