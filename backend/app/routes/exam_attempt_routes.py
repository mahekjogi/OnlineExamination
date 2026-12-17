
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db
from app.models import ExamAttempt, Exam, Question, User, Result

exam_attempt_bp = Blueprint(
    "exam_attempt",
    __name__,
    url_prefix="/api/exam-attempts"
)

# HELPERS

def get_logged_in_user():

    try:
        user_id = int(get_jwt_identity())
    except (TypeError, ValueError):
        return None

    return User.query.filter_by(
        id=user_id,
        is_deleted=False,
        is_active=True
    ).first()


def is_student(user):

    return bool(
        user.role
        and user.role.name.lower() == "student"
    )

def get_active_questions(exam_id):

    return Question.query.filter_by(
        exam_id=exam_id,
        is_deleted=False,
        is_active=True
    ).order_by(
        Question.id.asc()
    ).all()

def validate_exam_configuration(exam, questions):

    if not questions:
        return "No active questions available for this exam"

    if len(questions) != exam.total_questions:
        return "Exam question count does not match configured total_questions"

    actual_marks = sum(
        question.marks for question in questions
    )

    if actual_marks != exam.total_marks:
        return "Question marks do not match configured exam total_marks"

    if exam.duration_minutes <= 0:
        return "Invalid exam duration"

    if exam.total_marks <= 0:
        return "Invalid exam total marks"

    if not 0 <= exam.passing_marks <= exam.total_marks:
        return "Invalid exam passing marks"

    return None

def validate_answers(answers, questions):

    if not isinstance(answers, dict):
        return None, "Answers must be an object"

    question_map = {
        str(question.id): question
        for question in questions
    }

    clean_answers = {}

    for question_id, answer in answers.items():

        question_id = str(question_id)

        if question_id not in question_map:
            return None, "Invalid question ID"

        if not isinstance(answer, str):
            return None, "Invalid answer format"

        answer = answer.strip().upper()

        if answer not in ["A", "B", "C", "D"]:
            return None, "Answer must be A, B, C or D"

        clean_answers[question_id] = answer

    return clean_answers, None

def get_expiry_time(attempt, exam):

    if not attempt.started_at:
        return None

    return attempt.started_at + timedelta(
        minutes=exam.duration_minutes
    )

def finalize_attempt(attempt, exam, questions, answers=None):

    existing_result = Result.query.filter_by(
        attempt_id=attempt.id
    ).first()

    if existing_result:
        attempt.status = "submitted"
        return existing_result

    if answers is None:
        answers = attempt.answers or {}

    clean_answers, error = validate_answers(
        answers,
        questions
    )

    if error:
        raise ValueError(error)

    question_map = {
        str(question.id): question
        for question in questions
    }

    obtained_marks = 0

    for question_id, answer in clean_answers.items():

        question = question_map[question_id]

        if answer == question.correct_answer.strip().upper():
            obtained_marks += question.marks

    total_marks = exam.total_marks

    percentage = round(
        (obtained_marks / total_marks) * 100,
        2
    )

    is_passed = (
        obtained_marks >= exam.passing_marks
    )

    attempt.answers = clean_answers
    attempt.status = "submitted"

    if not attempt.submitted_at:
        attempt.submitted_at = datetime.utcnow()

    result = Result(
        attempt_id=attempt.id,
        user_id=attempt.user_id,
        exam_id=exam.id,
        total_marks=total_marks,
        obtained_marks=obtained_marks,
        percentage=percentage,
        is_passed=is_passed
    )

    db.session.add(result)

    return result


def commit_attempt():

    db.session.commit()

# START EXAM

@exam_attempt_bp.route(
    "/start/<int:exam_id>",
    methods=["POST"]
)
@jwt_required()
def start_exam(exam_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    if not is_student(user):
        return jsonify({
            "success": False,
            "message": "Only Students can start exams"
        }), 403

    exam = Exam.query.filter_by(
        id=exam_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found or inactive"
        }), 404

    questions = get_active_questions(exam.id)

    configuration_error = validate_exam_configuration(
        exam,
        questions
    )

    if configuration_error:
        return jsonify({
            "success": False,
            "message": configuration_error
        }), 400

    existing_attempt = ExamAttempt.query.filter_by(
        user_id=user.id,
        exam_id=exam.id,
        status="in_progress"
    ).first()

    if existing_attempt:

        expiry_time = get_expiry_time(
            existing_attempt,
            exam
        )

        if not expiry_time:

            return jsonify({
                "success": False,
                "message": "Invalid exam start time"
            }), 400

        if datetime.utcnow() >= expiry_time:

            try:

                result = finalize_attempt(
                    existing_attempt,
                    exam,
                    questions
                )

                commit_attempt()

                return jsonify({
                    "success": False,
                    "message": "Your exam time has expired",
                    "attempt": existing_attempt.to_dict(),
                    "result": result.to_dict()
                }), 409

            except (SQLAlchemyError, ValueError):

                db.session.rollback()

                return jsonify({
                    "success": False,
                    "message": "Unable to finalize expired exam"
                }), 500

        attempt = existing_attempt

    else:

        try:

            attempt = ExamAttempt(
                user_id=user.id,
                exam_id=exam.id,
                answers={},
                status="in_progress"
            )

            db.session.add(attempt)
            db.session.commit()

        except SQLAlchemyError:

            db.session.rollback()

            return jsonify({
                "success": False,
                "message": "Unable to start exam"
            }), 500

    return jsonify({
        "success": True,
        "message": "Exam started successfully",
        "attempt": attempt.to_dict(),
        "exam": {
            "id": exam.id,
            "exam_name": exam.exam_name,
            "duration_minutes": exam.duration_minutes,
            "total_questions": exam.total_questions,
            "total_marks": exam.total_marks,
            "passing_marks": exam.passing_marks
        },
        "questions": [
            question.to_dict(include_answer=False)
            for question in questions
        ]
    }), 200

# SAVE ANSWERS

@exam_attempt_bp.route(
    "/save/<int:attempt_id>",
    methods=["POST"]
)
@jwt_required()
def save_answers(attempt_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    if not is_student(user):
        return jsonify({
            "success": False,
            "message": "Only Students can save exam answers"
        }), 403

    attempt = ExamAttempt.query.filter_by(
        id=attempt_id,
        user_id=user.id,
        status="in_progress"
    ).first()

    if not attempt:
        return jsonify({
            "success": False,
            "message": "Active exam attempt not found"
        }), 404

    exam = Exam.query.filter_by(
        id=attempt.exam_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found or inactive"
        }), 404

    questions = get_active_questions(exam.id)

    configuration_error = validate_exam_configuration(
        exam,
        questions
    )

    if configuration_error:
        return jsonify({
            "success": False,
            "message": configuration_error
        }), 400

    expiry_time = get_expiry_time(attempt, exam)

    if not expiry_time:
        return jsonify({
            "success": False,
            "message": "Invalid exam start time"
        }), 400

    if datetime.utcnow() >= expiry_time:

        try:

            result = finalize_attempt(
                attempt,
                exam,
                questions
            )

            commit_attempt()

            return jsonify({
                "success": False,
                "message": "Exam time has expired",
                "attempt": attempt.to_dict(),
                "result": result.to_dict()
            }), 409

        except (SQLAlchemyError, ValueError):

            db.session.rollback()

            return jsonify({
                "success": False,
                "message": "Unable to finalize expired exam"
            }), 500

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Valid JSON object is required"
        }), 400

    clean_answers, error = validate_answers(
        data.get("answers"),
        questions
    )

    if error:
        return jsonify({
            "success": False,
            "message": error
        }), 400

    try:

        attempt.answers = clean_answers

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Answers saved successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Unable to save answers"
        }), 500

# SUBMIT EXAM AND GENERATE RESULT

@exam_attempt_bp.route(
    "/submit/<int:attempt_id>",
    methods=["POST"]
)
@jwt_required()
def submit_exam(attempt_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    if not is_student(user):
        return jsonify({
            "success": False,
            "message": "Only Students can submit exams"
        }), 403

    attempt = ExamAttempt.query.filter_by(
        id=attempt_id,
        user_id=user.id
    ).first()

    if not attempt:
        return jsonify({
            "success": False,
            "message": "Exam attempt not found"
        }), 404

    # If already submitted, return the existing result.
    if attempt.status == "submitted":

        result = Result.query.filter_by(
            attempt_id=attempt.id
        ).first()

        if not result:
            return jsonify({
                "success": False,
                "message": "Result not found for submitted attempt"
            }), 404

        return jsonify({
            "success": True,
            "message": "Exam was already submitted",
            "attempt": attempt.to_dict(),
            "result": result.to_dict()
        }), 200

    if attempt.status != "in_progress":
        return jsonify({
            "success": False,
            "message": "Invalid exam attempt status"
        }), 400

    exam = Exam.query.filter_by(
        id=attempt.exam_id,
        is_deleted=False,
        is_active=True
    ).first()

    if not exam:
        return jsonify({
            "success": False,
            "message": "Exam not found or inactive"
        }), 404

    if not attempt.started_at:
        return jsonify({
            "success": False,
            "message": "Invalid exam start time"
        }), 400

    questions = get_active_questions(exam.id)

    configuration_error = validate_exam_configuration(
        exam,
        questions
    )

    if configuration_error:
        return jsonify({
            "success": False,
            "message": configuration_error
        }), 400

    expiry_time = get_expiry_time(attempt, exam)

    current_time = datetime.utcnow()

    data = request.get_json(silent=True) or {}

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "message": "Valid JSON object is required"
        }), 400

    # Before expiry, accept the latest answers from the frontend.
    # After expiry, only use answers already saved in the database.
    if current_time < expiry_time:

        clean_answers, error = validate_answers(
            data.get("answers"),
            questions
        )

        if error:
            return jsonify({
                "success": False,
                "message": error
            }), 400

    else:

        clean_answers, error = validate_answers(
            attempt.answers or {},
            questions
        )

        if error:
            return jsonify({
                "success": False,
                "message": error
            }), 400

    try:

        result = finalize_attempt(
            attempt,
            exam,
            questions,
            clean_answers
        )

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam submitted successfully",
            "attempt": attempt.to_dict(),
            "result": result.to_dict()
        }), 200

    except (SQLAlchemyError, ValueError):

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Exam submission failed"
        }), 500

# GET MY EXAM ATTEMPTS

@exam_attempt_bp.route(
    "/my-attempts",
    methods=["GET"]
)
@jwt_required()
def get_my_attempts():

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    attempts = ExamAttempt.query.filter_by(
        user_id=user.id
    ).order_by(
        ExamAttempt.id.desc()
    ).all()

    return jsonify({
        "success": True,
        "total": len(attempts),
        "attempts": [
            attempt.to_dict()
            for attempt in attempts
        ]
    }), 200

# GET SINGLE MY EXAM ATTEMPT

@exam_attempt_bp.route(
    "/<int:attempt_id>",
    methods=["GET"]
)
@jwt_required()
def get_my_attempt(attempt_id):

    user = get_logged_in_user()

    if not user:
        return jsonify({
            "success": False,
            "message": "User not found or inactive"
        }), 401

    attempt = ExamAttempt.query.filter_by(
        id=attempt_id,
        user_id=user.id
    ).first()

    if not attempt:
        return jsonify({
            "success": False,
            "message": "Exam attempt not found"
        }), 404

    return jsonify({
        "success": True,
        "attempt": attempt.to_dict()
    }), 200
