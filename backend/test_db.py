
from app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

with app.app_context():
    try:
        db.session.execute(text("SELECT 1"))
        print("Database connection successful!")
        print("Connected to the new database.")
    except Exception as e:
        print("Database connection failed!")
        print(e)
