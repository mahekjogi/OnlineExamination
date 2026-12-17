
from flask import Blueprint, request, jsonify
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db
from app.models import Subject
from app.utils.permission_checker import permission_required


subject_bp = Blueprint(
    "subject",
    __name__,
    url_prefix="/api/subjects"
)


# --------------------------------------------------
# HELPER
# --------------------------------------------------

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


# --------------------------------------------------
# GET DELETED SUBJECTS
# --------------------------------------------------

@subject_bp.route("/deleted", methods=["GET"])
@permission_required("subjects", "view")
def get_deleted_subjects():

    subjects = Subject.query.filter_by(
        is_deleted=True
    ).order_by(Subject.id.asc()).all()

    return jsonify({
        "success": True,
        "subjects": [
            subject.to_dict()
            for subject in subjects
        ]
    }), 200


# --------------------------------------------------
# RESTORE DELETED SUBJECT
# --------------------------------------------------

@subject_bp.route(
    "/<int:subject_id>/restore",
    methods=["PATCH"]
)
@permission_required("subjects", "update")
def restore_subject(subject_id):

    subject = Subject.query.filter_by(
        id=subject_id,
        is_deleted=True
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Deleted subject not found"
        }), 404

    existing_subject = Subject.query.filter(
        func.lower(Subject.subject_name)
        == subject.subject_name.lower(),
        Subject.is_deleted.is_(False),
        Subject.id != subject.id
    ).first()

    if existing_subject:
        return jsonify({
            "success": False,
            "message": "Another active subject with this name already exists"
        }), 409

    try:
        subject.is_deleted = False
        subject.is_active = True

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Subject restored successfully",
            "subject": subject.to_dict()
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Subject restoration failed"
        }), 500


# --------------------------------------------------
# GET ALL SUBJECTS
# --------------------------------------------------

@subject_bp.route("/", methods=["GET"])
@permission_required("subjects", "view")
def get_subjects():

    subjects = Subject.query.filter_by(
        is_deleted=False
    ).order_by(Subject.id.asc()).all()

    return jsonify({
        "success": True,
        "subjects": [
            subject.to_dict()
            for subject in subjects
        ]
    }), 200


# --------------------------------------------------
# GET SINGLE SUBJECT
# --------------------------------------------------

@subject_bp.route("/<int:subject_id>", methods=["GET"])
@permission_required("subjects", "view")
def get_subject(subject_id):

    subject = Subject.query.filter_by(
        id=subject_id,
        is_deleted=False
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Subject not found"
        }), 404

    return jsonify({
        "success": True,
        "subject": subject.to_dict()
    }), 200


# --------------------------------------------------
# CREATE SUBJECT
# --------------------------------------------------

@subject_bp.route("/", methods=["POST"])
@permission_required("subjects", "add")
def create_subject():

    data, error = get_json_data()

    if error:
        return error

    subject_name = data.get("subject_name")
    description = data.get("description")

    if not isinstance(subject_name, str) or not subject_name.strip():
        return jsonify({
            "success": False,
            "message": "Valid subject name is required"
        }), 400

    subject_name = subject_name.strip()

    if len(subject_name) > 150:
        return jsonify({
            "success": False,
            "message": "Subject name is too long"
        }), 400

    if description is not None and not isinstance(description, str):
        return jsonify({
            "success": False,
            "message": "Description must be a string or null"
        }), 400

    existing_subject = Subject.query.filter(
        func.lower(Subject.subject_name) == subject_name.lower(),
        Subject.is_deleted.is_(False)
    ).first()

    if existing_subject:
        return jsonify({
            "success": False,
            "message": "Subject already exists"
        }), 409

    try:
        subject = Subject(
            subject_name=subject_name,
            description=description.strip() if description else None
        )

        db.session.add(subject)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Subject created successfully",
            "subject": subject.to_dict()
        }), 201

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Subject creation failed"
        }), 500


# --------------------------------------------------
# UPDATE SUBJECT
# --------------------------------------------------

@subject_bp.route("/<int:subject_id>", methods=["PUT"])
@permission_required("subjects", "update")
def update_subject(subject_id):

    subject = Subject.query.filter_by(
        id=subject_id,
        is_deleted=False
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Subject not found"
        }), 404

    data, error = get_json_data()

    if error:
        return error

    if not data:
        return jsonify({
            "success": False,
            "message": "At least one field is required"
        }), 400

    if "subject_name" in data:

        subject_name = data["subject_name"]

        if not isinstance(subject_name, str) or not subject_name.strip():
            return jsonify({
                "success": False,
                "message": "Valid subject name is required"
            }), 400

        subject_name = subject_name.strip()

        if len(subject_name) > 150:
            return jsonify({
                "success": False,
                "message": "Subject name is too long"
            }), 400

        existing_subject = Subject.query.filter(
            func.lower(Subject.subject_name) == subject_name.lower(),
            Subject.id != subject.id,
            Subject.is_deleted.is_(False)
        ).first()

        if existing_subject:
            return jsonify({
                "success": False,
                "message": "Subject already exists"
            }), 409

        subject.subject_name = subject_name

    if "description" in data:

        description = data["description"]

        if description is not None and not isinstance(description, str):
            return jsonify({
                "success": False,
                "message": "Description must be a string or null"
            }), 400

        subject.description = description.strip() if description else None

    try:
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Subject updated successfully",
            "subject": subject.to_dict()
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Subject update failed"
        }), 500


# --------------------------------------------------
# ACTIVATE / DEACTIVATE SUBJECT
# --------------------------------------------------

@subject_bp.route(
    "/<int:subject_id>/status",
    methods=["PATCH"]
)
@permission_required("subjects", "update")
def update_subject_status(subject_id):

    subject = Subject.query.filter_by(
        id=subject_id,
        is_deleted=False
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Subject not found"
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
        subject.is_active = is_active
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Subject status updated successfully",
            "subject": subject.to_dict()
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Subject status update failed"
        }), 500


# --------------------------------------------------
# DELETE SUBJECT (SOFT DELETE)
# --------------------------------------------------

@subject_bp.route("/<int:subject_id>", methods=["DELETE"])
@permission_required("subjects", "delete")
def delete_subject(subject_id):

    subject = Subject.query.filter_by(
        id=subject_id,
        is_deleted=False
    ).first()

    if not subject:
        return jsonify({
            "success": False,
            "message": "Subject not found"
        }), 404

    try:
        subject.is_deleted = True
        subject.is_active = False

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Subject deleted successfully"
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Subject deletion failed"
        }), 500
