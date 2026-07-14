"""Data access for `donations` and `pending_payments`.

Remark/verification flow
-------------------------
1. The donor asks the system for a unique verification code
   (``create_verification_code``). Nothing is charged yet.
2. The donor pays via their own mobile banking app and types that exact
   code into the bank's "remarks / purpose" field.
3. The donor tells E-Raise they've paid (``submit_pending_payment``) — no
   free-text remark is collected from them, only the code they were given,
   the amount, and (optionally) their name.
4. The organization's admin opens their real bank statement/SMS, finds a
   transaction whose remark matches the code, and clicks Verify or Reject.
"""
from extensions import get_db
from models import campaign as campaign_model


def pending_to_dict(row):
    d = dict(row)
    return {
        'id': d['id'],
        'campaignId': d['campaign_id'],
        'campaignTitle': d['campaign_title'],
        'amount': float(d['amount']),
        'donorName': d['donor_name'],
        'verificationCode': d['verification_code'],
        'status': d['status'],
        'createdAt': d['created_at'],
    }


def donation_to_dict(row):
    d = dict(row)
    return {
        'id': d['id'],
        'campaignId': d['campaign_id'],
        'campaignTitle': d['campaign_title'],
        'amount': float(d['amount']),
        'donorName': d['donor_name'],
        'verificationCode': d.get('verification_code'),
        'createdAt': d['created_at'],
    }


def create_pending_payment(campaign_id, campaign_title, amount, donor_name, verification_code):
    conn = get_db()
    cur = conn.execute('''INSERT INTO pending_payments
        (campaign_id, campaign_title, amount, donor_name, verification_code, status)
        VALUES (%s,%s,%s,%s,%s,'pending')''',
        (campaign_id, campaign_title, amount, donor_name or 'Anonymous', verification_code))
    conn.commit()
    pid = cur.lastrowid
    row = conn.execute('SELECT * FROM pending_payments WHERE id=%s', (pid,)).fetchone()
    conn.close()
    return pending_to_dict(row)


def list_pending_for_org(org_email):
    conn = get_db()
    rows = conn.execute('''
        SELECT pp.* FROM pending_payments pp
        JOIN campaigns c ON pp.campaign_id = c.id
        WHERE c.organizer_email = %s
        ORDER BY pp.created_at DESC
    ''', (org_email,)).fetchall()
    conn.close()
    return [pending_to_dict(r) for r in rows]


def verify_payment(payment_id, is_verified):
    conn = get_db()
    new_status = 'verified' if is_verified else 'fake'
    conn.execute('UPDATE pending_payments SET status=%s WHERE id=%s', (new_status, payment_id))

    if is_verified:
        p = conn.execute('SELECT * FROM pending_payments WHERE id=%s', (payment_id,)).fetchone()
        if p:
            conn.execute('''INSERT INTO donations
                (campaign_id, campaign_title, amount, donor_name, verification_code, verified)
                VALUES (%s,%s,%s,%s,%s,1)''',
                (p['campaign_id'], p['campaign_title'], p['amount'],
                 p['donor_name'], p['verification_code']))
            campaign_model.bump_raised(conn, p['campaign_id'], p['amount'])

    conn.commit()
    conn.close()
    return new_status


def list_all_donations():
    conn = get_db()
    rows = conn.execute('SELECT * FROM donations ORDER BY created_at DESC').fetchall()
    conn.close()
    return [donation_to_dict(r) for r in rows]


def list_verified_for_campaign(campaign_id):
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM donations WHERE campaign_id=%s AND verified=1 ORDER BY created_at DESC',
        (campaign_id,)
    ).fetchall()
    conn.close()
    return [donation_to_dict(r) for r in rows]
