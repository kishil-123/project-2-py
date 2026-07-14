from flask import Blueprint, request, jsonify, session
import mysql.connector

from models import org as org_model
from utils.security import hash_pw, verify_pw, generate_verification_code
from utils.uploads import save_registration_certificate
from config import Config

auth_bp = Blueprint('auth', __name__, url_prefix='/api')

REQUIRED_SIGNUP_FIELDS = ['orgName', 'contactName', 'email', 'phone', 'password',
                           'nationalId', 'companyRegNumber', 'plan']


@auth_bp.route('/signup', methods=['POST'])
def signup():
    # multipart/form-data because a certificate file is required
    data = request.form
    missing = [f for f in REQUIRED_SIGNUP_FIELDS if not (data.get(f) or '').strip()]
    if missing:
        return jsonify({'success': False, 'error': f'Missing required fields: {", ".join(missing)}'}), 400

    if len(data.get('password', '')) < 6:
        return jsonify({'success': False, 'error': 'Password must be at least 6 characters.'}), 400

    plan = data.get('plan')
    if plan not in Config.PLAN_PRICES:
        return jsonify({'success': False, 'error': 'Select a valid subscription plan.'}), 400
    plan_amount = Config.PLAN_PRICES[plan]

    cert_file = request.files.get('registrationCertificate')
    try:
        cert_url = save_registration_certificate(cert_file)
    except ValueError as e:
        return jsonify({'success': False, 'error': str(e)}), 400

    subscription_code = generate_verification_code(prefix='SUB')

    try:
        row = org_model.create(
            org_name=data['orgName'].strip(),
            contact_name=data['contactName'].strip(),
            email=data['email'].strip().lower(),
            phone=data.get('phone', '').strip(),
            password_hash=hash_pw(data['password']),
            national_id=data['nationalId'].strip(),
            company_reg_number=data['companyRegNumber'].strip(),
            registration_certificate=cert_url,
            plan=plan,
            plan_amount=plan_amount,
            subscription_verification_code=subscription_code,
        )
    except mysql.connector.IntegrityError:
        return jsonify({'success': False, 'error': 'Email already registered.'}), 400

    # NOTE: we deliberately do NOT log the org in here — new accounts sit in
    # "Pending Verification" until a super admin approves BOTH their documents
    # AND their subscription payment.
    return jsonify({
        'success': True,
        'pendingApproval': True,
        'message': 'Registration received! Your account is pending verification by our team. '
                    'You will be able to log in once your documents and subscription payment are approved.',
        'org': org_model.to_public_dict(row),
        'payment': {
            'planLabel': Config.PLAN_LABELS[plan],
            'amount': plan_amount,
            'verificationCode': subscription_code,
            'bankName': Config.PLATFORM_BANK_NAME,
            'accountHolder': Config.PLATFORM_ACCOUNT_HOLDER,
            'accountNumber': Config.PLATFORM_ACCOUNT_NUMBER,
        },
    })


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    row = org_model.get_by_email(email)
    if not row or not verify_pw(password, row['password_hash']):
        return jsonify({'success': False, 'error': 'Invalid email or password.'}), 401

    if row['status'] == 'pending':
        return jsonify({
            'success': False,
            'error': 'Your organization account is still pending verification. Please check back soon.',
            'status': 'pending',
            'payment': {
                'planLabel': Config.PLAN_LABELS.get(row['plan']),
                'amount': float(row['plan_amount']) if row['plan_amount'] is not None else None,
                'verificationCode': row['subscription_verification_code'],
                'bankName': Config.PLATFORM_BANK_NAME,
                'accountHolder': Config.PLATFORM_ACCOUNT_HOLDER,
                'accountNumber': Config.PLATFORM_ACCOUNT_NUMBER,
            },
        }), 403
    if row['status'] == 'rejected':
        return jsonify({'success': False, 'error': 'Your registration was not approved. '
                                                      f'Reason: {row["rejection_reason"] or "Not specified"}.',
                         'status': 'rejected'}), 403

    session.clear()
    session['org_id'] = row['id']
    return jsonify({'success': True, 'org': org_model.to_public_dict(row)})


@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True})


@auth_bp.route('/me', methods=['GET'])
def me():
    if 'org_id' not in session:
        return jsonify({'org': None})
    row = org_model.get_by_id(session['org_id'])
    if not row:
        session.clear()
        return jsonify({'org': None})
    return jsonify({'org': org_model.to_public_dict(row)})
