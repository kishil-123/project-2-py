"""Application configuration.

All environment-tunable settings live here so the rest of the codebase
never hard-codes connection details, paths or ports.
"""
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

class Config:
    # Change this in production and load it from an environment variable instead.
    SECRET_KEY = os.environ.get('ERAISE_SECRET_KEY', 'eraise-secret-key-change-in-production')

    # ── MySQL connection settings ───────────────────────────────────────
    # Defaults match a typical local MySQL/XAMPP/WAMP install (root, no password).
    # Override any of these with environment variables if your setup differs.
    MYSQL_HOST     = os.environ.get('ERAISE_MYSQL_HOST', 'localhost')
    MYSQL_PORT     = int(os.environ.get('ERAISE_MYSQL_PORT', 3306))
    MYSQL_USER     = os.environ.get('ERAISE_MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.environ.get('ERAISE_MYSQL_PASSWORD', '')
    MYSQL_DATABASE = os.environ.get('ERAISE_MYSQL_DATABASE', 'eraise')

    UPLOAD_ROOT = os.path.join(BASE_DIR, 'uploads')
    CAMPAIGN_IMAGE_DIR = os.path.join(UPLOAD_ROOT, 'campaigns')
    CERTIFICATE_DIR = os.path.join(UPLOAD_ROOT, 'certificates')
    REPORT_PDF_DIR = os.path.join(UPLOAD_ROOT, 'reports')

    ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}
    ALLOWED_DOCUMENT_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'webp'}
    ALLOWED_REPORT_EXTENSIONS = {'pdf'}
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB per request

    CORS_ORIGINS = os.environ.get('ERAISE_CORS_ORIGINS', 'http://localhost:5173').split(',')

    # Default super admin account, seeded on first run if no super admin exists.
    # IMPORTANT: change this password immediately after first login in production.
    DEFAULT_SUPER_ADMIN_USERNAME = os.environ.get('ERAISE_SUPERADMIN_USER', 'superadmin')
    DEFAULT_SUPER_ADMIN_PASSWORD = os.environ.get('ERAISE_SUPERADMIN_PASSWORD', 'ChangeMe123!')

    # ── Organization subscription plans ─────────────────────────────────
    # Individual/donor accounts are always free. Organizations pay a
    # subscription fee (verified the same way donations are — a unique
    # remark code the org pastes into their own bank transfer).
    PLAN_PRICES = {
        'annual': 12999,
        'semi_annual': 7999,
    }
    PLAN_LABELS = {
        'annual': 'Annual (12 months)',
        'semi_annual': 'Semi-Annual (6 months)',
    }
    PLAN_DURATION_DAYS = {
        'annual': 365,
        'semi_annual': 182,
    }

    # Platform's own bank account — where organizations pay their subscription fee.
    PLATFORM_BANK_NAME = os.environ.get('ERAISE_PLATFORM_BANK_NAME', 'Global IME Bank')
    PLATFORM_ACCOUNT_HOLDER = os.environ.get('ERAISE_PLATFORM_ACCOUNT_HOLDER', 'Kishil Kumar Tharu')
    PLATFORM_ACCOUNT_NUMBER = os.environ.get('ERAISE_PLATFORM_ACCOUNT_NUMBER', '08507010080079')

    # ── Individual (free) donor accounts ────────────────────────────────
    # Campaigns started by an individual (rather than a verified organization)
    # are capped at this goal by default. A super admin can raise an
    # individual's personal limit from the Super Admin panel.
    DEFAULT_INDIVIDUAL_FUNDRAISING_LIMIT = 500000

    # Shown to individuals who hit their limit, and in the site footer.
    SUPPORT_PHONE = os.environ.get('ERAISE_SUPPORT_PHONE', '9843458722')
    SUPPORT_ADDRESS = os.environ.get('ERAISE_SUPPORT_ADDRESS', 'New Baneshwor, Kathmandu')
