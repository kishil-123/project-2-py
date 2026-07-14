import hashlib
import os
import secrets
import string


def hash_pw(password: str) -> str:
    """Salted SHA-256 hash. Format: <salt_hex>$<hash_hex>."""
    salt = secrets.token_hex(16)
    digest = hashlib.sha256((salt + password).encode()).hexdigest()
    return f'{salt}${digest}'


def verify_pw(password: str, stored: str) -> bool:
    """Verify a password against a stored hash.

    Supports both the new salted format and the legacy unsalted sha256
    format from the original codebase, so existing rows keep working.
    """
    if '$' in stored:
        salt, digest = stored.split('$', 1)
        return hashlib.sha256((salt + password).encode()).hexdigest() == digest
    # legacy fallback (unsalted sha256)
    return hashlib.sha256(password.encode()).hexdigest() == stored


_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'  # no ambiguous chars (0/O, 1/I)


def generate_verification_code(prefix: str = 'ER') -> str:
    """A short, human-typeable, hard-to-guess code someone pastes into their
    mobile banking remark field, e.g. ER-7K2XQ9 (donations) or SUB-7K2XQ9
    (organization subscription payments)."""
    body = ''.join(secrets.choice(_CODE_ALPHABET) for _ in range(6))
    return f'{prefix}-{body}'


def secure_random_filename(original_filename: str) -> str:
    ext = ''
    if '.' in original_filename:
        ext = original_filename.rsplit('.', 1)[1].lower()
    token = secrets.token_hex(12)
    return f'{token}.{ext}' if ext else token
