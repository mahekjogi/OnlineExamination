
from flask import Blueprint, jsonify

from app.models import (
    User,
    Role,
    Page,
    Subject,
    Exam,
    Question,
    ExamAttempt,
    Result
)

from app.utils.permission_checker import permission_required


dashboard_bp = Blueprint(
    "dashboard",
    __name__,
    url_prefix="/api/dashboard"
)


# GET DASHBOARD STATISTICS
@dashboard_bp.route("/stats", methods=["GET"])
@permission_required("dashboard", "view")
def get_dashboard_stats():

    total_users = User.query.filter_by(
        is_deleted=False
    ).count()

    active_users = User.query.filter_by(
        is_deleted=False,
        is_active=True
    ).count()

    total_roles = Role.query.filter_by(
        is_deleted=False
    ).count()

    total_pages = Page.query.filter_by(
        is_deleted=False
    ).count()

    total_subjects = Subject.query.filter_by(
        is_deleted=False
    ).count()

    total_exams = Exam.query.filter_by(
        is_deleted=False
    ).count()

    active_exams = Exam.query.filter_by(
        is_deleted=False,
        is_active=True
    ).count()

    total_questions = Question.query.filter_by(
        is_deleted=False
    ).count()

    total_attempts = ExamAttempt.query.count()

    total_results = Result.query.count()

    return jsonify({
        "success": True,
        "message": "Dashboard statistics fetched successfully",
        "stats": {
            "total_users": total_users,
            "active_users": active_users,
            "total_roles": total_roles,
            "total_pages": total_pages,
            "total_subjects": total_subjects,
            "total_exams": total_exams,
            "active_exams": active_exams,
            "total_questions": total_questions,
            "total_attempts": total_attempts,
            "total_results": total_results
        }
    }), 200
