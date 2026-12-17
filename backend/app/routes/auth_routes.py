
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


# STUDENT REGISTRATION
@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json() or {}

    fullname = data.get("fullname", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not fullname or not email or not password:
        return jsonify({
            "success": False,
            "message": "All fields are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must be at least 8 characters"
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
        Role.is_deleted == False,
        Role.is_active == True
    ).first()

    if not student_role:
        return jsonify({
            "success": False,
            "message": "Student role not found"
        }), 404

    # BCRYPT PASSWORD HASHING
    password_hash = bcrypt.generate_password_hash(
        password
    ).decode("utf-8")

    new_user = User(
        fullname=fullname,
        email=email,
        password_hash=password_hash,
        role_id=student_role.id
    )

    try:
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


# LOGIN
@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "success": False,
            "message": "Email and password are required"
        }), 400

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

    # BCRYPT PASSWORD CHECK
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


# GET CURRENT LOGGED-IN USER
@auth_bp.route("/me", methods=["GET"])
# from flask_jwt_extended import jwt_required, get_jwt_identity
@jwt_required()
def get_current_user():

    user_id = get_jwt_identity()

    user = User.query.filter_by(
        id=int(user_id),
        is_deleted=False,
        is_active=True
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    return jsonify({
        "success": True,
        "user": user.to_dict()
    }), 200
