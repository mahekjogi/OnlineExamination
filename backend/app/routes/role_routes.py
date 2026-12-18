
import unicodedata

from flask import Blueprint, request, jsonify
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from flask_jwt_extended import get_jwt_identity

from app.extensions import db
from app.models import Role, User
from app.utils.permission_checker import permission_required


role_bp = Blueprint(
    "role",
    __name__,
    url_prefix="/api/roles"
)


# --------------------------------------------------
# VALIDATION HELPERS
# --------------------------------------------------

def has_letter(value):

    if not isinstance(value, str):
        return False

    for char in value:
        if unicodedata.category(char).startswith("L"):
            return True

    return False


def get_request_data():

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


def is_admin_user():

    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return False

    user = User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()

    if not user or not user.role:
        return False

    return (
        user.role.name.lower() == "admin"
        and user.role.is_system
        and user.role.is_active
        and not user.role.is_deleted
    )


def admin_required_response():

    if not is_admin_user():
        return jsonify({
            "success": False,
            "message": "Only Admin can delete roles"
        }), 403

    return None


# --------------------------------------------------
# GET ALL ROLES
# --------------------------------------------------

@role_bp.route("/", methods=["GET"])
@permission_required("roles", "view")
def get_roles():

    roles = Role.query.filter_by(
        is_deleted=False
    ).order_by(Role.id.asc()).all()

    return jsonify({
        "success": True,
        "roles": [
            role.to_dict()
            for role in roles
        ]
    }), 200


# --------------------------------------------------
# GET SINGLE ROLE
# --------------------------------------------------

@role_bp.route("/<int:role_id>", methods=["GET"])
@permission_required("roles", "view")
def get_role(role_id):

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:
        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    return jsonify({
        "success": True,
        "role": role.to_dict()
    }), 200


# --------------------------------------------------
# CREATE ROLE
# --------------------------------------------------

@role_bp.route("/", methods=["POST"])
@permission_required("roles", "add")
def create_role():

    data, error = get_request_data()

    if error:
        return error

    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "success": False,
            "message": "Valid role name is required"
        }), 400

    name = name.strip()

    if len(name) > 50:
        return jsonify({
            "success": False,
            "message": "Role name cannot exceed 50 characters"
        }), 400

    if not has_letter(name):
        return jsonify({
            "success": False,
            "message": "Role name must contain at least one letter"
        }), 400

    description = data.get("description")

    if description is not None and not isinstance(description, str):
        return jsonify({
            "success": False,
            "message": "Description must be a string"
        }), 400

    description = description.strip() if description else None

    if description and not has_letter(description):
        return jsonify({
            "success": False,
            "message": "Description must contain at least one letter"
        }), 400

    if description and len(description) > 255:
        return jsonify({
            "success": False,
            "message": "Description cannot exceed 255 characters"
        }), 400

    existing_role = Role.query.filter(
        func.lower(Role.name) == name.lower(),
        Role.is_deleted.is_(False)
    ).first()

    if existing_role:
        return jsonify({
            "success": False,
            "message": "Role already exists"
        }), 409

    try:

        role = Role(
            name=name,
            description=description,
            is_system=False
        )

        db.session.add(role)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Role created successfully",
            "role": role.to_dict()
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to create role"
        }), 500


# --------------------------------------------------
# UPDATE ROLE
# --------------------------------------------------

@role_bp.route("/<int:role_id>", methods=["PUT"])
@permission_required("roles", "update")
def update_role(role_id):

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:
        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    if role.is_system:
        return jsonify({
            "success": False,
            "message": "System roles cannot be updated"
        }), 403

    data, error = get_request_data()

    if error:
        return error

    if not data:
        return jsonify({
            "success": False,
            "message": "At least one field is required"
        }), 400

    if "name" in data:

        name = data["name"]

        if not isinstance(name, str) or not name.strip():
            return jsonify({
                "success": False,
                "message": "Valid role name is required"
            }), 400

        name = name.strip()

        if len(name) > 50:
            return jsonify({
                "success": False,
                "message": "Role name cannot exceed 50 characters"
            }), 400

        if not has_letter(name):
            return jsonify({
                "success": False,
                "message": "Role name must contain at least one letter"
            }), 400

        existing_role = Role.query.filter(
            func.lower(Role.name) == name.lower(),
            Role.id != role.id,
            Role.is_deleted.is_(False)
        ).first()

        if existing_role:
            return jsonify({
                "success": False,
                "message": "Role name already exists"
            }), 409

        role.name = name

    if "description" in data:

        description = data["description"]

        if description is not None and not isinstance(description, str):
            return jsonify({
                "success": False,
                "message": "Description must be a string or null"
            }), 400

        description = description.strip() if description else None

        if description and not has_letter(description):
            return jsonify({
                "success": False,
                "message": "Description must contain at least one letter"
            }), 400

        if description and len(description) > 255:
            return jsonify({
                "success": False,
                "message": "Description cannot exceed 255 characters"
            }), 400

        role.description = description

    try:

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Role updated successfully",
            "role": role.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to update role"
        }), 500


# --------------------------------------------------
# ACTIVATE / DEACTIVATE ROLE
# --------------------------------------------------

@role_bp.route("/<int:role_id>/status", methods=["PATCH"])
@permission_required("roles", "update")
def toggle_role_status(role_id):

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:
        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    if role.is_system:
        return jsonify({
            "success": False,
            "message": "System roles cannot be deactivated"
        }), 403

    data, error = get_request_data()

    if error:
        return error

    is_active = data.get("is_active")

    if not isinstance(is_active, bool):
        return jsonify({
            "success": False,
            "message": "is_active must be true or false"
        }), 400

    try:

        role.is_active = is_active

        db.session.commit()

        return jsonify({
            "success": True,
            "message": (
                "Role activated successfully"
                if is_active
                else "Role deactivated successfully"
            ),
            "role": role.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to update role status"
        }), 500


# --------------------------------------------------
# DELETE ROLE (ADMIN ONLY - SOFT DELETE)
# --------------------------------------------------

@role_bp.route("/<int:role_id>", methods=["DELETE"])
@permission_required("roles", "delete")
def delete_role(role_id):

    admin_error = admin_required_response()

    if admin_error:
        return admin_error

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:
        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    if role.is_system:
        return jsonify({
            "success": False,
            "message": "System roles cannot be deleted"
        }), 403

    assigned_users = User.query.filter_by(
        role_id=role.id,
        is_deleted=False
    ).first()

    if assigned_users:
        return jsonify({
            "success": False,
            "message": "Cannot delete a role assigned to users"
        }), 409

    try:

        role.is_deleted = True

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Role deleted successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to delete role"
        }), 500
