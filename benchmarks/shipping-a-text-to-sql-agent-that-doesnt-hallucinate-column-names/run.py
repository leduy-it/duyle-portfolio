# /// script
# requires-python = ">=3.12"
# dependencies = ["sqlglot==30.41.0"]
# ///
"""Which check stops which Text-to-SQL fault? See README.md."""
import json
import platform
import sqlite3
from collections import defaultdict
from multiprocessing import Pool
from pathlib import Path

import sqlglot
from sqlglot import exp
from sqlglot.optimizer.qualify import qualify

import cases

SEEDS = range(1, 21)
OP_BUDGET = 20_000_000  # SQLite virtual machine steps before a query is stopped
CHECKS = ["parser", "schema", "explain", "execute", "result"]
EXTRAS = ["join_rule", "value_lookup"]
FAULTS = {
    "syntax": "broken syntax",
    "column_invented": "invented column",
    "column_invented_quoted": 'invented column in "double quotes"',
    "table_invented": "invented table",
    "table_wrong": "real table, wrong one",
    "table_lookalike": "look-alike table with the same columns",
    "column_wrong": "real column, wrong one",
    "join_dropped": "join condition missing",
    "join_wrong": "join on the wrong column",
    "value_invented": "filter value that no row has",
    "value_wrong": "real filter value, wrong one",
    "meaning": "valid query, different question",
}


# ---------- fault injection ----------

def parse(sql):
    return sqlglot.parse_one(sql, dialect="sqlite")


def aliases(tree):
    return {t.alias_or_name: t.name for t in tree.find_all(exp.Table)}


def is_join(node, names):
    """An equality between columns of two different table instances."""
    return (isinstance(node, exp.EQ) and isinstance(node.left, exp.Column)
            and isinstance(node.right, exp.Column) and node.left.table != node.right.table
            and node.left.table in names and node.right.table in names)


def rewrite(sql, change):
    """Parse a fresh copy, let `change` edit it, return SQL text."""
    tree = parse(sql)
    change(tree)
    return tree.sql(dialect="sqlite")


def same_type(table, column):
    kind = cases.SCHEMA[table][column]
    return [c for c, k in cases.SCHEMA[table].items() if k == kind and c != column]


def inject(question):
    """Yield (fault class, short label, SQL) for one question."""
    sql = question["sql"]
    tree = parse(sql)
    names = aliases(tree)
    flat = tree.sql(dialect="sqlite")

    yield "syntax", "FROM missing", flat.replace(" FROM ", " ", 1)
    yield "syntax", "closing bracket missing", (
        flat[:flat.index(")")] + flat[flat.index(")") + 1:] if ")" in flat else flat + " AND")

    columns = list(tree.find_all(exp.Column))
    for name in sorted({c.name for c in columns}):
        for quoted, fault in ((False, "column_invented"), (True, "column_invented_quoted")):
            def rename(t, name=name, quoted=quoted):
                for c in t.find_all(exp.Column):
                    if c.name == name:
                        c.set("this", exp.to_identifier(cases.INVENTED_COLUMNS[name], quoted=quoted))
                        if quoted:  # "closing_price", the form SQLite may read as a string
                            c.set("table", None)
            yield fault, f"{name} -> {cases.INVENTED_COLUMNS[name]}", rewrite(sql, rename)

    joins = [i for i, n in enumerate(tree.find_all(exp.EQ)) if is_join(n, names)]
    in_join = {id(c) for n in tree.find_all(exp.EQ) if is_join(n, names) for c in (n.left, n.right)}
    used = sorted({(c.table, c.name) for c in columns if id(c) not in in_join})
    for alias, name in used:
        for other in same_type(names[alias], name):
            def swap(t, alias=alias, name=name, other=other):
                skip = {id(c) for n in t.find_all(exp.EQ) if is_join(n, names) for c in (n.left, n.right)}
                for c in list(t.find_all(exp.Column)):
                    if (c.table, c.name) == (alias, name) and id(c) not in skip:
                        c.set("this", exp.to_identifier(other))
            yield "column_wrong", f"{names[alias]}.{name} -> {other}", rewrite(sql, swap)

    for i, table in enumerate(tree.find_all(exp.Table)):
        def put(t, new, i=i):
            list(t.find_all(exp.Table))[i].set("this", exp.to_identifier(new))
        yield ("table_invented", f"{table.name} -> {cases.INVENTED_TABLES[table.name]}",
               rewrite(sql, lambda t: put(t, cases.INVENTED_TABLES[table.name])))
        for other in cases.SCHEMA:
            if other != table.name:
                fault = ("table_lookalike" if cases.LOOKALIKE_TABLES.get(table.name) == other
                         else "table_wrong")
                yield fault, f"{table.name} -> {other}", rewrite(sql, lambda t: put(t, other))

    for i in joins:
        def drop(t, i=i):
            list(t.find_all(exp.EQ))[i].replace(exp.true())
        node = list(tree.find_all(exp.EQ))[i]
        yield "join_dropped", f"without {node.sql()}", rewrite(sql, drop)
        for side in ("this", "expression"):
            column = node.args[side]
            for other in same_type(names[column.table], column.name):
                def rekey(t, i=i, side=side, other=other):
                    list(t.find_all(exp.EQ))[i].args[side].set("this", exp.to_identifier(other))
                yield "join_wrong", f"{node.sql()}: {column.name} -> {other}", rewrite(sql, rekey)

    for i, literal in enumerate(tree.find_all(exp.Literal)):
        eq = literal.parent
        if not (literal.is_string and isinstance(eq, exp.EQ) and isinstance(eq.left, exp.Column)):
            continue
        where = (names[eq.left.table], eq.left.name)
        if where not in cases.CATEGORICAL:
            continue
        def value(t, new, i=i):
            list(t.find_all(exp.Literal))[i].replace(exp.Literal.string(new))
        invented = cases.INVENTED_VALUES[literal.name]
        yield "value_invented", f"{literal.name} -> {invented}", rewrite(sql, lambda t: value(t, invented))
        db = cases.build(1)
        real = [r[0] for r in db.execute(f"SELECT DISTINCT {where[1]} FROM {where[0]} ORDER BY 1")]
        for other in [v for v in real if v != literal.name][:3]:
            yield "value_wrong", f"{literal.name} -> {other}", rewrite(sql, lambda t: value(t, other))

    for label, faulty in question["faults"].items():
        yield "meaning", label, faulty


# ---------- checks: each returns None (passed) or the reason it stopped the query ----------

def check_parser(sql):
    try:
        trees = sqlglot.parse(sql, dialect="sqlite")
    except sqlglot.errors.ParseError as e:
        return str(e).split("\n")[0]
    if len(trees) != 1 or not isinstance(trees[0], exp.Select):
        return "not one SELECT"


def check_schema(sql):
    """Every table and every column must exist, and every column must resolve to one table."""
    try:
        tree = parse(sql)
    except sqlglot.errors.ParseError:
        return "cannot read the query"
    for table in tree.find_all(exp.Table):
        if table.name not in cases.SCHEMA:
            return f"no table {table.name}"
    try:
        qualify(tree, schema=cases.SCHEMA, dialect="sqlite", validate_qualify_columns=True)
    except sqlglot.errors.SqlglotError as e:
        return str(e).split("\n")[0]


def check_join_rule(sql):
    """Tables must be linked, and only through declared keys."""
    try:
        tree = parse(sql)
    except sqlglot.errors.ParseError:
        return None
    names = aliases(tree)
    linked = {a: a for a in names}

    def root(a):
        while linked[a] != a:
            a = linked[a]
        return a

    def parent(column):
        key = (names[column.table], column.name)
        return cases.FOREIGN_KEYS.get(key, key)

    for eq in tree.find_all(exp.EQ):
        if is_join(eq, names):
            left, right = parent(eq.left), parent(eq.right)
            if left != right:
                return f"{eq.sql()} is not a declared key"
            if left in cases.FOREIGN_KEYS.values():
                linked[root(eq.left.table)] = root(eq.right.table)
    if len({root(a) for a in names}) > 1:
        return "tables are not linked by a key"


def check_value_lookup(sql, db):
    """A text filter on a lookup column must use a value that exists."""
    try:
        tree = parse(sql)
    except sqlglot.errors.ParseError:
        return None
    names = aliases(tree)
    for eq in tree.find_all(exp.EQ):
        column, literal = eq.left, eq.right
        if isinstance(column, exp.Column) and isinstance(literal, exp.Literal) and literal.is_string:
            where = (names.get(column.table), column.name)
            if where in cases.CATEGORICAL and not db.execute(
                    f"SELECT 1 FROM {where[0]} WHERE {where[1]} = ? LIMIT 1", (literal.name,)).fetchone():
                return f"no {column.name} is '{literal.name}'"


def run(db, sql):
    """Return (rows, None) or (None, reason)."""
    steps = 0

    def tick():
        nonlocal steps
        steps += 10_000
        return steps > OP_BUDGET

    db.set_progress_handler(tick, 10_000)
    try:
        return db.execute(sql).fetchall(), None
    except sqlite3.Error as e:
        return None, str(e)
    finally:
        db.set_progress_handler(None, 0)


def check_result(rows, shape, tickers):
    """Rules written from the question, with no knowledge of the right answer."""
    if not rows:
        return "no rows"
    if len(rows[0]) != len(shape["kinds"]):
        return "wrong number of columns"
    limit = 1 if shape.get("rows") == "one" else shape.get("rows", len(tickers))
    if len(rows) > limit:
        return f"{len(rows)} rows, at most {limit} expected"
    if "key" in shape:
        keys = [tuple(r[i] for i in shape["key"]) for r in rows]
        if len(set(keys)) < len(keys):
            return "the same key twice"
    number = lambda v: isinstance(v, (int, float))
    rules = {
        "ticker": lambda v: v in tickers,
        "text": lambda v: isinstance(v, str) and v != "",
        "price": lambda v: number(v) and v > 0,
        "count": lambda v: isinstance(v, int) and v > 0,
        "amount": number,
        "ratio": lambda v: number(v) and -5 < v < 5,
    }
    for i, kind in enumerate(shape["kinds"]):
        bad = [r[i] for r in rows if not rules[kind](r[i])]
        if bad:
            return f"column {i + 1} is not a {kind}: {bad[0]!r}"


def normal(rows):
    return sorted(repr([float(f"{v:.6g}") if isinstance(v, (int, float)) else v for v in r]) for r in rows)


def inspect(db, sql, shape, tickers, static):
    out = dict(static[sql])
    out["explain"] = run(db, "EXPLAIN " + sql)[1]
    rows, out["execute"] = run(db, sql)
    out["result"] = check_result(rows, shape, tickers) if rows is not None else None
    out["value_lookup"] = check_value_lookup(sql, db)
    return out, rows


# ---------- the run ----------

def all_faults():
    faults, seen = [], set()
    for q in cases.QUESTIONS:
        for fault, label, sql in inject(q):
            if (q["id"], fault, sql) not in seen:
                seen.add((q["id"], fault, sql))
                faults.append((q, fault, label, sql))
    return faults


def run_seed(job):
    """One database: every correct query, then every fault. Returns plain data."""
    seed, faults, static = job
    db = cases.build(seed)
    tickers = {r[0] for r in db.execute("SELECT ticker FROM companies")}
    gold, alarms, found = {}, [], {}
    for q in cases.QUESTIONS:
        out, rows = inspect(db, q["sql"], q["shape"], tickers, static)
        gold[q["id"]] = rows
        alarms += [(seed, q["id"], c, why) for c, why in out.items() if why]
    for q, fault, label, sql in faults:
        out, rows = inspect(db, sql, q["shape"], tickers, static)
        same = rows is not None and normal(rows) == normal(gold[q["id"]])
        found[f"{q['id']} | {fault} | {label}"] = {
            "sql": " ".join(sql.split()), "same_answer": same,
            "stopped_by": {c: w for c, w in out.items() if w},
            "rows": rows[:6] if rows is not None else None}
    return gold, alarms, found


def main():
    faults = all_faults()
    # These three only read the SQL text, so once is enough for every database.
    static = {sql: {"parser": check_parser(sql), "schema": check_schema(sql), "join_rule": check_join_rule(sql)}
              for sql in [q["sql"] for q in cases.QUESTIONS] + [f[3] for f in faults]}
    with Pool(4) as pool:
        runs = pool.map(run_seed, [(seed, faults, static) for seed in SEEDS])
    alarms = [a for r in runs for a in r[1]]

    # A fault that happens to give the right answer on one database is not counted there.
    # Over all databases it counts as caught only if it was stopped every time it was wrong.
    spread, tally, never = {}, {}, []
    for fault in FAULTS:
        names = [n for n in runs[0][2] if n.split(" | ")[1] == fault]
        wrong = {n: [r[2][n]["stopped_by"] for r in runs if not r[2][n]["same_answer"]] for n in names}
        wrong = {n: stops for n, stops in wrong.items() if stops}
        t = tally[fault] = {"injected": len(names), "faults": len(wrong)}
        for check in CHECKS + EXTRAS:
            t[check] = sum(all(check in s for s in stops) for stops in wrong.values())
        t["database_checks"] = sum(
            all(set(s) & {"parser", "schema", "explain", "execute"} for s in stops) for stops in wrong.values())
        t["any_check"] = sum(all(stops_) for stops_ in wrong.values())
        never += [n for n, stops in wrong.items() if not any(stops)]
        per_run = [[r[2][n]["stopped_by"] for n in names if not r[2][n]["same_answer"]] for r in runs]
        spread[fault] = {"faults": [min(map(len, per_run)), max(map(len, per_run))],
                         "passed_every_check": [f(sum(not s for s in p) for p in per_run) for f in (min, max)]}
    report = {
        "machine": f"{platform.machine()} {platform.system()} {platform.release()}",
        "python": platform.python_version(), "sqlite": sqlite3.sqlite_version, "sqlglot": sqlglot.__version__,
        "seeds": len(SEEDS), "questions": len(cases.QUESTIONS), "injected": len(runs[0][2]),
        "false_alarms_on_correct_queries": alarms,
        "tally": tally, "min_max_over_seeds": spread, "never_caught": never,
        "same_answer_as_correct_query": {
            n: k for n in runs[0][2] if (k := sum(r[2][n]["same_answer"] for r in runs))},
        "correct_answers_seed_1": {q: rows[:6] for q, rows in runs[0][0].items()},
        "seed_1": runs[0][2],
    }
    Path(__file__).with_name("results.json").write_text(json.dumps(report, indent=1) + "\n")

    print(f"{report['injected']} faults, {len(cases.QUESTIONS)} questions, {len(SEEDS)} databases, "
          f"{len(alarms)} false alarms on {len(SEEDS) * len(cases.QUESTIONS)} correct runs\n")
    print("| fault | wrong answers | " + " | ".join(CHECKS + EXTRAS) + " | any check | missed |")
    print("|---" * (len(CHECKS + EXTRAS) + 4) + "|")
    for fault, title in FAULTS.items():
        t = tally[fault]
        print(f"| {title} | {t['faults']} | " + " | ".join(str(t[c]) for c in CHECKS + EXTRAS) +
              f" | {t['any_check']} | {t['faults'] - t['any_check']} |")


if __name__ == "__main__":
    main()
