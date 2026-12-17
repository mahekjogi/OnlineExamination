
from app import create_app
from app.extensions import db
from sqlalchemy import inspect

app = create_app()

with app.app_context():
    inspector = inspect(db.engine)

    tables = inspector.get_table_names()

    print("\nDATABASE TABLES:\n")

    for table in tables:
        print(table)

    print("\nPAGE PERMISSIONS TABLE EXISTS:",
          inspector.has_table("page_permissions"))
