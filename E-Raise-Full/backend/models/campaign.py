"""Data access for `campaigns` and `campaign_updates`.

A campaign is owned by EITHER an organization (org_id set, individual_id
NULL) OR an individual/donor (individual_id set, org_id NULL) — never both.
Organization-owned campaigns only go public once the org is super-admin
approved; individual-owned campaigns need no approval (individual accounts
are free and instant) but are capped at that individual's fundraising_limit.
"""
from extensions import get_db


def row_to_dict(row, updates=None):
    d = dict(row)
    return {
        'id': d['id'],
        'orgId': d['org_id'],
        'individualId': d['individual_id'],
        'ownerType': 'org' if d['org_id'] else 'individual',
        'title': d['title'],
        'description': d['description'],
        'longDescription': d['long_description'],
        'goal': float(d['goal']),
        'raised': float(d['raised']),
        'donors': d['donors'],
        'daysLeft': d['days_left'],
        'category': d['category'],
        'location': d['location'],
        'organizer': d['organizer'],
        'organizerEmail': d['organizer_email'],
        'image': d['image'],
        'urgent': bool(d.get('urgent')),
        'bankName': d['bank_name'],
        'bankAccount': d['bank_account'],
        'accountHolder': d['account_holder'],
        'qrImage': d['qr_image'],
        'reportPdf': d['report_pdf'],
        'updates': updates or [],
        'createdAt': d['created_at'],
    }


def _updates_for(conn, campaign_id):
    rows = conn.execute(
        'SELECT * FROM campaign_updates WHERE campaign_id=%s ORDER BY update_date DESC',
        (campaign_id,)
    ).fetchall()
    return [{'date': u['update_date'], 'text': u['text']} for u in rows]


def list_public():
    """Org-owned campaigns only show once their org is approved.
    Individual-owned campaigns show immediately (individuals need no approval)."""
    conn = get_db()
    rows = conn.execute('''
        SELECT c.* FROM campaigns c
        LEFT JOIN orgs o ON c.org_id = o.id
        WHERE (c.org_id IS NOT NULL AND o.status = 'approved')
           OR c.individual_id IS NOT NULL
        ORDER BY c.id DESC
    ''').fetchall()
    result = [row_to_dict(r, _updates_for(conn, r['id'])) for r in rows]
    conn.close()
    return result


def get(campaign_id):
    conn = get_db()
    row = conn.execute('SELECT * FROM campaigns WHERE id=%s', (campaign_id,)).fetchone()
    if not row:
        conn.close()
        return None
    result = row_to_dict(row, _updates_for(conn, campaign_id))
    conn.close()
    return result


def list_for_org(org_id):
    conn = get_db()
    rows = conn.execute('SELECT * FROM campaigns WHERE org_id=%s ORDER BY id DESC', (org_id,)).fetchall()
    result = [row_to_dict(r, _updates_for(conn, r['id'])) for r in rows]
    conn.close()
    return result


def list_for_individual(individual_id):
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM campaigns WHERE individual_id=%s ORDER BY id DESC', (individual_id,)
    ).fetchall()
    result = [row_to_dict(r, _updates_for(conn, r['id'])) for r in rows]
    conn.close()
    return result


def create(owner_type, owner, data, image_url):
    """owner_type is 'org' or 'individual'; owner is that row (dict-like)."""
    is_org = owner_type == 'org'
    conn = get_db()
    cur = conn.execute('''INSERT INTO campaigns
        (org_id, individual_id, title, description, long_description, goal, raised, donors, days_left,
         category, location, organizer, organizer_email, image, urgent,
         bank_name, bank_account, account_holder, qr_image)
        VALUES (%s,%s,%s,%s,%s,%s,0,0,%s,%s,%s,%s,%s,%s,0,%s,%s,%s,%s)''',
        (owner['id'] if is_org else None,
         None if is_org else owner['id'],
         data['title'], data.get('description', ''),
         data.get('longDescription', ''), data['goal'], data.get('daysLeft', 30),
         data['category'], data['location'],
         owner['org_name'] if is_org else owner['full_name'],
         owner['email'],
         image_url,
         data.get('bankName'), data.get('bankAccount'),
         data.get('accountHolder'), data.get('qrImage')))
    conn.commit()
    new_id = cur.lastrowid
    row = conn.execute('SELECT * FROM campaigns WHERE id=%s', (new_id,)).fetchone()
    conn.close()
    return row_to_dict(row, [])


def belongs_to_org(campaign_id, org_id):
    conn = get_db()
    row = conn.execute('SELECT id FROM campaigns WHERE id=%s AND org_id=%s', (campaign_id, org_id)).fetchone()
    conn.close()
    return row is not None


def belongs_to_individual(campaign_id, individual_id):
    conn = get_db()
    row = conn.execute(
        'SELECT id FROM campaigns WHERE id=%s AND individual_id=%s', (campaign_id, individual_id)
    ).fetchone()
    conn.close()
    return row is not None


def set_report_pdf(campaign_id, pdf_url):
    conn = get_db()
    conn.execute('UPDATE campaigns SET report_pdf=%s WHERE id=%s', (pdf_url, campaign_id))
    conn.commit()
    conn.close()


def bump_raised(conn, campaign_id, amount):
    conn.execute('UPDATE campaigns SET raised = raised + %s, donors = donors + 1 WHERE id=%s',
                 (amount, campaign_id))
