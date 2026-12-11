
import sqlite3
import shutil
from pathlib import Path
from datetime import datetime


BASE_DIR = Path(__file__).resolve().parent

DB_PATH = BASE_DIR / "nile_connect.db"

BACKUP_PATH = BASE_DIR / (
    f"nile_connect_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.db"
)


def migrate():

    if not DB_PATH.exists():
        raise FileNotFoundError(f"Database not found: {DB_PATH}")

    # 1. Create database backup
    shutil.copy2(DB_PATH, BACKUP_PATH)
    print(f"Backup created: {BACKUP_PATH}")

    # 2. Connect to SQLite
    connection = sqlite3.connect(DB_PATH)

    try:
        cursor = connection.cursor()

        # 3. Check existing columns
        cursor.execute("PRAGMA table_info(customers)")
        columns = [row[1] for row in cursor.fetchall()]

        if "source_customer_id" not in columns:
            cursor.execute("""
                ALTER TABLE customers
                ADD COLUMN source_customer_id VARCHAR(30)
            """)
            print("source_customer_id column added.")

        else:
            print("source_customer_id already exists.")

        # 4. Create unique index
        cursor.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS
            ix_customers_source_customer_id
            ON customers(source_customer_id)
        """)

        connection.commit()

        print("Migration completed successfully!")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    migrate()
