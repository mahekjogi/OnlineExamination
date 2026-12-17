
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import Result, User
from app.utils.permission_checker import permission_required


result_bp = Blueprint(
    "result",
    __name__,
    url_prefix="/api/results"
)


def get_logged_in_user():

    user_id = int(get_jwt_identity())

    return User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()


# GET ALL RESULTS
@result_bp.route("/", methods=["GET"])
@permission_required("results", "view")
def get_all_results():

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    query = Result.query

    # Students can only see their own results.
    if user.role and user.role.name.lower() == "student":
        query = query.filter_by(user_id=user.id)

    results = query.order_by(
        Result.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "total": len(results),
        "results": [
            result.to_dict()
            for result in results
        ]
    }), 200


# GET MY RESULTS
@result_bp.route("/my-results", methods=["GET"])
@jwt_required()
def get_my_results():

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    results = Result.query.filter_by(
        user_id=user.id
    ).order_by(
        Result.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "total": len(results),
        "results": [
            result.to_dict()
            for result in results
        ]
    }), 200


# GET SINGLE RESULT
@result_bp.route("/<int:result_id>", methods=["GET"])
@permission_required("results", "view")
def get_result(result_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    result = Result.query.get(result_id)

    if not result:
        return jsonify({
            "success": False,
            "message": "Result not found"
        }), 404

    # Students can only view their own result.
    if (
        user.role
        and user.role.name.lower() == "student"
        and result.user_id != user.id
    ):
        return jsonify({
            "success": False,
            "message": "You are not allowed to view this result"
        }), 403

    return jsonify({
        "success": True,
        "result": result.to_dict()
    }), 200
