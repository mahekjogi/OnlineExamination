
from datetime import datetime

from app.extensions import db


class Page(db.Model):

    __tablename__ = "pages"

    id = db.Column(
        db.Integer,
        primary_key=True,
        autoincrement=True
    )

    page_name = db.Column(
        db.String(100),
        unique=True,
        nullable=False
    )

    page_key = db.Column(
        db.String(100),
        unique=True,
        nullable=False
    )

    description = db.Column(
        db.String(255),
        nullable=True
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

    # Relationship with PagePermission
    permissions = db.relationship(
        "PagePermission",
        back_populates="page",
        lazy=True
    )

    def to_dict(self):

        return {
            "id": self.id,
            "page_name": self.page_name,
            "page_key": self.page_key,
            "description": self.description,
            "is_deleted": self.is_deleted,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }

    def __repr__(self):
        return f"<Page {self.page_name}>"
