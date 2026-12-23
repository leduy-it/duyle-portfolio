"""Synthetic schema, synthetic data, twelve questions and the handwritten faults.

Nothing here comes from a real market or a real company. Tickers, names, prices
and reports are random numbers made from a seed.
"""
import random
import sqlite3
from datetime import date, timedelta

# column -> type. "TEXT", "DATE" (ISO text), "REAL" or "INTEGER".
SCHEMA = {
    "exchanges": {"exchange_code": "TEXT", "exchange_name": "TEXT"},
    "companies": {
        "ticker": "TEXT", "company_name": "TEXT", "sector": "TEXT",
        "exchange_code": "TEXT", "listed_shares": "INTEGER",
    },
    "daily_prices": {
        "ticker": "TEXT", "trade_date": "DATE", "open_price": "REAL", "high_price": "REAL",
        "low_price": "REAL", "close_price": "REAL", "last_price": "REAL", "volume": "INTEGER",
    },
    # Same columns as daily_prices, corrected backwards for dividends.
    "daily_prices_adjusted": {
        "ticker": "TEXT", "trade_date": "DATE", "open_price": "REAL", "high_price": "REAL",
        "low_price": "REAL", "close_price": "REAL", "last_price": "REAL", "volume": "INTEGER",
    },
    "quarterly_reports": {
        "ticker": "TEXT", "fiscal_year": "INTEGER", "fiscal_quarter": "INTEGER",
        "period_end": "DATE", "published_date": "DATE",
        "revenue": "REAL", "gross_profit": "REAL", "net_profit": "REAL",
    },
    "dividends": {
        "ticker": "TEXT", "ex_date": "DATE", "payment_date": "DATE", "cash_per_share": "REAL",
    },
    "index_members": {
        "index_code": "TEXT", "ticker": "TEXT", "added_date": "DATE", "removed_date": "DATE",
    },
}

# child column -> parent column
FOREIGN_KEYS = {
    ("companies", "exchange_code"): ("exchanges", "exchange_code"),
    ("daily_prices", "ticker"): ("companies", "ticker"),
    ("daily_prices_adjusted", "ticker"): ("companies", "ticker"),
    ("quarterly_reports", "ticker"): ("companies", "ticker"),
    ("dividends", "ticker"): ("companies", "ticker"),
    ("index_members", "ticker"): ("companies", "ticker"),
}

LOOKALIKE_TABLES = {"daily_prices": "daily_prices_adjusted"}

# Columns whose distinct values are few enough to keep in a lookup.
CATEGORICAL = {
    ("companies", "sector"), ("companies", "exchange_code"), ("companies", "ticker"),
    ("exchanges", "exchange_code"), ("index_members", "index_code"),
    ("daily_prices", "ticker"), ("daily_prices_adjusted", "ticker"),
    ("quarterly_reports", "ticker"), ("dividends", "ticker"), ("index_members", "ticker"),
}

SECTORS = ["Banking", "Energy", "Industrials", "Real Estate", "Retail", "Technology"]
EXCHANGES = [("EXA", "Exchange A"), ("EXB", "Exchange B"), ("EXC", "Exchange C")]
INDEXES = ["IDX10", "IDX30"]

# A plausible name that is not in the schema.
INVENTED_COLUMNS = {
    "exchange_code": "exchange_id", "exchange_name": "exchange_title", "ticker": "symbol",
    "company_name": "full_name", "sector": "industry", "listed_shares": "shares_outstanding",
    "trade_date": "trading_date", "high_price": "day_high", "close_price": "closing_price",
    "volume": "trade_volume", "fiscal_year": "report_year", "fiscal_quarter": "quarter",
    "revenue": "total_revenue", "net_profit": "net_income", "ex_date": "ex_dividend_date",
    "payment_date": "paid_date", "cash_per_share": "dividend_amount",
    "index_code": "index_name", "removed_date": "end_date",
}
INVENTED_TABLES = {
    "exchanges": "stock_exchanges", "companies": "stocks", "daily_prices": "price_history",
    "quarterly_reports": "financials", "dividends": "dividend_payments",
    "index_members": "index_constituents",
}
# A plausible spelling that no row uses.
INVENTED_VALUES = {
    "Banking": "Banks", "Technology": "Tech", "Real Estate": "Property",
    "IDX30": "IDX-30", "T07": "T07.X", "EXA": "Exchange-A",
}


def build(seed: int) -> sqlite3.Connection:
    rnd = random.Random(seed)
    db = sqlite3.connect(":memory:")
    for table, columns in SCHEMA.items():
        body = ", ".join(f"{c} {'TEXT' if t == 'DATE' else t}" for c, t in columns.items())
        db.execute(f"CREATE TABLE {table} ({body})")
    db.executemany("INSERT INTO exchanges VALUES (?,?)", EXCHANGES)

    days = [d for i in range(365) if (d := date(2025, 1, 1) + timedelta(i)).weekday() < 5]
    tickers = [f"T{i:02d}" for i in range(1, 37)]
    for i, ticker in enumerate(tickers):
        db.execute("INSERT INTO companies VALUES (?,?,?,?,?)", (
            ticker, f"Company {i + 1:02d}", SECTORS[i % 6], rnd.choice(EXCHANGES)[0],
            rnd.randrange(50, 900) * 1_000_000))
        # Dividends. About one company in four pays none in the year.
        paid = []
        for _ in range(0 if rnd.random() < 0.25 else rnd.choice([1, 2])):
            ex = date(2025, 1, 10) + timedelta(rnd.randrange(340))
            paid.append((ex, round(rnd.uniform(0.2, 2.5), 2)))
        # The year before also has payments, some of them paid out early in 2025.
        old = date(2024, 9, 1) + timedelta(rnd.randrange(115))
        for ex, cash in paid + [(old, round(rnd.uniform(0.2, 2.5), 2))]:
            db.execute("INSERT INTO dividends VALUES (?,?,?,?)", (
                ticker, ex.isoformat(), (ex + timedelta(rnd.randrange(15, 45))).isoformat(), cash))
        # Prices. The last tick differs a little from the official close.
        price = rnd.uniform(15, 120)
        for d in days:
            open_ = price
            price = max(2.0, price * (1 + rnd.gauss(0.0003, 0.017)))
            last = price * (1 + rnd.gauss(0, 0.006))
            high, low = max(open_, price, last) * 1.004, min(open_, price, last) * 0.996
            volume = int(rnd.lognormvariate(13, 0.8))
            row = [open_, high, low, price, last]
            db.execute("INSERT INTO daily_prices VALUES (?,?,?,?,?,?,?,?)",
                       (ticker, d.isoformat(), *[round(x, 2) for x in row], volume))
            later = sum(cash for ex, cash in paid if ex > d)
            db.execute("INSERT INTO daily_prices_adjusted VALUES (?,?,?,?,?,?,?,?)",
                       (ticker, d.isoformat(), *[round(x - later, 2) for x in row], volume))
        # Two years of quarterly reports, published three to seven weeks later.
        revenue = rnd.uniform(200, 4000)
        for year in (2024, 2025):
            for quarter in (1, 2, 3, 4):
                end = date(year + quarter // 4, quarter * 3 % 12 + 1, 1) - timedelta(1)
                revenue *= 1 + rnd.gauss(0.02, 0.08)
                gross = revenue * rnd.uniform(0.2, 0.5)
                db.execute("INSERT INTO quarterly_reports VALUES (?,?,?,?,?,?,?,?)", (
                    ticker, year, quarter, end.isoformat(),
                    (end + timedelta(rnd.randrange(20, 50))).isoformat(),
                    round(revenue, 1), round(gross, 1), round(gross * rnd.uniform(-0.1, 0.6), 1)))
    # Index membership. Some members left, a few left and came back.
    for index, size in (("IDX10", 10), ("IDX30", 30)):
        chosen = rnd.sample(tickers, size)
        for n, ticker in enumerate(chosen):
            if n % 5 == 0:
                db.execute("INSERT INTO index_members VALUES (?,?,?,?)",
                           (index, ticker, "2022-01-04", "2024-06-28"))
                if n % 10 == 0:
                    db.execute("INSERT INTO index_members VALUES (?,?,?,NULL)",
                               (index, ticker, "2025-01-02"))
            else:
                db.execute("INSERT INTO index_members VALUES (?,?,?,NULL)",
                           (index, ticker, "2023-01-03"))
    db.commit()
    return db


# "shape" is written from the question alone, before any query is run:
#   kinds  what each output column must look like
#   key    output columns that must be unique together ("one row per ...")
#   rows   "one" for a single answer, or the largest number the question allows
# "faults" are valid queries that answer a different question.
QUESTIONS = [
    {
        "id": "q01",
        "ask": "What was the average closing price of each banking company last quarter (Q4 2025)?",
        "sql": """SELECT c.ticker, AVG(p.close_price) FROM daily_prices AS p
                  JOIN companies AS c ON c.ticker = p.ticker
                  WHERE c.sector = 'Banking' AND p.trade_date BETWEEN '2025-10-01' AND '2025-12-31'
                  GROUP BY c.ticker""",
        "shape": {"kinds": ["ticker", "price"], "key": [0]},
        "faults": {
            "last quarter read as the last 90 trading days": """SELECT c.ticker, AVG(p.close_price)
                  FROM daily_prices AS p JOIN companies AS c ON c.ticker = p.ticker
                  WHERE c.sector = 'Banking' AND p.trade_date BETWEEN '2025-08-28' AND '2025-12-31'
                  GROUP BY c.ticker""",
            "middle of high and low instead of the average close": """SELECT c.ticker, (MAX(p.close_price) + MIN(p.close_price)) / 2
                  FROM daily_prices AS p JOIN companies AS c ON c.ticker = p.ticker
                  WHERE c.sector = 'Banking' AND p.trade_date BETWEEN '2025-10-01' AND '2025-12-31'
                  GROUP BY c.ticker""",
        },
    },
    {
        "id": "q02",
        "ask": "What was the closing price of T07 on 15 December 2025?",
        "sql": """SELECT p.close_price FROM daily_prices AS p
                  WHERE p.ticker = 'T07' AND p.trade_date = '2025-12-15'""",
        "shape": {"kinds": ["price"], "rows": "one"},
        "faults": {
            "close of the trading day before": """SELECT p.close_price FROM daily_prices AS p
                  WHERE p.ticker = 'T07' AND p.trade_date < '2025-12-15'
                  ORDER BY p.trade_date DESC LIMIT 1""",
            "average close of the month": """SELECT AVG(p.close_price) FROM daily_prices AS p
                  WHERE p.ticker = 'T07' AND p.trade_date BETWEEN '2025-12-01' AND '2025-12-31'""",
        },
    },
    {
        "id": "q03",
        "ask": "Which five companies traded the most shares in December 2025?",
        "sql": """SELECT p.ticker, SUM(p.volume) FROM daily_prices AS p
                  WHERE p.trade_date BETWEEN '2025-12-01' AND '2025-12-31'
                  GROUP BY p.ticker ORDER BY SUM(p.volume) DESC LIMIT 5""",
        "shape": {"kinds": ["ticker", "count"], "key": [0], "rows": 5},
        "faults": {
            "the five that traded the least": """SELECT p.ticker, SUM(p.volume) FROM daily_prices AS p
                  WHERE p.trade_date BETWEEN '2025-12-01' AND '2025-12-31'
                  GROUP BY p.ticker ORDER BY SUM(p.volume) ASC LIMIT 5""",
            "the five best single days instead of the month": """SELECT p.ticker, MAX(p.volume) FROM daily_prices AS p
                  WHERE p.trade_date BETWEEN '2025-12-01' AND '2025-12-31'
                  GROUP BY p.ticker ORDER BY MAX(p.volume) DESC LIMIT 5""",
        },
    },
    {
        "id": "q04",
        "ask": "What was the total net profit of each sector in fiscal year 2025?",
        "sql": """SELECT c.sector, SUM(r.net_profit) FROM quarterly_reports AS r
                  JOIN companies AS c ON c.ticker = r.ticker
                  WHERE r.fiscal_year = 2025 GROUP BY c.sector""",
        "shape": {"kinds": ["text", "amount"], "key": [0]},
        "faults": {
            "reports published in 2025, not reports about 2025": """SELECT c.sector, SUM(r.net_profit)
                  FROM quarterly_reports AS r JOIN companies AS c ON c.ticker = r.ticker
                  WHERE r.published_date BETWEEN '2025-01-01' AND '2025-12-31' GROUP BY c.sector""",
            "average quarter instead of the year's total": """SELECT c.sector, AVG(r.net_profit)
                  FROM quarterly_reports AS r JOIN companies AS c ON c.ticker = r.ticker
                  WHERE r.fiscal_year = 2025 GROUP BY c.sector""",
        },
    },
    {
        "id": "q05",
        "ask": "What was the net margin of each technology company in fiscal year 2025?",
        "sql": """SELECT c.ticker, SUM(r.net_profit) / SUM(r.revenue) FROM quarterly_reports AS r
                  JOIN companies AS c ON c.ticker = r.ticker
                  WHERE c.sector = 'Technology' AND r.fiscal_year = 2025 GROUP BY c.ticker""",
        "shape": {"kinds": ["ticker", "ratio"], "key": [0]},
        "faults": {
            "average of four quarterly margins": """SELECT c.ticker, AVG(r.net_profit / r.revenue)
                  FROM quarterly_reports AS r JOIN companies AS c ON c.ticker = r.ticker
                  WHERE c.sector = 'Technology' AND r.fiscal_year = 2025 GROUP BY c.ticker""",
            "fourth quarter only": """SELECT c.ticker, SUM(r.net_profit) / SUM(r.revenue)
                  FROM quarterly_reports AS r JOIN companies AS c ON c.ticker = r.ticker
                  WHERE c.sector = 'Technology' AND r.fiscal_year = 2025 AND r.fiscal_quarter = 4
                  GROUP BY c.ticker""",
        },
    },
    {
        "id": "q06",
        "ask": "How much cash dividend per share did each company pay out in 2025?",
        "sql": """SELECT d.ticker, SUM(d.cash_per_share) FROM dividends AS d
                  WHERE d.payment_date BETWEEN '2025-01-01' AND '2025-12-31' GROUP BY d.ticker""",
        "shape": {"kinds": ["ticker", "price"], "key": [0]},
        "faults": {
            "largest payment instead of the total": """SELECT d.ticker, MAX(d.cash_per_share) FROM dividends AS d
                  WHERE d.payment_date BETWEEN '2025-01-01' AND '2025-12-31' GROUP BY d.ticker""",
            "every payment since the start of 2025, next year's included": """SELECT d.ticker, SUM(d.cash_per_share)
                  FROM dividends AS d WHERE d.payment_date >= '2025-01-01' GROUP BY d.ticker""",
        },
    },
    {
        "id": "q07",
        "ask": "How many companies are listed on each exchange?",
        "sql": """SELECT e.exchange_name, COUNT(c.ticker) FROM exchanges AS e
                  JOIN companies AS c ON c.exchange_code = e.exchange_code GROUP BY e.exchange_name""",
        "shape": {"kinds": ["text", "count"], "key": [0]},
        "faults": {
            "sectors counted instead of companies": """SELECT e.exchange_name, COUNT(DISTINCT c.sector)
                  FROM exchanges AS e JOIN companies AS c ON c.exchange_code = e.exchange_code
                  GROUP BY e.exchange_name""",
            "only companies that paid a dividend, through an extra join": """SELECT e.exchange_name, COUNT(c.ticker)
                  FROM exchanges AS e JOIN companies AS c ON c.exchange_code = e.exchange_code
                  JOIN dividends AS d ON d.ticker = c.ticker GROUP BY e.exchange_name""",
        },
    },
    {
        "id": "q08",
        "ask": "Which companies are in the IDX30 index today?",
        "sql": """SELECT m.ticker, c.company_name FROM index_members AS m
                  JOIN companies AS c ON c.ticker = m.ticker
                  WHERE m.index_code = 'IDX30' AND m.removed_date IS NULL""",
        "shape": {"kinds": ["ticker", "text"], "key": [0], "rows": 30},
        "faults": {
            "everyone who was ever in the index": """SELECT DISTINCT m.ticker, c.company_name FROM index_members AS m
                  JOIN companies AS c ON c.ticker = m.ticker WHERE m.index_code = 'IDX30'""",
            "companies that left the index": """SELECT m.ticker, c.company_name FROM index_members AS m
                  JOIN companies AS c ON c.ticker = m.ticker
                  WHERE m.index_code = 'IDX30' AND m.removed_date IS NOT NULL""",
        },
    },
    {
        "id": "q09",
        "ask": "What was the highest closing price in 2025 of each real estate company?",
        "sql": """SELECT c.ticker, MAX(p.close_price) FROM companies AS c
                  JOIN daily_prices AS p ON p.ticker = c.ticker
                  WHERE c.sector = 'Real Estate' AND p.trade_date BETWEEN '2025-01-01' AND '2025-12-31'
                  GROUP BY c.ticker""",
        "shape": {"kinds": ["ticker", "price"], "key": [0]},
        "faults": {
            "closing price on the last day of the year": """SELECT c.ticker, p.close_price FROM companies AS c
                  JOIN daily_prices AS p ON p.ticker = c.ticker
                  WHERE c.sector = 'Real Estate' AND p.trade_date = '2025-12-31'""",
            "every company outside real estate": """SELECT c.ticker, MAX(p.close_price) FROM companies AS c
                  JOIN daily_prices AS p ON p.ticker = c.ticker
                  WHERE c.sector <> 'Real Estate' AND p.trade_date BETWEEN '2025-01-01' AND '2025-12-31'
                  GROUP BY c.ticker""",
        },
    },
    {
        "id": "q10",
        "ask": "How much did each company's revenue grow in Q4 2025 against Q4 2024?",
        "sql": """SELECT a.ticker, a.revenue / b.revenue - 1 FROM quarterly_reports AS a
                  JOIN quarterly_reports AS b ON b.ticker = a.ticker AND b.fiscal_quarter = a.fiscal_quarter
                  WHERE a.fiscal_year = 2025 AND b.fiscal_year = 2024 AND a.fiscal_quarter = 4""",
        "shape": {"kinds": ["ticker", "ratio"], "key": [0]},
        "faults": {
            "against the quarter before instead of the year before": """SELECT a.ticker, a.revenue / b.revenue - 1
                  FROM quarterly_reports AS a JOIN quarterly_reports AS b
                  ON b.ticker = a.ticker AND b.fiscal_year = a.fiscal_year
                  WHERE a.fiscal_year = 2025 AND a.fiscal_quarter = 4 AND b.fiscal_quarter = 3""",
            "growth divided by the new number": """SELECT a.ticker, 1 - b.revenue / a.revenue
                  FROM quarterly_reports AS a JOIN quarterly_reports AS b
                  ON b.ticker = a.ticker AND b.fiscal_quarter = a.fiscal_quarter
                  WHERE a.fiscal_year = 2025 AND b.fiscal_year = 2024 AND a.fiscal_quarter = 4""",
        },
    },
    {
        "id": "q11",
        "ask": "Which ten companies had the largest market value at the 31 December 2025 close?",
        "sql": """SELECT c.ticker, p.close_price * c.listed_shares FROM companies AS c
                  JOIN daily_prices AS p ON p.ticker = c.ticker WHERE p.trade_date = '2025-12-31'
                  ORDER BY p.close_price * c.listed_shares DESC LIMIT 10""",
        "shape": {"kinds": ["ticker", "amount"], "key": [0], "rows": 10},
        "faults": {
            "sorted by share price instead of market value": """SELECT c.ticker, p.close_price * c.listed_shares
                  FROM companies AS c JOIN daily_prices AS p ON p.ticker = c.ticker
                  WHERE p.trade_date = '2025-12-31' ORDER BY p.close_price DESC LIMIT 10""",
            "price times shares traded that day": """SELECT c.ticker, p.close_price * p.volume
                  FROM companies AS c JOIN daily_prices AS p ON p.ticker = c.ticker
                  WHERE p.trade_date = '2025-12-31' ORDER BY p.close_price * p.volume DESC LIMIT 10""",
        },
    },
    {
        "id": "q12",
        "ask": "Which companies had no ex-dividend date in 2025?",
        "sql": """SELECT c.ticker FROM companies AS c WHERE NOT EXISTS (
                  SELECT 1 FROM dividends AS d WHERE d.ticker = c.ticker
                  AND d.ex_date BETWEEN '2025-01-01' AND '2025-12-31')""",
        "shape": {"kinds": ["ticker"], "key": [0]},
        "faults": {
            "companies with a dividend outside 2025, others included": """SELECT DISTINCT c.ticker FROM companies AS c
                  JOIN dividends AS d ON d.ticker = c.ticker
                  WHERE d.ex_date NOT BETWEEN '2025-01-01' AND '2025-12-31'""",
            "the opposite list": """SELECT c.ticker FROM companies AS c WHERE EXISTS (
                  SELECT 1 FROM dividends AS d WHERE d.ticker = c.ticker
                  AND d.ex_date BETWEEN '2025-01-01' AND '2025-12-31')""",
        },
    },
]
