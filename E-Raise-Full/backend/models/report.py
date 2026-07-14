"""Data access for `campaign_reports` — lets a donor/visitor flag a campaign
(e.g. suspicious, misleading, inappropriate) for the super admin to review."""
from extensions import get_db

REASONS = [
    'Misleading or false information',
    'Suspicious payment details',
    'Inappropriate content',
    'Campaign appears to be a scam',
    'Duplicate campaign',
    'Other',
]


def to_dict(row):
    d = dict(row)
    return {
        'id': d['id'],
        'campaignId': d['campaign_id'],
        'campaignTitle': d['campaign_title'],
        'reason': d['reason'],
        'details': d['details'],
        'reporterName': d['reporter_name'],
        'reporterEmail': d['reporter_email'],
        'status': d['status'],
        'createdAt': d['created_at'],
    }


def create(campaign_id, campaign_title, reason, details, reporter_name, reporter_email):
    conn = get_db()
    cur = conn.execute('''INSERT INTO campaign_reports
        (campaign_id, campaign_title, reason, details, reporter_name, reporter_email, status)
        VALUES (%s,%s,%s,%s,%s,%s,'pending')''',
        (campaign_id, campaign_title, reason, details,
         reporter_name or 'Anonymous', reporter_email))
    conn.commit()
    rid = cur.lastrowid
    row = conn.execute('SELECT * FROM campaign_reports WHERE id=%s', (rid,)).fetchone()
    conn.close()
    return to_dict(row)


def list_by_status(status):
    conn = get_db()
    if status == 'all':
        rows = conn.execute('SELECT * FROM campaign_reports ORDER BY created_at DESC').fetchall()
    else:
        rows = conn.execute(
            'SELECT * FROM campaign_reports WHERE status=%s ORDER BY created_at DESC', (status,)
        ).fetchall()
    conn.close()
    return [to_dict(r) for r in rows]


def set_status(report_id, status):
    conn = get_db()
    conn.execute('UPDATE campaign_reports SET status=%s WHERE id=%s', (status, report_id))
    conn.commit()
    conn.close()
