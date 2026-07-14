"""Data access for the `orgs` table (registered fundraising organizations).

Organizations pay a subscription fee (annual or semi-annual) verified the
same way donations are — a unique remark code the org pastes into their own
bank transfer to the platform's account, cross-checked by the super admin.
"""
from datetime import datetime, timedelta
from extensions import get_db
from config import Config


def to_public_dict(row):
    """Shape used everywhere the org is exposed to itself (session /me, dashboard)."""
    if row is None:
        return None
    return {
        'id': row['id'],
        'orgName': row['org_name'],
        'contactName': row['contact_name'],
        'email': row['email'],
        'phone': row['phone'],
        'nationalId': row['national_id'],
        'companyRegNumber': row['company_reg_number'],
        'registrationCertificate': row['registration_certificate'],
        'status': row['status'],
        'rejectionReason': row['rejection_reason'],
        'plan': row['plan'],
        'planLabel': Config.PLAN_LABELS.get(row['plan']),
        'planAmount': float(row['plan_amount']) if row['plan_amount'] is not None else None,
        'subscriptionStatus': row['subscription_status'],
        'subscriptionVerificationCode': row['subscription_verification_code'],
        'subscriptionExpiresAt': row['subscription_expires_at'],
        'createdAt': row['created_at'],
    }


def to_admin_dict(row):
    """Same as public dict; kept separate in case super-admin view needs more fields later."""
    return to_public_dict(row)


def get_by_id(org_id):
    conn = get_db()
    row = conn.execute('SELECT * FROM orgs WHERE id=%s', (org_id,)).fetchone()
    conn.close()
    return row


def get_by_email(email):
    conn = get_db()
    row = conn.execute('SELECT * FROM orgs WHERE email=%s', (email,)).fetchone()
    conn.close()
    return row


def create(org_name, contact_name, email, phone, password_hash,
           national_id, company_reg_number, registration_certificate,
           plan, plan_amount, subscription_verification_code):
    conn = get_db()
    try:
        cur = conn.execute('''INSERT INTO orgs
            (org_name, contact_name, email, phone, password_hash,
             national_id, company_reg_number, registration_certificate, status,
             plan, plan_amount, subscription_status, subscription_verification_code)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s, 'pending', %s,%s, 'pending_verification', %s)''',
            (org_name, contact_name, email, phone, password_hash,
             national_id, company_reg_number, registration_certificate,
             plan, plan_amount, subscription_verification_code))
        conn.commit()
        new_id = cur.lastrowid
        row = conn.execute('SELECT * FROM orgs WHERE id=%s', (new_id,)).fetchone()
        return row
    finally:
        conn.close()


def list_by_status(status):
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM orgs WHERE status=%s ORDER BY created_at DESC', (status,)
    ).fetchall()
    conn.close()
    return rows


def list_all():
    conn = get_db()
    rows = conn.execute('SELECT * FROM orgs ORDER BY created_at DESC').fetchall()
    conn.close()
    return rows


def set_status(org_id, status, rejection_reason=None):
    conn = get_db()
    conn.execute(
        'UPDATE orgs SET status=%s, rejection_reason=%s, reviewed_at=NOW() WHERE id=%s',
        (status, rejection_reason, org_id)
    )
    conn.commit()
    conn.close()


def activate_subscription(org_id):
    """Called when a super admin approves an org — marks their subscription
    active and sets the expiry date based on their chosen plan."""
    conn = get_db()
    row = conn.execute('SELECT plan FROM orgs WHERE id=%s', (org_id,)).fetchone()
    plan = row['plan'] if row else None
    duration_days = Config.PLAN_DURATION_DAYS.get(plan, 365)
    expires_at = datetime.now() + timedelta(days=duration_days)
    conn.execute(
        'UPDATE orgs SET subscription_status=%s, subscription_expires_at=%s WHERE id=%s',
        ('active', expires_at, org_id)
    )
    conn.commit()
    conn.close()
