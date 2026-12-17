
from app import create_app
from app.extensions import db
from app.models import Page


app = create_app()

pages = [
    {
        "page_name": "Dashboard",
        "page_key": "dashboard",
        "description": "Dashboard Management"
    },
    {
        "page_name": "Roles",
        "page_key": "roles",
        "description": "Role Management"
    },
    {
        "page_name": "Users",
        "page_key": "users",
        "description": "User Management"
    },
    {
        "page_name": "Pages",
        "page_key": "pages",
        "description": "Page Management"
    },
    {
        "page_name": "Permissions",
        "page_key": "permissions",
        "description": "Permission Management"
    },
    {
        "page_name": "Subjects",
        "page_key": "subjects",
        "description": "Subject Management"
    },
    {
        "page_name": "Exams",
        "page_key": "exams",
        "description": "Exam Management"
    },
    {
        "page_name": "Questions",
        "page_key": "questions",
        "description": "Question Management"
    },
    {
        "page_name": "Results",
        "page_key": "results",
        "description": "Result Management"
    }
]


with app.app_context():

    added_count = 0

    for page_data in pages:

        existing_page = Page.query.filter_by(
            page_key=page_data["page_key"]
        ).first()

        if existing_page:
            if existing_page.is_deleted:
                existing_page.is_deleted = False
                existing_page.page_name = page_data["page_name"]
                existing_page.description = page_data["description"]
                added_count += 1

            continue

        page = Page(
            page_name=page_data["page_name"],
            page_key=page_data["page_key"],
            description=page_data["description"]
        )

        db.session.add(page)
        added_count += 1

    db.session.commit()

    print(f"{added_count} Pages Added or Restored Successfully!")
