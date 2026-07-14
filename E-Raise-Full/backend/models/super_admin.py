"""Data access for `super_admins` (the software owner's account(s))."""
from extensions import get_db
from utils.security import hash_pw
from config import Config


def get_by_username(username):
    conn = get_db()
    row = conn.execute('SELECT * FROM super_admins WHERE username=%s', (username,)).fetchone()
    conn.close()
    return row


def seed_default_super_admin():
    """Create the default super admin account if none exists yet."""
    conn = get_db()
    count = conn.execute('SELECT COUNT(*) AS cnt FROM super_admins').fetchone()['cnt']
    if count == 0:
        conn.execute(
            'INSERT INTO super_admins (username, password_hash) VALUES (%s, %s)',
            (Config.DEFAULT_SUPER_ADMIN_USERNAME, hash_pw(Config.DEFAULT_SUPER_ADMIN_PASSWORD))
        )
        conn.commit()
        print(f"\n🔑 Seeded default super admin — username: '{Config.DEFAULT_SUPER_ADMIN_USERNAME}' "
              f"password: '{Config.DEFAULT_SUPER_ADMIN_PASSWORD}' (change this immediately)\n")
    conn.close()
