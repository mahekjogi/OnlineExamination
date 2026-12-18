
from flask import Blueprint, request, jsonify

from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from app.extensions import db, bcrypt
from app.models import User, Role


auth_bp = Blueprint(
    "auth",
    __name__,
    url_prefix="/api/auth"
)


# --------------------------------------------------
# STUDENT REGISTRATION
# --------------------------------------------------

@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Valid JSON object is required"
        }), 400

    fullname = data.get("fullname", "")
    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(fullname, str) or not fullname.strip():
        return jsonify({
            "success": False,
            "message": "Valid fullname is required"
        }), 400

    if not isinstance(email, str) or not email.strip():
        return jsonify({
            "success": False,
            "message": "Valid email is required"
        }), 400

    if not isinstance(password, str) or not password:
        return jsonify({
            "success": False,
            "message": "Valid password is required"
        }), 400

    fullname = fullname.strip()
    email = email.strip().lower()

    if len(fullname) > 100:
        return jsonify({
            "success": False,
            "message": "Fullname cannot exceed 100 characters"
        }), 400

    if len(email) > 120 or "@" not in email:
        return jsonify({
            "success": False,
            "message": "Invalid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must be at least 8 characters"
        }), 400

    if len(password.encode("utf-8")) > 72:
        return jsonify({
            "success": False,
            "message": "Password cannot exceed 72 bytes"
        }), 400

    existing_user = User.query.filter_by(
        email=email
    ).first()

    if existing_user:
        return jsonify({
            "success": False,
            "message": "Email already registered"
        }), 409

    student_role = Role.query.filter(
        db.func.lower(Role.name) == "student",
        Role.is_deleted.is_(False),
        Role.is_active.is_(True)
    ).first()

    if not student_role:
        return jsonify({
            "success": False,
            "message": "Student role not found or inactive"
        }), 404

    try:

        password_hash = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        new_user = User(
            fullname=fullname,
            email=email,
            password_hash=password_hash,
            role_id=student_role.id
        )

        db.session.add(new_user)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Student registered successfully",
            "user": new_user.to_dict()
        }), 201

    except Exception:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Registration failed"
        }), 500


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Valid JSON object is required"
        }), 400

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not email.strip():
        return jsonify({
            "success": False,
            "message": "Valid email is required"
        }), 400

    if not isinstance(password, str) or not password:
        return jsonify({
            "success": False,
            "message": "Password is required"
        }), 400

    email = email.strip().lower()

    user = User.query.filter_by(
        email=email,
        is_deleted=False,
        is_active=True
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "Invalid email or password"
        }), 401

    password_valid = bcrypt.check_password_hash(
        user.password_hash,
        password
    )

    if not password_valid:
        return jsonify({
            "success": False,
            "message": "Invalid email or password"
        }), 401

    role = Role.query.filter_by(
        id=user.role_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not role:
        return jsonify({
            "success": False,
            "message": "User role not found or inactive"
        }), 403

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "role": role.name
        }
    )

    return jsonify({
        "success": True,
        "message": "Login successful",
        "access_token": access_token,
        "user": user.to_dict()
    }), 200


# --------------------------------------------------
# GET CURRENT LOGGED-IN USER
# --------------------------------------------------

@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():

    identity = get_jwt_identity()

    try:
        user_id = int(identity)

    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "message": "Invalid user identity"
        }), 401

    user = User.query.filter_by(
        id=user_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    role = user.role

    if not role or not role.is_active or role.is_deleted:
        return jsonify({
            "success": False,
            "message": "User role is inactive or deleted"
        }), 403

    return jsonify({
        "success": True,
        "user": user.to_dict()
    }), 200
