from functools import wraps
from flask import session, jsonify, g
from extensions import get_db


def login_required(f):
    """Requires a logged-in, approved organization."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        if 'org_id' not in session:
            return jsonify({'error': 'Not logged in'}), 401
        conn = get_db()
        org = conn.execute('SELECT status FROM orgs WHERE id=%s', (session['org_id'],)).fetchone()
        conn.close()
        if not org:
            session.clear()
            return jsonify({'error': 'Not logged in'}), 401
        if org['status'] != 'approved':
            return jsonify({'error': 'Your organization account is not approved yet.'}), 403
        return f(*args, **kwargs)
    return wrapper


def individual_login_required(f):
    """Requires a logged-in individual (donor) account. Individuals need no
    approval — their accounts are active immediately after signup."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        if 'individual_id' not in session:
            return jsonify({'error': 'Not logged in'}), 401
        conn = get_db()
        individual = conn.execute(
            'SELECT id FROM individuals WHERE id=%s', (session['individual_id'],)
        ).fetchone()
        conn.close()
        if not individual:
            session.clear()
            return jsonify({'error': 'Not logged in'}), 401
        return f(*args, **kwargs)
    return wrapper


def any_owner_required(f):
    """Requires either a logged-in approved organization OR a logged-in
    individual — used for endpoints (like creating a campaign) that either
    kind of account can use. Sets flask.g.owner_type ('org' | 'individual')
    and flask.g.owner (the full row as a dict) for the wrapped route to use.
    """
    @wraps(f)
    def wrapper(*args, **kwargs):
        conn = get_db()
        try:
            if 'org_id' in session:
                org = conn.execute('SELECT * FROM orgs WHERE id=%s', (session['org_id'],)).fetchone()
                if not org:
                    session.clear()
                    return jsonify({'error': 'Not logged in'}), 401
                if org['status'] != 'approved':
                    return jsonify({'error': 'Your organization account is not approved yet.'}), 403
                g.owner_type = 'org'
                g.owner = org
                return f(*args, **kwargs)

            if 'individual_id' in session:
                individual = conn.execute(
                    'SELECT * FROM individuals WHERE id=%s', (session['individual_id'],)
                ).fetchone()
                if not individual:
                    session.clear()
                    return jsonify({'error': 'Not logged in'}), 401
                g.owner_type = 'individual'
                g.owner = individual
                return f(*args, **kwargs)

            return jsonify({'error': 'Not logged in'}), 401
        finally:
            conn.close()
    return wrapper


def super_admin_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if 'super_admin_id' not in session:
            return jsonify({'error': 'Not logged in as super admin'}), 401
        return f(*args, **kwargs)
    return wrapper
