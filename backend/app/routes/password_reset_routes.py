
from datetime import datetime, timedelta
import secrets
import hashlib

from flask import Blueprint, request, jsonify

from app.extensions import db, bcrypt
from app.models import User, PasswordResetToken


password_reset_bp = Blueprint(
    "password_reset",
    __name__,
    url_prefix="/api/password"
)


# FORGOT PASSWORD
@password_reset_bp.route("/forgot", methods=["POST"])
def forgot_password():

    data = request.get_json() or {}

    email = data.get("email", "")

    if not isinstance(email, str):
        return jsonify({
            "success": False,
            "message": "Invalid email"
        }), 400

    email = email.strip().lower()

    if not email:
        return jsonify({
            "success": False,
            "message": "Email is required"
        }), 400

    user = User.query.filter_by(
        email=email,
        is_deleted=False,
        is_active=True
    ).first()

    # Do not reveal whether an account exists.
    if not user:
        return jsonify({
            "success": True,
            "message": "If the account exists, password reset instructions will be sent."
        }), 200

    # Generate secure random token.
    raw_token = secrets.token_urlsafe(32)

    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    # Expire previous unused tokens.
    PasswordResetToken.query.filter_by(
        user_id=user.id,
        used_at=None
    ).update({
        "used_at": datetime.utcnow()
    })

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.utcnow() + timedelta(minutes=15)
    )

    db.session.add(reset_token)
    db.session.commit()

    # Token will be sent through email integration later.
    return jsonify({
        "success": True,
        "message": "If the account exists, password reset instructions will be sent."
    }), 200


# RESET PASSWORD
@password_reset_bp.route("/reset", methods=["POST"])
def reset_password():

    data = request.get_json() or {}

    raw_token = data.get("token", "")
    new_password = data.get("new_password", "")

    if not isinstance(raw_token, str) or not isinstance(new_password, str):
        return jsonify({
            "success": False,
            "message": "Invalid input"
        }), 400

    raw_token = raw_token.strip()

    if not raw_token or not new_password:
        return jsonify({
            "success": False,
            "message": "Token and new password are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must be at least 8 characters"
        }), 400

    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    reset_token = PasswordResetToken.query.filter_by(
        token_hash=token_hash,
        used_at=None
    ).first()

    if not reset_token:
        return jsonify({
            "success": False,
            "message": "Invalid or already used token"
        }), 400

    if reset_token.expires_at <= datetime.utcnow():
        return jsonify({
            "success": False,
            "message": "Password reset token has expired"
        }), 400

    user = User.query.filter_by(
        id=reset_token.user_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 404

    user.password_hash = bcrypt.generate_password_hash(
        new_password
    ).decode("utf-8")

    reset_token.used_at = datetime.utcnow()

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Password reset successfully"
    }), 200
