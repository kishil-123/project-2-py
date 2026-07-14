from flask import Blueprint, request, jsonify, session
import mysql.connector

from models import individual as individual_model
from utils.security import hash_pw, verify_pw

individual_bp = Blueprint('individual', __name__, url_prefix='/api/individual')

REQUIRED_SIGNUP_FIELDS = ['fullName', 'email', 'password']


@individual_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json(silent=True) or {}
    missing = [f for f in REQUIRED_SIGNUP_FIELDS if not (data.get(f) or '').strip()]
    if missing:
        return jsonify({'success': False, 'error': f'Missing required fields: {", ".join(missing)}'}), 400

    if len(data.get('password', '')) < 6:
        return jsonify({'success': False, 'error': 'Password must be at least 6 characters.'}), 400

    try:
        row = individual_model.create(
            full_name=data['fullName'].strip(),
            email=data['email'].strip().lower(),
            password_hash=hash_pw(data['password']),
        )
    except mysql.connector.IntegrityError:
        return jsonify({'success': False, 'error': 'Email already registered.'}), 400

    # Individual accounts are free and need no approval — log them in immediately.
    session.clear()
    session['individual_id'] = row['id']
    return jsonify({'success': True, 'individual': individual_model.to_public_dict(row)})


@individual_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    row = individual_model.get_by_email(email)
    if not row or not verify_pw(password, row['password_hash']):
        return jsonify({'success': False, 'error': 'Invalid email or password.'}), 401

    session.clear()
    session['individual_id'] = row['id']
    return jsonify({'success': True, 'individual': individual_model.to_public_dict(row)})


@individual_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True})


@individual_bp.route('/me', methods=['GET'])
def me():
    if 'individual_id' not in session:
        return jsonify({'individual': None})
    row = individual_model.get_by_id(session['individual_id'])
    if not row:
        session.clear()
        return jsonify({'individual': None})
    return jsonify({'individual': individual_model.to_public_dict(row)})
