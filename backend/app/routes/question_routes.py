
from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db
from app.models import Question, Exam, User
from app.utils.permission_checker import permission_required


question_bp = Blueprint(
    "question",
    __name__,
    url_prefix="/api/questions"
)


# --------------------------------------------------
# HELPERS
# --------------------------------------------------

def get_logged_in_user():

    from flask_jwt_extended import get_jwt_identity

    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None

    return User.query.filter_by(
        id=user_id,
        is_active=True,
        is_deleted=False
    ).first()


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


def get_question_data(question, show_answer=False):

    data = question.to_dict(
        include_answer=show_answer
    )

    data["question"] = question.question_text

    return data


def validate_question_data(data):

    question_text = data.get(
        "question_text",
        data.get("question")
    )

    required_fields = {
        "question_text": question_text,
        "option_a": data.get("option_a"),
        "option_b": data.get("option_b"),
        "option_c": data.get("option_c"),
        "option_d": data.get("option_d")
    }

    cleaned = {}

    for field, value in required_fields.items():

        if not isinstance(value, str) or not value.strip():
            return None, f"{field} is required"

        cleaned[field] = value.strip()

    correct_answer = data.get("correct_answer")

    if (
        not isinstance(correct_answer, str)
        or correct_answer.strip().upper() not in ["A", "B", "C", "D"]
    ):
        return None, "Correct answer must be A, B, C or D"

    cleaned["correct_answer"] = correct_answer.strip().upper()

    marks = data.get("marks", 1)

    if isinstance(marks, bool):
        return None, "Marks must be a valid positive integer"

    try:
        parsed_marks = int(marks)
    except (TypeError, ValueError):
        return None, "Marks must be a valid positive integer"

    if isinstance(marks, float) and not marks.is_integer():
        return None, "Marks must be a whole number"

    if isinstance(marks, str) and str(parsed_marks) != marks.strip():
        return None, "Marks must be a whole number"

    if parsed_marks <= 0:
        return None, "Marks must be greater than zero"

    cleaned["marks"] = parsed_marks

    return cleaned, None


def get_active_exam(exam_id):

    return Exam.query.filter_by(
        id=exam_id,
        is_deleted=False,
        is_active=True
    ).first()


def is_student(user):

    return bool(
        user.role
        and user.role.name.lower() == "student"
    )


# --------------------------------------------------
# GET QUESTIONS OF AN EXAM
# --------------------------------------------------

@question_bp.route(
    "/exam/<int:exam_id>",
    methods=["GET"]
)
@permission_required("exams", "view")
def get_exam_questions(exam_id):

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

    question_query = Question.query.filter_by(
        exam_id=exam.id,
        is_deleted=False
    )

    # Students can see only active questions.
    # Teachers and other authorized users can see both.
    if is_student(user):
        question_query = question_query.filter_by(
            is_active=True
        )

    questions = question_query.order_by(
        Question.id.asc()
    ).all()

    # Students must never receive correct answers.
    show_answer = not is_student(user)

    return jsonify({
        "success": True,
        "exam_id": exam.id,
        "exam_name": exam.exam_name,
        "exam_title": exam.exam_name,
        "questions": [
            get_question_data(question, show_answer)
            for question in questions
        ]
    }), 200


# --------------------------------------------------
# ADD QUESTION
# --------------------------------------------------

@question_bp.route(
    "/exam/<int:exam_id>",
    methods=["POST"]
)
@permission_required("questions", "add")
def add_question(exam_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    data, error = get_json_data()

    if error:
        return error

    exam = get_active_exam(exam_id)

    if not exam:
        return jsonify({
            "success": False,
            "message": "Active exam not found"
        }), 404

    cleaned_data, error = validate_question_data(data)

    if error:
        return jsonify({
            "success": False,
            "message": error
        }), 400

    existing_count = Question.query.filter_by(
        exam_id=exam.id,
        is_deleted=False
    ).count()

    if existing_count >= exam.total_questions:
        return jsonify({
            "success": False,
            "message": "Maximum question limit reached for this exam"
        }), 400

    existing_marks = db.session.query(
        db.func.coalesce(
            db.func.sum(Question.marks),
            0
        )
    ).filter_by(
        exam_id=exam.id,
        is_deleted=False
    ).scalar()

    if existing_marks + cleaned_data["marks"] > exam.total_marks:
        return jsonify({
            "success": False,
            "message": "Question marks exceed the exam total marks"
        }), 400

    try:

        question = Question(
            exam_id=exam.id,
            question_text=cleaned_data["question_text"],
            option_a=cleaned_data["option_a"],
            option_b=cleaned_data["option_b"],
            option_c=cleaned_data["option_c"],
            option_d=cleaned_data["option_d"],
            correct_answer=cleaned_data["correct_answer"],
            marks=cleaned_data["marks"]
        )

        db.session.add(question)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Question added successfully",
            "question": get_question_data(question, True)
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Question creation failed"
        }), 500


# --------------------------------------------------
# UPDATE QUESTION
# --------------------------------------------------

@question_bp.route(
    "/<int:question_id>",
    methods=["PUT"]
)
@permission_required("questions", "update")
def update_question(question_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    question = Question.query.filter_by(
        id=question_id,
        is_deleted=False
    ).first()

    if not question:
        return jsonify({
            "success": False,
            "message": "Question not found"
        }), 404

    exam = get_active_exam(question.exam_id)

    if not exam:
        return jsonify({
            "success": False,
            "message": "Active exam not found"
        }), 404

    data, error = get_json_data()

    if error:
        return error

    merged_data = {
        "question_text": question.question_text,
        "option_a": question.option_a,
        "option_b": question.option_b,
        "option_c": question.option_c,
        "option_d": question.option_d,
        "correct_answer": question.correct_answer,
        "marks": question.marks
    }

    if "question" in data:
        merged_data["question_text"] = data["question"]

    for field in [
        "question_text",
        "option_a",
        "option_b",
        "option_c",
        "option_d",
        "correct_answer",
        "marks"
    ]:
        if field in data:
            merged_data[field] = data[field]

    cleaned_data, error = validate_question_data(merged_data)

    if error:
        return jsonify({
            "success": False,
            "message": error
        }), 400

    existing_marks = db.session.query(
        db.func.coalesce(
            db.func.sum(Question.marks),
            0
        )
    ).filter(
        Question.exam_id == exam.id,
        Question.id != question.id,
        Question.is_deleted.is_(False)
    ).scalar()

    if existing_marks + cleaned_data["marks"] > exam.total_marks:
        return jsonify({
            "success": False,
            "message": "Question marks exceed the exam total marks"
        }), 400

    try:

        question.question_text = cleaned_data["question_text"]
        question.option_a = cleaned_data["option_a"]
        question.option_b = cleaned_data["option_b"]
        question.option_c = cleaned_data["option_c"]
        question.option_d = cleaned_data["option_d"]
        question.correct_answer = cleaned_data["correct_answer"]
        question.marks = cleaned_data["marks"]

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Question updated successfully",
            "question": get_question_data(question, True)
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Question update failed"
        }), 500


# --------------------------------------------------
# ACTIVATE / DEACTIVATE QUESTION
# --------------------------------------------------

@question_bp.route(
    "/<int:question_id>/status",
    methods=["PATCH"]
)
@permission_required("questions", "update")
def update_question_status(question_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    question = Question.query.filter_by(
        id=question_id,
        is_deleted=False
    ).first()

    if not question:
        return jsonify({
            "success": False,
            "message": "Question not found"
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

        question.is_active = is_active

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Question status updated successfully",
            "question": get_question_data(question, not is_student(user))
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Question status update failed"
        }), 500


# --------------------------------------------------
# DELETE QUESTION (SOFT DELETE)
# --------------------------------------------------

@question_bp.route(
    "/<int:question_id>",
    methods=["DELETE"]
)
@permission_required("questions", "delete")
def delete_question(question_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    question = Question.query.filter_by(
        id=question_id,
        is_deleted=False
    ).first()

    if not question:
        return jsonify({
            "success": False,
            "message": "Question not found"
        }), 404

    try:

        question.is_deleted = True
        question.is_active = False

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Question deleted successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Question deletion failed"
        }), 500
