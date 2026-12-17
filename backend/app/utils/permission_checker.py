
from functools import wraps

from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import User, Page, PagePermission


def permission_required(page_key, action):

    allowed_actions = {
        "view": "can_view",
        "add": "can_add",
        "update": "can_update",
        "delete": "can_delete"
    }

    if action not in allowed_actions:
        raise ValueError(f"Invalid permission action: {action}")

    permission_column = allowed_actions[action]

    def decorator(func):

        @wraps(func)
        @jwt_required()
        def wrapper(*args, **kwargs):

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
                is_active=True,
                is_deleted=False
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

            if (
                role.is_system
                and role.name.strip().lower() == "admin"
            ):
                return func(*args, **kwargs)

            page = Page.query.filter_by(
                page_key=page_key,
                is_deleted=False
            ).first()

            if not page:
                return jsonify({
                    "success": False,
                    "message": "Page not found"
                }), 404

            role_permission = PagePermission.query.filter_by(
                page_id=page.id,
                role_id=user.role_id
            ).first()

            if not role_permission:
                return jsonify({
                    "success": False,
                    "message": "Permission denied"
                }), 403

            role_value = getattr(
                role_permission,
                permission_column
            )

            if role_value is True:
                return func(*args, **kwargs)

            return jsonify({
                "success": False,
                "message": "You do not have permission to perform this action"
            }), 403

        return wrapper

    return decorator
