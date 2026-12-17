
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db
from app.models import PagePermission, Page, Role, User
from app.utils.permission_checker import permission_required


permission_bp = Blueprint(
    "permission",
    __name__,
    url_prefix="/api/permissions"
)

PERMISSION_FIELDS = (
    "can_view",
    "can_add",
    "can_update",
    "can_delete"
)


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------

def get_current_active_user():

    identity = get_jwt_identity()

    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None, (
            jsonify({
                "success": False,
                "message": "Invalid user identity"
            }),
            401
        )

    user = User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()

    if not user:
        return None, (
            jsonify({
                "success": False,
                "message": "User not found or inactive"
            }),
            401
        )

    role = user.role

    if (
        not role
        or not role.is_active
        or role.is_deleted
    ):
        return None, (
            jsonify({
                "success": False,
                "message": "User role is inactive or deleted"
            }),
            403
        )

    return user, None


def is_system_admin(user):

    return bool(
        user
        and user.role
        and user.role.is_system
        and user.role.name.strip().lower() == "admin"
        and user.role.is_active
        and not user.role.is_deleted
    )


def is_system_admin_role(role):

    return bool(
        role
        and role.is_system
        and role.name.strip().lower() == "admin"
    )


# --------------------------------------------------
# ROLE-BASED PERMISSIONS
# --------------------------------------------------

def get_role_permissions(role_id):

    pages = Page.query.filter_by(
        is_deleted=False
    ).order_by(Page.id.asc()).all()

    result = []

    for page in pages:

        permission = PagePermission.query.filter_by(
            page_id=page.id,
            role_id=role_id
        ).first()

        result.append({
            "page_id": page.id,
            "page_name": page.page_name,
            "page_key": page.page_key,

            "can_view": (
                permission.can_view is True
                if permission else False
            ),

            "can_add": (
                permission.can_add is True
                if permission else False
            ),

            "can_update": (
                permission.can_update is True
                if permission else False
            ),

            "can_delete": (
                permission.can_delete is True
                if permission else False
            )
        })

    return result


# --------------------------------------------------
# FRONTEND PERMISSION STRINGS
# --------------------------------------------------

def build_frontend_permission_strings(user):

    if is_system_admin(user):

        pages = Page.query.filter_by(
            is_deleted=False
        ).all()

        result = []

        for page in pages:

            for action in (
                "view",
                "add",
                "update",
                "delete"
            ):
                result.append(
                    f"{page.page_key}.{action}"
                )

        return add_legacy_permission_aliases(result)

    role_permissions = get_role_permissions(user.role_id)

    result = []

    action_mapping = {
        "view": "can_view",
        "add": "can_add",
        "update": "can_update",
        "delete": "can_delete"
    }

    for permission in role_permissions:

        page_key = permission["page_key"]

        for action, field in action_mapping.items():

            if permission[field] is True:

                result.append(
                    f"{page_key}.{action}"
                )

    return add_legacy_permission_aliases(result)


def add_legacy_permission_aliases(permissions):

    result = set(permissions)

    aliases = {
        "subjects": "subject",
        "exams": "exam"
    }

    for permission in list(result):

        parts = permission.split(".")

        if len(parts) != 2:
            continue

        page_key, action = parts

        if page_key in aliases:

            result.add(
                f"{aliases[page_key]}.{action}"
            )

        if action == "add":

            result.add(
                f"{page_key}.create"
            )

            if page_key in aliases:

                result.add(
                    f"{aliases[page_key]}.create"
                )

    return sorted(result)


# --------------------------------------------------
# VALIDATION
# --------------------------------------------------

def validate_permissions_payload(data):

    if not isinstance(data, dict):

        return None, "Request body must be a JSON object"

    permissions = data.get("permissions")

    if not isinstance(permissions, list):

        return None, "Permissions must be a list"

    seen_page_ids = set()

    for item in permissions:

        if not isinstance(item, dict):

            return None, "Each permission must be an object"

        page_id = item.get("page_id")

        if (
            not isinstance(page_id, int)
            or isinstance(page_id, bool)
            or page_id <= 0
        ):

            return None, "Valid page_id is required"

        if page_id in seen_page_ids:

            return None, f"Duplicate page_id: {page_id}"

        seen_page_ids.add(page_id)

        for field in PERMISSION_FIELDS:

            if field not in item:

                return None, (
                    f"{field} is required for page_id {page_id}"
                )

            if not isinstance(item[field], bool):

                return None, (
                    f"{field} must be true or false"
                )

    return permissions, None


# --------------------------------------------------
# GET LOGGED-IN USER PERMISSIONS
# --------------------------------------------------

@permission_bp.route("/me", methods=["GET"])
@jwt_required()
def get_my_permissions():

    current_user, error = get_current_active_user()

    if error:
        return error

    permissions = build_frontend_permission_strings(
        current_user
    )

    return jsonify({
        "success": True,
        "user_id": current_user.id,
        "role_id": current_user.role_id,
        "permissions": permissions
    }), 200


# --------------------------------------------------
# GET ROLE PERMISSIONS
# --------------------------------------------------

@permission_bp.route(
    "/role/<int:role_id>",
    methods=["GET"]
)
@permission_required("permissions", "view")
def get_role_permissions_route(role_id):

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:

        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    result = get_role_permissions(role.id)

    return jsonify({
        "success": True,
        "role_id": role.id,
        "role_name": role.name,
        "permissions": result
    }), 200


# --------------------------------------------------
# UPDATE ROLE PERMISSIONS
# --------------------------------------------------

@permission_bp.route(
    "/role/<int:role_id>",
    methods=["PUT"]
)
@permission_required("permissions", "update")
def set_role_permissions(role_id):

    role = Role.query.filter_by(
        id=role_id,
        is_deleted=False
    ).first()

    if not role:

        return jsonify({
            "success": False,
            "message": "Role not found"
        }), 404

    if is_system_admin_role(role):

        return jsonify({
            "success": False,
            "message": (
                "System Admin role permissions cannot be modified"
            )
        }), 403

    data = request.get_json(silent=True)

    if data is None:

        return jsonify({
            "success": False,
            "message": "Valid JSON body is required"
        }), 400

    permissions, validation_error = validate_permissions_payload(
        data
    )

    if validation_error:

        return jsonify({
            "success": False,
            "message": validation_error
        }), 400

    try:

        for item in permissions:

            page = Page.query.filter_by(
                id=item["page_id"],
                is_deleted=False
            ).first()

            if not page:

                db.session.rollback()

                return jsonify({
                    "success": False,
                    "message": (
                        f"Page {item['page_id']} not found"
                    )
                }), 404

            permission = PagePermission.query.filter_by(
                role_id=role.id,
                page_id=page.id
            ).first()

            if not permission:

                permission = PagePermission(
                    role_id=role.id,
                    page_id=page.id
                )

                db.session.add(permission)

            for field in PERMISSION_FIELDS:

                setattr(
                    permission,
                    field,
                    item[field]
                )

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Role permissions updated successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to update role permissions"
        }), 500
