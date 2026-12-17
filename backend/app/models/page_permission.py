
from datetime import datetime

from sqlalchemy import CheckConstraint, Index
from app.extensions import db


class PagePermission(db.Model):
    __tablename__ = "page_permissions"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
    )

    page_id = db.Column(
        db.Integer,
        db.ForeignKey("pages.id"),
        nullable=False
    )

    role_id = db.Column(
        db.Integer,
        db.ForeignKey("roles.id"),
        nullable=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True
    )

    can_view = db.Column(db.Boolean, nullable=True)
    can_add = db.Column(db.Boolean, nullable=True)
    can_update = db.Column(db.Boolean, nullable=True)
    can_delete = db.Column(db.Boolean, nullable=True)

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

    page = db.relationship(
        "Page",
        back_populates="permissions"
    )

    role = db.relationship(
        "Role",
        backref="page_permissions"
    )

    user = db.relationship(
        "User",
        backref="page_permissions"
    )

    __table_args__ = (
        CheckConstraint(
            "(role_id IS NOT NULL AND user_id IS NULL) OR "
            "(role_id IS NULL AND user_id IS NOT NULL)",
            name="check_permission_role_or_user"
        ),
        Index(
            "uq_role_page_permission",
            "role_id",
            "page_id",
            unique=True,
            postgresql_where=db.text("role_id IS NOT NULL")
        ),
        Index(
            "uq_user_page_permission",
            "user_id",
            "page_id",
            unique=True,
            postgresql_where=db.text("user_id IS NOT NULL")
        )
    )

    def to_dict(self):
        return {
            "id": self.id,
            "page_id": self.page_id,
            "role_id": self.role_id,
            "user_id": self.user_id,
            "can_view": self.can_view,
            "can_add": self.can_add,
            "can_update": self.can_update,
            "can_delete": self.can_delete,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<PagePermission {self.id}>"
