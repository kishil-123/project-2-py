"""Data access for the `individuals` table (free donor accounts).

Unlike organizations, individuals need no verification/approval — signup is
instant and free. Campaigns they start are capped at a fundraising limit
(default set in Config.DEFAULT_INDIVIDUAL_FUNDRAISING_LIMIT) which a super
admin can raise on request.
"""
from extensions import get_db


def to_public_dict(row):
    if row is None:
        return None
    return {
        'id': row['id'],
        'fullName': row['full_name'],
        'email': row['email'],
        'fundraisingLimit': float(row['fundraising_limit']),
        'createdAt': row['created_at'],
    }


def get_by_id(individual_id):
    conn = get_db()
    row = conn.execute('SELECT * FROM individuals WHERE id=%s', (individual_id,)).fetchone()
    conn.close()
    return row


def get_by_email(email):
    conn = get_db()
    row = conn.execute('SELECT * FROM individuals WHERE email=%s', (email,)).fetchone()
    conn.close()
    return row


def create(full_name, email, password_hash):
    conn = get_db()
    try:
        cur = conn.execute(
            'INSERT INTO individuals (full_name, email, password_hash) VALUES (%s,%s,%s)',
            (full_name, email, password_hash)
        )
        conn.commit()
        new_id = cur.lastrowid
        row = conn.execute('SELECT * FROM individuals WHERE id=%s', (new_id,)).fetchone()
        return row
    finally:
        conn.close()


def list_all():
    conn = get_db()
    rows = conn.execute('SELECT * FROM individuals ORDER BY created_at DESC').fetchall()
    conn.close()
    return rows


def set_fundraising_limit(individual_id, new_limit):
    conn = get_db()
    conn.execute(
        'UPDATE individuals SET fundraising_limit=%s WHERE id=%s',
        (new_limit, individual_id)
    )
    conn.commit()
    conn.close()
