from flask import Blueprint, request, jsonify, session

from models import super_admin as super_admin_model
from models import org as org_model
from models import individual as individual_model
from models import report as report_model
from utils.security import verify_pw
from utils.decorators import super_admin_required

admin_bp = Blueprint('admin', __name__, url_prefix='/api/superadmin')


@admin_bp.route('/login', methods=['POST'])
def super_admin_login():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    password = data.get('password') or ''

    row = super_admin_model.get_by_username(username)
    if not row or not verify_pw(password, row['password_hash']):
        return jsonify({'success': False, 'error': 'Invalid username or password.'}), 401

    session.clear()
    session['super_admin_id'] = row['id']
    return jsonify({'success': True, 'admin': {'id': row['id'], 'username': row['username']}})


@admin_bp.route('/logout', methods=['POST'])
def super_admin_logout():
    session.clear()
    return jsonify({'success': True})


@admin_bp.route('/me', methods=['GET'])
def super_admin_me():
    if 'super_admin_id' not in session:
        return jsonify({'admin': None})
    return jsonify({'admin': {'id': session['super_admin_id']}})


@admin_bp.route('/orgs', methods=['GET'])
@super_admin_required
def list_orgs():
    """?status=pending|approved|rejected|all (default: pending)"""
    status = request.args.get('status', 'pending')
    if status == 'all':
        rows = org_model.list_all()
    else:
        rows = org_model.list_by_status(status)
    return jsonify([org_model.to_admin_dict(r) for r in rows])


@admin_bp.route('/orgs/<int:org_id>/approve', methods=['POST'])
@super_admin_required
def approve_org(org_id):
    org = org_model.get_by_id(org_id)
    if not org:
        return jsonify({'error': 'Organization not found'}), 404
    org_model.set_status(org_id, 'approved')
    # Approving also activates their subscription (sets expiry based on their plan).
    org_model.activate_subscription(org_id)
    return jsonify({'success': True, 'status': 'approved'})


@admin_bp.route('/orgs/<int:org_id>/reject', methods=['POST'])
@super_admin_required
def reject_org(org_id):
    org = org_model.get_by_id(org_id)
    if not org:
        return jsonify({'error': 'Organization not found'}), 404
    data = request.get_json(silent=True) or {}
    reason = data.get('reason', '').strip() or None
    org_model.set_status(org_id, 'rejected', rejection_reason=reason)
    return jsonify({'success': True, 'status': 'rejected'})


# ── Individual (donor) accounts — fundraising limit management ─────────────

@admin_bp.route('/individuals', methods=['GET'])
@super_admin_required
def list_individuals():
    rows = individual_model.list_all()
    return jsonify([individual_model.to_public_dict(r) for r in rows])


@admin_bp.route('/individuals/<int:individual_id>/limit', methods=['POST'])
@super_admin_required
def set_individual_limit(individual_id):
    if not individual_model.get_by_id(individual_id):
        return jsonify({'error': 'Individual account not found'}), 404
    data = request.get_json(silent=True) or {}
    try:
        new_limit = float(data.get('limit'))
        if new_limit < 0:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({'error': 'Enter a valid limit amount.'}), 400
    individual_model.set_fundraising_limit(individual_id, new_limit)
    return jsonify({'success': True, 'newLimit': new_limit})


# ── Campaign reports (flagged by donors/visitors) ───────────────────────────

@admin_bp.route('/reports', methods=['GET'])
@super_admin_required
def list_reports():
    """?status=pending|reviewed|dismissed|all (default: pending)"""
    status = request.args.get('status', 'pending')
    return jsonify(report_model.list_by_status(status))


@admin_bp.route('/reports/<int:report_id>/resolve', methods=['POST'])
@super_admin_required
def resolve_report(report_id):
    data = request.get_json(silent=True) or {}
    status = data.get('status')
    if status not in ('reviewed', 'dismissed'):
        return jsonify({'error': "status must be 'reviewed' or 'dismissed'"}), 400
    report_model.set_status(report_id, status)
    return jsonify({'success': True, 'status': status})
