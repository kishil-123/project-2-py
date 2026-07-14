from flask import Blueprint, request, jsonify, session

from models import campaign as campaign_model
from models import org as org_model
from models import payment as payment_model
from utils.decorators import login_required
from utils.security import generate_verification_code

payment_bp = Blueprint('payments', __name__, url_prefix='/api')


@payment_bp.route('/payments/generate-code', methods=['POST'])
def generate_code():
    """Step before payment: the system mints a unique remark code the donor
    will type into their mobile banking app. No remark is ever typed by the
    donor into E-Raise itself."""
    data = request.get_json(silent=True) or {}
    campaign_id = data.get('campaignId')
    if not campaign_id or not campaign_model.get(campaign_id):
        return jsonify({'error': 'Campaign not found'}), 404
    return jsonify({'verificationCode': generate_verification_code()})


@payment_bp.route('/pending-payments', methods=['GET'])
@login_required
def get_pending_payments():
    org = org_model.get_by_id(session['org_id'])
    return jsonify(payment_model.list_pending_for_org(org['email']))


@payment_bp.route('/pending-payments', methods=['POST'])
def submit_payment():
    """Donor confirms they've sent the money. Only the system-generated code,
    amount and (optional) name are accepted — never free-text remarks."""
    data = request.get_json(silent=True) or {}
    campaign_id = data.get('campaignId')
    verification_code = (data.get('verificationCode') or '').strip()
    amount = data.get('amount')

    campaign = campaign_model.get(campaign_id) if campaign_id else None
    if not campaign:
        return jsonify({'error': 'Campaign not found'}), 404
    if not verification_code:
        return jsonify({'error': 'Missing verification code. Please generate one before paying.'}), 400
    try:
        amount = float(amount)
        if amount < 10:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({'error': 'Enter a valid donation amount.'}), 400

    result = payment_model.create_pending_payment(
        campaign_id=campaign_id,
        campaign_title=campaign['title'],
        amount=amount,
        donor_name=data.get('donorName') or 'Anonymous',
        verification_code=verification_code,
    )
    return jsonify(result)


@payment_bp.route('/pending-payments/<int:pid>/verify', methods=['POST'])
@login_required
def verify_payment(pid):
    data = request.get_json(silent=True) or {}
    is_verified = bool(data.get('verified', False))
    new_status = payment_model.verify_payment(pid, is_verified)
    return jsonify({'success': True, 'status': new_status})


@payment_bp.route('/donations', methods=['GET'])
def get_donations():
    return jsonify(payment_model.list_all_donations())
