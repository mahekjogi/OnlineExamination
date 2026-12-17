
from app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

with app.app_context():
    try:
        db.session.execute(text("""
            ALTER TABLE roles
            ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
        """))

        db.session.execute(text("""
            UPDATE roles
            SET is_system = TRUE
            WHERE LOWER(name) = 'admin'
        """))

        db.session.commit()

        print("Role system settings updated successfully")

    except Exception as e:
        db.session.rollback()
        print("Error:", e)
