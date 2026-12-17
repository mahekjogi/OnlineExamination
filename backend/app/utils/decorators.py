
from functools import wraps
from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.user import User
from app.models.permission import Permission
from app.models.role_permission import RolePermission

# @jwt_required() checks whether the user is logged in with a valid JWT.
def permission_required(permission_name):

    def decorator(func):

        @wraps(func)
        @jwt_required()
        def wrapper(*args, **kwargs):

            # Get logged-in user ID
            user_id = get_jwt_identity()

            # Find user in database
            user = User.query.get(int(user_id))

            if user is None:
                return jsonify({
                    "message": "User not found"
                }), 404

            # Check user permission
            permission = Permission.query.join(
                RolePermission
            ).filter(
                RolePermission.role_id == user.role_id,
                Permission.name == permission_name
            ).first()

            # If permission not found
            if permission is None:
                return jsonify({
                    "message": "Permission denied"
                }), 403

            # Allow access
            return func(*args, **kwargs)

        return wrapper
#  The code checks whether the user's role has the requested permission.
#  If permission exists, the API executes. Otherwise, it returns 403 Forbidden.
    return decorator
