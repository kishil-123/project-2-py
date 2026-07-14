import os
from config import Config
from utils.security import secure_random_filename


def _extension_ok(filename: str, allowed: set) -> bool:
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed


def save_campaign_image(file_storage):
    """Save an uploaded campaign photo. Returns the public URL path or None."""
    if not file_storage or not file_storage.filename:
        return None
    if not _extension_ok(file_storage.filename, Config.ALLOWED_IMAGE_EXTENSIONS):
        raise ValueError('Campaign photo must be a PNG, JPG, JPEG, WEBP or GIF file.')
    filename = secure_random_filename(file_storage.filename)
    path = os.path.join(Config.CAMPAIGN_IMAGE_DIR, filename)
    file_storage.save(path)
    return f'/uploads/campaigns/{filename}'


def save_registration_certificate(file_storage):
    """Save an uploaded registration certificate. Returns the public URL path."""
    if not file_storage or not file_storage.filename:
        raise ValueError('Official registration certificate is required.')
    if not _extension_ok(file_storage.filename, Config.ALLOWED_DOCUMENT_EXTENSIONS):
        raise ValueError('Certificate must be a PDF, PNG, JPG or JPEG file.')
    filename = secure_random_filename(file_storage.filename)
    path = os.path.join(Config.CERTIFICATE_DIR, filename)
    file_storage.save(path)
    return f'/uploads/certificates/{filename}'


def save_report_pdf(file_storage):
    """Save an organization's uploaded campaign report (financial/progress PDF)."""
    if not file_storage or not file_storage.filename:
        raise ValueError('Please choose a PDF file to upload.')
    if not _extension_ok(file_storage.filename, Config.ALLOWED_REPORT_EXTENSIONS):
        raise ValueError('Campaign report must be a PDF file.')
    filename = secure_random_filename(file_storage.filename)
    path = os.path.join(Config.REPORT_PDF_DIR, filename)
    file_storage.save(path)
    return f'/uploads/reports/{filename}'
