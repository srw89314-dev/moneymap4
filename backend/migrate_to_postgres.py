"""
One-time migration: copy MoneyMap's real data from the local SQLite file
into the production Postgres database on Neon.

Safe by design:
- Only ever READS from the local SQLite file (backend/data/moneymap.db).
  Never writes to it, never deletes it.
- For each table, if the Postgres side already has rows in it, that table
  is skipped (so running this script twice by accident can't duplicate
  your data).
- Row counts are printed, never the actual values (account balances,
  amounts, etc. stay out of your terminal scrollback).
- Your Neon connection string is typed directly into this prompt, not
  stored in this file or anywhere else.

Run this from the backend/ folder, with your venv active:
    python migrate_to_postgres.py
"""
import sqlite3
import sys
from pathlib import Path
from getpass import getpass

try:
    import psycopg2
except ImportError:
    print("psycopg2 isn't installed in this environment.")
    print("Run: pip install -r requirements.txt")
    sys.exit(1)

# Every MoneyMap table, in no particular order (there are no foreign-key
# constraints between them at the database level, so order doesn't matter).
TABLES = [
    "emergency_fund_settings",
    "emergency_fund_transactions",
    "budget_settings",
    "budget_recurring_series",
    "budget_line_items",
    "savings_goals",
    "savings_goal_transactions",
    "income_sources",
    "retirement_settings",
    "investments",
    "calendar_events",
    "expenses",
    "assets",
    "net_worth_snapshots",
    "debts",
]

SQLITE_PATH = Path(__file__).parent / "data" / "moneymap.db"


def main():
    if not SQLITE_PATH.exists():
        print(f"Couldn't find your local database at {SQLITE_PATH}")
        print("Make sure you're running this from the backend/ folder.")
        sys.exit(1)

    print("This will copy your real MoneyMap data from your local file")
    print("into your live Neon Postgres database.\n")
    database_url = getpass(
        "Paste your Neon DATABASE_URL connection string and press Enter "
        "(it won't be shown as you type): "
    ).strip()

    if not database_url:
        print("No connection string entered — stopping.")
        sys.exit(1)

    sqlite_conn = sqlite3.connect(str(SQLITE_PATH))
    sqlite_conn.row_factory = sqlite3.Row

    try:
        pg_conn = psycopg2.connect(database_url)
    except Exception as e:
        print(f"Couldn't connect to Postgres: {e}")
        sys.exit(1)

    pg_conn.autocommit = False

    print(f"\nConnected to both databases. Migrating {len(TABLES)} tables...\n")

    total_copied = 0
    for table in TABLES:
        try:
            sqlite_cur = sqlite_conn.execute(f"SELECT * FROM {table}")
            rows = sqlite_cur.fetchall()
        except sqlite3.OperationalError:
            print(f"  {table}: doesn't exist locally, skipping")
            continue

        pg_cur = pg_conn.cursor()
        pg_cur.execute(f"SELECT COUNT(*) FROM {table}")
        existing = pg_cur.fetchone()[0]

        if existing > 0:
            print(f"  {table}: Postgres already has {existing} row(s), skipping")
            pg_cur.close()
            continue

        if not rows:
            print(f"  {table}: no local data, nothing to copy")
            pg_cur.close()
            continue

        columns = rows[0].keys()

        # SQLite stores true/false as plain 1/0. Postgres boolean columns
        # need an actual bool, not a bare integer — find which columns (if
        # any) are boolean on the Postgres side so we can cast just those.
        pg_cur.execute(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_name = %s AND data_type = 'boolean'",
            (table,),
        )
        boolean_columns = {r[0] for r in pg_cur.fetchall()}

        col_list = ", ".join(columns)
        placeholders = ", ".join(["%s"] * len(columns))
        insert_sql = f"INSERT INTO {table} ({col_list}) VALUES ({placeholders})"

        def _value(row, col):
            v = row[col]
            if col in boolean_columns and v is not None:
                return bool(v)
            return v

        try:
            for row in rows:
                pg_cur.execute(insert_sql, tuple(_value(row, c) for c in columns))

            # Fix the auto-increment sequence so the next row the app
            # creates doesn't collide with a migrated id.
            pg_cur.execute(
                "SELECT setval(pg_get_serial_sequence(%s, 'id'), "
                "COALESCE((SELECT MAX(id) FROM " + table + "), 1))",
                (table,),
            )
            pg_conn.commit()
            print(f"  {table}: copied {len(rows)} row(s)")
            total_copied += len(rows)
        except Exception as e:
            pg_conn.rollback()
            print(f"  {table}: FAILED — {e}")
            print("  Stopped here so nothing gets copied out of order.")
            print("  Nothing before this table was affected — safe to fix and re-run.")
            sys.exit(1)
        finally:
            pg_cur.close()

    sqlite_conn.close()
    pg_conn.close()
    print(f"\nDone. {total_copied} total row(s) copied to Neon.")
    print("Your local file was not changed.")


if __name__ == "__main__":
    main()
