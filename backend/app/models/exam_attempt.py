
from datetime import datetime
from app.extensions import db


class ExamAttempt(db.Model):
    __tablename__ = "exam_attempts"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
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

    answers = db.Column(
        db.JSON,
        nullable=True
    )

    started_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    submitted_at = db.Column(
        db.DateTime,
        nullable=True
    )

    status = db.Column(
        db.String(20),
        default="in_progress",
        nullable=False
    )

    user = db.relationship(
        "User",
        backref="exam_attempts"
    )

    exam = db.relationship(
        "Exam",
        backref="exam_attempts"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "exam_id": self.exam_id,
            "answers": self.answers,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "status": self.status
        }

    def __repr__(self):
        return f"<ExamAttempt {self.id}>"
