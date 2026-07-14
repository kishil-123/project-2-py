"""Database connection + schema initialization (MySQL).

Kept dependency-light (raw mysql-connector-python, no ORM) so the codebase
stays easy to read, but organized so every table lives in one obvious place.

`DBConnection` is a very thin wrapper around a real MySQL connection whose
`.execute(query, params)` returns a cursor you can call `.fetchone()`,
`.fetchall()` or read `.lastrowid` from — this keeps every model file's
calling style (`conn.execute(...).fetchone()`) simple and consistent.

`init_db()` is safe to run against a database that was already created by an
earlier version of this app — it adds any new tables/columns it needs
without touching existing data.
"""
import os
import mysql.connector
from mysql.connector import errorcode
from config import Config


class DBConnection:
    """Thin wrapper so callers can do conn.execute(sql, params).fetchone()/.fetchall()."""

    def __init__(self, raw_connection):
        self._raw = raw_connection

    def execute(self, query, params=None):
        cur = self._raw.cursor(dictionary=True, buffered=True)
        cur.execute(query, params or ())
        return cur  # supports .fetchone(), .fetchall(), .lastrowid

    def commit(self):
        self._raw.commit()

    def close(self):
        self._raw.close()


def _connect(database=None):
    return mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=database,
        autocommit=False,
    )


def get_db():
    """Return a DBConnection to the eraise database (used by every request)."""
    raw = _connect(database=Config.MYSQL_DATABASE)
    return DBConnection(raw)


def _column_exists(cursor, table, column):
    cursor.execute(
        """SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
           WHERE TABLE_SCHEMA=%s AND TABLE_NAME=%s AND COLUMN_NAME=%s""",
        (Config.MYSQL_DATABASE, table, column),
    )
    return cursor.fetchone()[0] > 0


def _add_column_if_missing(cursor, table, column, definition):
    if not _column_exists(cursor, table, column):
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")


def _add_foreign_key_if_missing(cursor, table, constraint_name, column, ref_table, ref_column):
    cursor.execute(
        """SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
           WHERE TABLE_SCHEMA=%s AND TABLE_NAME=%s AND CONSTRAINT_NAME=%s""",
        (Config.MYSQL_DATABASE, table, constraint_name),
    )
    if cursor.fetchone()[0] == 0:
        try:
            cursor.execute(
                f"ALTER TABLE {table} ADD CONSTRAINT {constraint_name} "
                f"FOREIGN KEY ({column}) REFERENCES {ref_table}({ref_column})"
            )
        except mysql.connector.Error:
            pass  # non-critical for this project — skip silently if it can't be added


def init_db(app=None):
    """Create the database (if needed), all tables, and migrate any older
    installs to the current schema. Idempotent & safe on every boot."""
    os.makedirs(Config.CAMPAIGN_IMAGE_DIR, exist_ok=True)
    os.makedirs(Config.CERTIFICATE_DIR, exist_ok=True)
    os.makedirs(Config.REPORT_PDF_DIR, exist_ok=True)

    # 1. Make sure the database itself exists (connect without selecting one first).
    try:
        root_conn = _connect(database=None)
        root_cur = root_conn.cursor()
        root_cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{Config.MYSQL_DATABASE}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        root_conn.commit()
        root_cur.close()
        root_conn.close()
    except mysql.connector.Error as err:
        if err.errno == errorcode.ER_ACCESS_DENIED_ERROR:
            raise RuntimeError(
                "Could not connect to MySQL — check ERAISE_MYSQL_USER / "
                "ERAISE_MYSQL_PASSWORD (see backend/config.py)."
            ) from err
        raise

    # 2. Create tables inside that database.
    conn = get_db()
    c = conn._raw.cursor()

    # ── Organizations ────────────────────────────────────────────────────
    c.execute('''CREATE TABLE IF NOT EXISTS orgs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        org_name VARCHAR(255) NOT NULL,
        contact_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(50),
        password_hash VARCHAR(255) NOT NULL,
        national_id VARCHAR(100) NOT NULL,
        company_reg_number VARCHAR(100) NOT NULL,
        registration_certificate VARCHAR(500) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',   -- pending | approved | rejected
        rejection_reason TEXT,
        reviewed_at DATETIME NULL,
        plan VARCHAR(20),                                 -- annual | semi_annual
        plan_amount DECIMAL(10,2),
        subscription_status VARCHAR(20) DEFAULT 'unpaid',  -- unpaid | pending_verification | active | expired
        subscription_verification_code VARCHAR(50),
        subscription_expires_at DATETIME NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Super admins (platform owner) ───────────────────────────────────
    c.execute('''CREATE TABLE IF NOT EXISTS super_admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Individuals (free donor accounts — can also start capped campaigns) ─
    c.execute(f'''CREATE TABLE IF NOT EXISTS individuals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        fundraising_limit DECIMAL(14,2) DEFAULT {Config.DEFAULT_INDIVIDUAL_FUNDRAISING_LIMIT},
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Campaigns (owned by EITHER an approved org OR an individual) ───────
    c.execute('''CREATE TABLE IF NOT EXISTS campaigns (
        id INT AUTO_INCREMENT PRIMARY KEY,
        org_id INT NULL,
        individual_id INT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        long_description TEXT,
        goal DECIMAL(14,2) NOT NULL,
        raised DECIMAL(14,2) DEFAULT 0,
        donors INT DEFAULT 0,
        days_left INT DEFAULT 30,
        category VARCHAR(100),
        location VARCHAR(255),
        organizer VARCHAR(255),
        organizer_email VARCHAR(255),
        image VARCHAR(500),
        urgent TINYINT(1) DEFAULT 0,
        bank_name VARCHAR(255),
        bank_account VARCHAR(100),
        account_holder VARCHAR(255),
        qr_image VARCHAR(500),
        report_pdf VARCHAR(500),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (org_id) REFERENCES orgs(id),
        FOREIGN KEY (individual_id) REFERENCES individuals(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    c.execute('''CREATE TABLE IF NOT EXISTS campaign_updates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id INT,
        update_date VARCHAR(50),
        text TEXT,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Donations (confirmed / verified) ────────────────────────────────
    c.execute('''CREATE TABLE IF NOT EXISTS donations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id INT,
        campaign_title VARCHAR(255),
        amount DECIMAL(14,2),
        donor_name VARCHAR(255),
        verification_code VARCHAR(50),
        verified TINYINT(1) DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Pending payments (awaiting admin verification against bank remark) ─
    c.execute('''CREATE TABLE IF NOT EXISTS pending_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id INT,
        campaign_title VARCHAR(255),
        amount DECIMAL(14,2),
        donor_name VARCHAR(255),
        verification_code VARCHAR(50) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',   -- pending | verified | fake
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    # ── Campaign reports (a donor/visitor flags a campaign for super admin) ─
    c.execute('''CREATE TABLE IF NOT EXISTS campaign_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        campaign_id INT,
        campaign_title VARCHAR(255),
        reason VARCHAR(100) NOT NULL,
        details TEXT,
        reporter_name VARCHAR(255),
        reporter_email VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending',   -- pending | reviewed | dismissed
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4''')

    conn.commit()

    # 3. Migrate any pre-existing installation to the current schema
    #    (adds new columns without touching existing data; no-op on a fresh DB).
    _add_column_if_missing(c, 'orgs', 'plan', 'VARCHAR(20)')
    _add_column_if_missing(c, 'orgs', 'plan_amount', 'DECIMAL(10,2)')
    _add_column_if_missing(c, 'orgs', 'subscription_status', "VARCHAR(20) DEFAULT 'unpaid'")
    _add_column_if_missing(c, 'orgs', 'subscription_verification_code', 'VARCHAR(50)')
    _add_column_if_missing(c, 'orgs', 'subscription_expires_at', 'DATETIME NULL')

    _add_column_if_missing(c, 'campaigns', 'individual_id', 'INT NULL')
    _add_column_if_missing(c, 'campaigns', 'report_pdf', 'VARCHAR(500)')
    try:
        c.execute('ALTER TABLE campaigns MODIFY COLUMN org_id INT NULL')
    except mysql.connector.Error:
        pass  # already nullable, or a fresh install where it's created nullable already
    _add_foreign_key_if_missing(c, 'campaigns', 'fk_campaigns_individual', 'individual_id', 'individuals', 'id')

    conn.commit()
    c.close()
    conn.close()
