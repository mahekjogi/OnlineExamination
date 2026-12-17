
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import func

from app.extensions import db, bcrypt
from app.models import User, Role
from app.utils.permission_checker import permission_required


user_bp = Blueprint(
    "user",
    __name__,
    url_prefix="/api/users"
)


# --------------------------------------------------
# HELPERS
# --------------------------------------------------

def get_current_user_id():

    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


def get_current_user():

    user_id = get_current_user_id()

    if user_id is None:
        return None

    return User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()


def is_admin_role(role):

    return bool(
        role
        and role.is_system
        and role.name.strip().lower() == "admin"
        and role.is_active
        and not role.is_deleted
    )


def is_admin_user(user):

    return bool(
        user
        and user.is_active
        and not user.is_deleted
        and is_admin_role(user.role)
    )


def is_admin_role_id(role_id):

    role = validate_role(role_id)

    return is_admin_role(role)


def get_active_admin_count():

    return User.query.join(
        Role,
        User.role_id == Role.id
    ).filter(
        User.is_active.is_(True),
        User.is_deleted.is_(False),
        Role.is_system.is_(True),
        func.lower(Role.name) == "admin",
        Role.is_active.is_(True),
        Role.is_deleted.is_(False)
    ).count()


def protect_last_admin(user, new_role=None, deactivate=False, delete=False):

    if not is_admin_user(user):
        return None

    will_remove_admin = (
        delete
        or deactivate
        or (
            new_role is not None
            and not is_admin_role(new_role)
        )
    )

    if will_remove_admin and get_active_admin_count() <= 1:
        return jsonify({
            "success": False,
            "message": "At least one active Admin must remain"
        }), 403

    return None


def get_json_data():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return None, (
            jsonify({
                "success": False,
                "message": "Valid JSON object is required"
            }),
            400
        )

    return data, None


def validate_role(role_id):

    if (
        not isinstance(role_id, int)
        or isinstance(role_id, bool)
        or role_id <= 0
    ):
        return None

    return Role.query.filter_by(
        id=role_id,
        is_deleted=False,
        is_active=True
    ).first()


def admin_only_error():

    return jsonify({
        "success": False,
        "message": "Only Admin can assign or modify Admin users"
    }), 403


def validate_admin_assignment(role, current_user):

    if role.is_system and not is_admin_role(role):
        return jsonify({
            "success": False,
            "message": "This system role cannot be assigned"
        }), 403

    if is_admin_role(role) and not is_admin_user(current_user):
        return admin_only_error()

    return None


# --------------------------------------------------
# GET ALL USERS
# --------------------------------------------------

@user_bp.route("/", methods=["GET"])
@permission_required("users", "view")
def get_users():

    users = User.query.filter_by(
        is_deleted=False
    ).order_by(User.id.asc()).all()

    return jsonify({
        "success": True,
        "users": [
            user.to_dict()
            for user in users
        ]
    }), 200


# --------------------------------------------------
# GET SINGLE USER
# --------------------------------------------------

@user_bp.route("/<int:user_id>", methods=["GET"])
@permission_required("users", "view")
def get_user(user_id):

    user = User.query.filter_by(
        id=user_id,
        is_deleted=False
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


# --------------------------------------------------
# CREATE USER
# --------------------------------------------------

@user_bp.route("/", methods=["POST"])
@permission_required("users", "add")
def create_user():

    current_user = get_current_user()

    if not current_user:
        return jsonify({
            "success": False,
            "message": "Invalid user identity"
        }), 401

    data, error = get_json_data()

    if error:
        return error

    fullname = data.get("fullname")
    email = data.get("email")
    password = data.get("password")
    role_id = data.get("role_id")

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

    role = validate_role(role_id)

    if not role:
        return jsonify({
            "success": False,
            "message": "Invalid or inactive role"
        }), 404

    assignment_error = validate_admin_assignment(
        role,
        current_user
    )

    if assignment_error:
        return assignment_error

    existing_user = User.query.filter(
        func.lower(User.email) == email
    ).first()

    if existing_user:
        return jsonify({
            "success": False,
            "message": "Email already registered"
        }), 409

    try:

        password_hash = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        user = User(
            fullname=fullname,
            email=email,
            password_hash=password_hash,
            role_id=role.id
        )

        db.session.add(user)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "User created successfully",
            "user": user.to_dict()
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "User creation failed"
        }), 500


# --------------------------------------------------
# UPDATE USER
# --------------------------------------------------

@user_bp.route("/<int:user_id>", methods=["PUT"])
@permission_required("users", "update")
def update_user(user_id):

    current_user = get_current_user()

    if not current_user:
        return jsonify({
            "success": False,
            "message": "Invalid user identity"
        }), 401

    user = User.query.filter_by(
        id=user_id,
        is_deleted=False
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    if is_admin_user(user) and not is_admin_user(current_user):
        return admin_only_error()

    data, error = get_json_data()

    if error:
        return error

    if not data:
        return jsonify({
            "success": False,
            "message": "At least one field is required"
        }), 400

    new_role = None

    if "role_id" in data:

        new_role = validate_role(data["role_id"])

        if not new_role:
            return jsonify({
                "success": False,
                "message": "Invalid or inactive role"
            }), 404

        assignment_error = validate_admin_assignment(
            new_role,
            current_user
        )

        if assignment_error:
            return assignment_error

        protection_error = protect_last_admin(
            user,
            new_role=new_role
        )

        if protection_error:
            return protection_error

    if "fullname" in data:

        fullname = data["fullname"]

        if not isinstance(fullname, str) or not fullname.strip():
            return jsonify({
                "success": False,
                "message": "Valid fullname is required"
            }), 400

        if len(fullname.strip()) > 100:
            return jsonify({
                "success": False,
                "message": "Fullname cannot exceed 100 characters"
            }), 400

        user.fullname = fullname.strip()

    if "email" in data:

        email = data["email"]

        if not isinstance(email, str) or not email.strip():
            return jsonify({
                "success": False,
                "message": "Valid email is required"
            }), 400

        email = email.strip().lower()

        if len(email) > 120 or "@" not in email:
            return jsonify({
                "success": False,
                "message": "Invalid email address"
            }), 400

        existing_user = User.query.filter(
            func.lower(User.email) == email,
            User.id != user.id
        ).first()

        if existing_user:
            return jsonify({
                "success": False,
                "message": "Email already registered"
            }), 409

        user.email = email

    if new_role is not None:
        user.role_id = new_role.id

    if "password" in data:

        password = data["password"]

        if not isinstance(password, str) or len(password) < 8:
            return jsonify({
                "success": False,
                "message": "Password must be at least 8 characters"
            }), 400

        if len(password.encode("utf-8")) > 72:
            return jsonify({
                "success": False,
                "message": "Password cannot exceed 72 bytes"
            }), 400

        user.password_hash = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

    try:

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "User updated successfully",
            "user": user.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "User update failed"
        }), 500


# --------------------------------------------------
# ACTIVATE / DEACTIVATE USER
# --------------------------------------------------

@user_bp.route(
    "/<int:user_id>/status",
    methods=["PATCH"]
)
@permission_required("users", "update")
def update_user_status(user_id):

    current_user_id = get_current_user_id()
    current_user = get_current_user()

    if current_user_id is None or not current_user:
        return jsonify({
            "success": False,
            "message": "Invalid user identity"
        }), 401

    user = User.query.filter_by(
        id=user_id,
        is_deleted=False
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    if user.id == current_user_id:
        return jsonify({
            "success": False,
            "message": "You cannot change your own account status"
        }), 403

    if is_admin_user(user) and not is_admin_user(current_user):
        return admin_only_error()

    data, error = get_json_data()

    if error:
        return error

    is_active = data.get("is_active")

    if not isinstance(is_active, bool):
        return jsonify({
            "success": False,
            "message": "is_active must be true or false"
        }), 400

    if not is_active:

        protection_error = protect_last_admin(
            user,
            deactivate=True
        )

        if protection_error:
            return protection_error

    try:

        user.is_active = is_active

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "User status updated successfully",
            "user": user.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "User status update failed"
        }), 500


# --------------------------------------------------
# DELETE USER (SOFT DELETE)
# --------------------------------------------------

@user_bp.route(
    "/<int:user_id>",
    methods=["DELETE"]
)
@permission_required("users", "delete")
def delete_user(user_id):

    current_user_id = get_current_user_id()
    current_user = get_current_user()

    if current_user_id is None or not current_user:
        return jsonify({
            "success": False,
            "message": "Invalid user identity"
        }), 401

    user = User.query.filter_by(
        id=user_id,
        is_deleted=False
    ).first()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found"
        }), 404

    if user.id == current_user_id:
        return jsonify({
            "success": False,
            "message": "You cannot delete your own account"
        }), 403

    if is_admin_user(user) and not is_admin_user(current_user):
        return admin_only_error()

    protection_error = protect_last_admin(
        user,
        delete=True
    )

    if protection_error:
        return protection_error

    try:

        user.is_deleted = True
        user.is_active = False

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "User deleted successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "User deletion failed"
        }), 500
