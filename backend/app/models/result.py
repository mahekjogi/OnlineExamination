
from datetime import datetime
from app.extensions import db


class Result(db.Model):
    __tablename__ = "results"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
    )

    attempt_id = db.Column(
        db.Integer,
        db.ForeignKey("exam_attempts.id"),
        unique=True,
        nullable=False
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    exam_id = db.Column(
        db.Integer,
        db.ForeignKey("exams.id"),
        nullable=False
    )

    total_marks = db.Column(
        db.Integer,
        nullable=False
    )

    obtained_marks = db.Column(
        db.Integer,
        nullable=False
    )

    percentage = db.Column(
        db.Float,
        nullable=False
    )

    is_passed = db.Column(
        db.Boolean,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    attempt = db.relationship(
        "ExamAttempt",
        backref="result"
    )

    user = db.relationship(
        "User",
        backref="results"
    )

    exam = db.relationship(
        "Exam",
        backref="results"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "attempt_id": self.attempt_id,
            "user_id": self.user_id,
            "exam_id": self.exam_id,
            "total_marks": self.total_marks,
            "obtained_marks": self.obtained_marks,
            "percentage": self.percentage,
            "is_passed": self.is_passed,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

    def __repr__(self):
        return f"<Result {self.id}>"
