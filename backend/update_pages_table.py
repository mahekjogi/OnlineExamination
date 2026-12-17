
from app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

with app.app_context():
    try:
        db.session.execute(text("""
            ALTER TABLE pages
            ADD COLUMN IF NOT EXISTS page_key VARCHAR(100),
            ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        """))

        db.session.commit()

        print("Pages table updated successfully")

    except Exception as e:
        db.session.rollback()
        print("Error:", e)
