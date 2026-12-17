
from datetime import datetime
from app.extensions import db


class Exam(db.Model):
    __tablename__ = "exams"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
    )

    exam_name = db.Column(
        db.String(150),
        nullable=False
    )

    description = db.Column(
        db.Text,
        nullable=True
    )

    subject_id = db.Column(
        db.Integer,
        db.ForeignKey("subjects.id"),
        nullable=False
    )

    total_questions = db.Column(
        db.Integer,
        nullable=False
    )

    total_marks = db.Column(
        db.Integer,
        nullable=False
    )

    passing_marks = db.Column(
        db.Integer,
        nullable=False
    )

    duration_minutes = db.Column(
        db.Integer,
        nullable=False
    )

    is_active = db.Column(
        db.Boolean,
        default=True,
        nullable=False
    )

    is_deleted = db.Column(
        db.Boolean,
        default=False,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    subject = db.relationship(
        "Subject",
        backref="exams"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "exam_name": self.exam_name,
            "description": self.description,
            "subject_id": self.subject_id,
            "subject_name": self.subject.subject_name if self.subject else None,
            "total_questions": self.total_questions,
            "total_marks": self.total_marks,
            "passing_marks": self.passing_marks,
            "duration_minutes": self.duration_minutes,
            "is_active": self.is_active,
            "is_deleted": self.is_deleted,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<Exam {self.exam_name}>"
