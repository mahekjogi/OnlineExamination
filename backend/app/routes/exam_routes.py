
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError
from flask_jwt_extended import get_jwt_identity

from app.extensions import db
from app.models import Exam, Subject, User
from app.utils.permission_checker import permission_required

exam_bp = Blueprint(
    "exam",
    __name__,
    url_prefix="/api/exams"
)

# HELPERS

def get_logged_in_user():

    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None

    return User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()

def is_student(user):

    return bool(
        user
        and user.role
        and user.role.name.lower() == "student"
    )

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

def validate_integer(value, field_name):

    if isinstance(value, bool):
        return None, f"{field_name} must be a valid integer"

    try:
        converted = int(value)
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid integer"

    if isinstance(value, float) and not value.is_integer():
        return None, f"{field_name} must be a whole number"

    if isinstance(value, str) and str(converted) != value.strip():
        return None, f"{field_name} must be a whole number"

    return converted, None

def validate_exam_values(
    total_questions,
    total_marks,
    passing_marks,
    duration_minutes
):

    if total_questions <= 0:
        return "Total questions must be greater than zero"

    if total_marks <= 0:
        return "Total marks must be greater than zero"

    if passing_marks < 0 or passing_marks > total_marks:
        return "Passing marks must be between zero and total marks"

    if duration_minutes <= 0:
        return "Duration must be greater than zero"

    return None

def get_active_subject(subject_id):

    return Subject.query.filter_by(
        id=subject_id,
        is_deleted=False
    ).first()

# GET DELETED EXAMS

@exam_bp.route("/deleted", methods=["GET"])
@permission_required("exams", "view")
def get_deleted_exams():

    exams = Exam.query.filter_by(
        is_deleted=True
    ).order_by(Exam.id.asc()).all()

    return jsonify({
        "success": True,
        "exams": [
            exam.to_dict()
            for exam in exams
        ]
    }), 200

# RESTORE DELETED EXAM

@exam_bp.route(
    "/<int:exam_id>/restore",
    methods=["PATCH"]
)
@permission_required("exams", "update")
def restore_exam(exam_id):

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=True
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Deleted exam not found"
        }), 404

    subject = Subject.query.filter_by(
        id=exam.subject_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Exam cannot be restored because its subject is deleted or inactive"
        }), 409

    try:

        exam.is_deleted = False
        exam.is_active = True

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam restored successfully",
            "exam": exam.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam restoration failed"
        }), 500

# GET ALL EXAMS

@exam_bp.route("/", methods=["GET"])
@permission_required("exams", "view")
def get_exams():

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    query = Exam.query.filter_by(
        is_deleted=False
    )

    if is_student(user):
        query = query.filter_by(
            is_active=True
        )

    exams = query.order_by(
        Exam.id.asc()
    ).all()

    return jsonify({
        "success": True,
        "exams": [
            exam.to_dict()
            for exam in exams
        ]
    }), 200

# GET SINGLE EXAM

@exam_bp.route("/<int:exam_id>", methods=["GET"])
@permission_required("exams", "view")
def get_exam(exam_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=False
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found"
        }), 404

    if is_student(user) and not exam.is_active:
        return jsonify({
            "success": False,
            "message": "This exam is not available"
        }), 403

    return jsonify({
        "success": True,
        "exam": exam.to_dict()
    }), 200

# CREATE EXAM

@exam_bp.route("/", methods=["POST"])
@permission_required("exams", "add")
def create_exam():

    data, error = get_json_data()

    if error:
        return error

    exam_name = data.get("exam_name")
    description = data.get("description")

    if not isinstance(exam_name, str) or not exam_name.strip():
        return jsonify({
            "success": False,
            "message": "Valid exam name is required"
        }), 400

    exam_name = exam_name.strip()

    if len(exam_name) > 150:
        return jsonify({
            "success": False,
            "message": "Exam name cannot exceed 150 characters"
        }), 400

    if description is not None and not isinstance(description, str):
        return jsonify({
            "success": False,
            "message": "Description must be a string or null"
        }), 400

    numeric_fields = [
        "total_questions",
        "total_marks",
        "passing_marks",
        "duration_minutes",
        "subject_id"
    ]

    values = {}

    for field in numeric_fields:

        value, error_message = validate_integer(
            data.get(field),
            field
        )

        if error_message:
            return jsonify({
                "success": False,
                "message": error_message
            }), 400

        values[field] = value

    validation_error = validate_exam_values(
        values["total_questions"],
        values["total_marks"],
        values["passing_marks"],
        values["duration_minutes"]
    )

    if validation_error:
        return jsonify({
            "success": False,
            "message": validation_error
        }), 400

    if values["subject_id"] <= 0:
        return jsonify({
            "success": False,
            "message": "Invalid subject ID"
        }), 400

    subject = get_active_subject(values["subject_id"])

    if not subject:
        return jsonify({
            "success": False,
            "message": "Subject not found or deleted"
        }), 404

    try:

        exam = Exam(
            exam_name=exam_name,
            description=description.strip() if description else None,
            subject_id=subject.id,
            total_questions=values["total_questions"],
            total_marks=values["total_marks"],
            passing_marks=values["passing_marks"],
            duration_minutes=values["duration_minutes"]
        )

        db.session.add(exam)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam created successfully",
            "exam": exam.to_dict()
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam creation failed"
        }), 500

# UPDATE EXAM

@exam_bp.route("/<int:exam_id>", methods=["PUT"])
@permission_required("exams", "update")
def update_exam(exam_id):

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=False
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found"
        }), 404

    data, error = get_json_data()

    if error:
        return error

    if not data:
        return jsonify({
            "success": False,
            "message": "At least one field is required"
        }), 400

    if "exam_name" in data:

        exam_name = data["exam_name"]

        if not isinstance(exam_name, str) or not exam_name.strip():
            return jsonify({
                "success": False,
                "message": "Valid exam name is required"
            }), 400

        exam_name = exam_name.strip()

        if len(exam_name) > 150:
            return jsonify({
                "success": False,
                "message": "Exam name cannot exceed 150 characters"
            }), 400

        exam.exam_name = exam_name

    if "description" in data:

        description = data["description"]

        if description is not None and not isinstance(description, str):
            return jsonify({
                "success": False,
                "message": "Description must be a string or null"
            }), 400

        exam.description = (
            description.strip()
            if description
            else None
        )

    if "subject_id" in data:

        subject_id, error_message = validate_integer(
            data["subject_id"],
            "subject_id"
        )

        if error_message or subject_id <= 0:
            return jsonify({
                "success": False,
                "message": error_message or "Invalid subject ID"
            }), 400

        subject = get_active_subject(subject_id)

        if not subject:
            return jsonify({
                "success": False,
                "message": "Subject not found or deleted"
            }), 404

        exam.subject_id = subject.id

    numeric_fields = [
        "total_questions",
        "total_marks",
        "passing_marks",
        "duration_minutes"
    ]

    for field in numeric_fields:

        if field in data:

            value, error_message = validate_integer(
                data[field],
                field
            )

            if error_message:
                return jsonify({
                    "success": False,
                    "message": error_message
                }), 400

            setattr(exam, field, value)

    if "is_active" in data:

        if not isinstance(data["is_active"], bool):
            return jsonify({
                "success": False,
                "message": "is_active must be true or false"
            }), 400

        exam.is_active = data["is_active"]

    validation_error = validate_exam_values(
        exam.total_questions,
        exam.total_marks,
        exam.passing_marks,
        exam.duration_minutes
    )

    if validation_error:
        return jsonify({
            "success": False,
            "message": validation_error
        }), 400

    try:

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam updated successfully",
            "exam": exam.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam update failed"
        }), 500

# ACTIVATE / DEACTIVATE EXAM

@exam_bp.route(
    "/<int:exam_id>/status",
    methods=["PATCH"]
)
@permission_required("exams", "update")
def update_exam_status(exam_id):

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=False
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found"
        }), 404

    data, error = get_json_data()

    if error:
        return error

    is_active = data.get("is_active")

    if not isinstance(is_active, bool):
        return jsonify({
            "success": False,
            "message": "is_active must be true or false"
        }), 400

    try:

        exam.is_active = is_active

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam status updated successfully",
            "exam": exam.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam status update failed"
        }), 500

# DELETE EXAM (SOFT DELETE)

@exam_bp.route("/<int:exam_id>", methods=["DELETE"])
@permission_required("exams", "delete")
def delete_exam(exam_id):

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=False
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found"
        }), 404

    try:

        exam.is_deleted = True
        exam.is_active = False

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam deleted successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam deletion failed"
        }), 500
