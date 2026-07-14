from flask import Blueprint, request, jsonify, session, g

from models import campaign as campaign_model
from models import org as org_model
from models import payment as payment_model
from models import report as report_model
from utils.decorators import login_required, individual_login_required, any_owner_required
from utils.uploads import save_campaign_image, save_report_pdf
from config import Config

campaign_bp = Blueprint('campaigns', __name__, url_prefix='/api')

REQUIRED_CAMPAIGN_FIELDS = ['title', 'goal', 'category', 'location']


@campaign_bp.route('/campaigns', methods=['GET'])
def get_campaigns():
    """Public campaign feed — org-owned campaigns need an approved organization;
    individual-owned campaigns need no approval."""
    return jsonify(campaign_model.list_public())


@campaign_bp.route('/campaigns/<int:cid>', methods=['GET'])
def get_campaign(cid):
    result = campaign_model.get(cid)
    if not result:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(result)


@campaign_bp.route('/campaigns', methods=['POST'])
@any_owner_required
def add_campaign():
    """Create a campaign. multipart/form-data with a required `image` file.
    Works for a logged-in approved organization OR a logged-in individual
    (donor) account — individuals are capped at their fundraising_limit."""
    data = request.form
    missing = [f for f in REQUIRED_CAMPAIGN_FIELDS if not (data.get(f) or '').strip()]
    if missing:
        return jsonify({'error': f'Missing required fields: {", ".join(missing)}'}), 400

    try:
        goal = float(data.get('goal'))
        if goal < 1000:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({'error': 'Goal must be a number of at least Rs. 1,000.'}), 400

    # Individuals are capped at their personal fundraising limit (default ₨500,000).
    if g.owner_type == 'individual':
        limit = float(g.owner['fundraising_limit'])
        if goal > limit:
            return jsonify({
                'error': (
                    f"Individual accounts can raise up to Rs {limit:,.0f} per campaign. "
                    f"To raise more, please contact the E-Raise administration to request a "
                    f"higher limit -- Phone: {Config.SUPPORT_PHONE}, Address: {Config.SUPPORT_ADDRESS}."
                ),
                'limitExceeded': True,
                'currentLimit': limit,
                'supportPhone': Config.SUPPORT_PHONE,
                'supportAddress': Config.SUPPORT_ADDRESS,
            }), 403

    image_url = None
    image_file = request.files.get('image')
    if image_file and image_file.filename:
        try:
            image_url = save_campaign_image(image_file)
        except ValueError as e:
            return jsonify({'error': str(e)}), 400
    else:
        return jsonify({'error': 'A campaign photo is required.'}), 400

    qr_url = None
    qr_file = request.files.get('qrImage')
    if qr_file and qr_file.filename:
        try:
            qr_url = save_campaign_image(qr_file)
        except ValueError as e:
            return jsonify({'error': str(e)}), 400

    payload = {
        'title': data.get('title').strip(),
        'description': data.get('description', '').strip(),
        'longDescription': data.get('longDescription', '').strip(),
        'goal': goal,
        'daysLeft': int(data.get('daysLeft', 30) or 30),
        'category': data.get('category').strip(),
        'location': data.get('location').strip(),
        'bankName': data.get('bankName'),
        'bankAccount': data.get('bankAccount'),
        'accountHolder': data.get('accountHolder'),
        'qrImage': qr_url,
    }
    created = campaign_model.create(g.owner_type, g.owner, payload, image_url)
    return jsonify(created)


@campaign_bp.route('/campaigns/mine', methods=['GET'])
@any_owner_required
def my_campaigns():
    if g.owner_type == 'org':
        return jsonify(campaign_model.list_for_org(g.owner['id']))
    return jsonify(campaign_model.list_for_individual(g.owner['id']))


@campaign_bp.route('/campaigns/<int:cid>/donations', methods=['GET'])
def campaign_donations(cid):
    return jsonify(payment_model.list_verified_for_campaign(cid))


@campaign_bp.route('/campaigns/<int:cid>/report-pdf', methods=['POST'])
@any_owner_required
def upload_report_pdf(cid):
    """Organization or individual uploads a progress/financial report PDF for
    their own campaign -- shown publicly on the campaign page."""
    if g.owner_type == 'org':
        owns_it = campaign_model.belongs_to_org(cid, g.owner['id'])
    else:
        owns_it = campaign_model.belongs_to_individual(cid, g.owner['id'])
    if not owns_it:
        return jsonify({'error': 'You can only upload a report for your own campaign.'}), 403

    pdf_file = request.files.get('reportPdf')
    try:
        pdf_url = save_report_pdf(pdf_file)
    except ValueError as e:
        return jsonify({'error': str(e)}), 400

    campaign_model.set_report_pdf(cid, pdf_url)
    return jsonify({'success': True, 'reportPdf': pdf_url})


@campaign_bp.route('/campaigns/<int:cid>/report', methods=['POST'])
def report_campaign(cid):
    """Anyone (a donor, a visitor) can flag a campaign for the super admin
    to review -- no login required."""
    campaign = campaign_model.get(cid)
    if not campaign:
        return jsonify({'error': 'Campaign not found'}), 404

    data = request.get_json(silent=True) or {}
    reason = (data.get('reason') or '').strip()
    if not reason:
        return jsonify({'error': 'Please select a reason for the report.'}), 400
    details = (data.get('details') or '').strip()

    created = report_model.create(
        campaign_id=cid,
        campaign_title=campaign['title'],
        reason=reason,
        details=details,
        reporter_name=data.get('reporterName'),
        reporter_email=data.get('reporterEmail'),
    )
    return jsonify({'success': True, 'report': created})


@campaign_bp.route('/report-reasons', methods=['GET'])
def report_reasons():
    return jsonify(report_model.REASONS)
