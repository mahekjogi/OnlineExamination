from app import create_app
from app.extensions import db
from app.models import PagePermission

app = create_app()

with app.app_context():
    try:
        db.create_all()

        print("Missing tables created successfully!")

        from sqlalchemy import inspect
        inspector = inspect(db.engine)

        print(
            "PAGE PERMISSIONS TABLE EXISTS:",
            inspector.has_table("page_permissions")
        )

    except Exception as e:
        db.session.rollback()
        print("Error:", e)