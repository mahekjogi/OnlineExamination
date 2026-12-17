
from datetime import datetime

from sqlalchemy.orm import validates

from app.extensions import db
from app.utils.validation import validate_fullname, validate_email


class User(db.Model):

    __tablename__ = "users"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
    )

    fullname = db.Column(
        db.String(100),
        nullable=False
    )

    email = db.Column(
        db.String(120),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash = db.Column(
        db.String(255),
        nullable=False
    )

    role_id = db.Column(
        db.Integer,
        db.ForeignKey("roles.id"),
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

    email_verified = db.Column(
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

    role = db.relationship(
        "Role",
        backref="users"
    )

    @validates("fullname")
    def validate_user_fullname(self, key, value):

        value = value.strip() if isinstance(value, str) else value

        if not validate_fullname(value):
            raise ValueError(
                "Name must contain only letters and spaces."
            )

        return value

    @validates("email")
    def validate_user_email(self, key, value):

        value = value.strip().lower() if isinstance(value, str) else value

        if not validate_email(value):
            raise ValueError(
                "Email must start with an alphabet "
                "and must end with .com."
            )

        return value

    def to_dict(self):

        return {
            "id": self.id,
            "fullname": self.fullname,
            "email": self.email,
            "role_id": self.role_id,
            "role": self.role.name if self.role else None,
            "is_active": self.is_active,
            "is_deleted": self.is_deleted,
            "email_verified": self.email_verified,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<User {self.email}>"
