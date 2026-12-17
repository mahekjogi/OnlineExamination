
from app import create_app
from app.extensions import db
from app.models import Role, Page, PagePermission


app = create_app()


# Default permissions for each role and page
PERMISSIONS = {
    "admin": {
        "dashboard": (True, True, True, True),
        "roles": (True, True, True, True),
        "users": (True, True, True, True),
        "pages": (True, True, True, True),
        "permissions": (True, True, True, True),
        "subjects": (True, True, True, True),
        "exams": (True, True, True, True),
        "questions": (True, True, True, True),
        "results": (True, True, True, True),
    },

    "teacher": {
        "dashboard": (True, False, False, False),
        "roles": (False, False, False, False),
        "users": (False, False, False, False),
        "pages": (False, False, False, False),
        "permissions": (False, False, False, False),
        "subjects": (True, True, True, False),
        "exams": (True, True, True, False),
        "questions": (True, True, True, False),
        "results": (True, False, False, False),
    },

    "student": {
        "dashboard": (True, False, False, False),
        "roles": (False, False, False, False),
        "users": (False, False, False, False),
        "pages": (False, False, False, False),
        "permissions": (False, False, False, False),
        "subjects": (True, False, False, False),
        "exams": (True, False, False, False),
        "questions": (False, False, False, False),
        "results": (True, False, False, False),
    },
}


with app.app_context():

    roles = Role.query.filter_by(
        is_deleted=False,
        is_active=True
    ).all()

    pages = Page.query.filter_by(
        is_deleted=False
    ).all()

    added_count = 0
    updated_count = 0

    for role in roles:

        role_key = role.name.strip().lower()

        role_permissions = PERMISSIONS.get(role_key)

        if role_permissions is None:
            print(f"WARNING: No default permissions defined for role: {role.name}")
            continue

        for page in pages:

            values = role_permissions.get(
                page.page_key,
                (False, False, False, False)
            )

            permission = PagePermission.query.filter_by(
                role_id=role.id,
                page_id=page.id
            ).first()

            if permission is None:

                permission = PagePermission(
                    role_id=role.id,
                    page_id=page.id
                )

                db.session.add(permission)
                added_count += 1

            else:
                updated_count += 1

            permission.can_view = values[0]
            permission.can_add = values[1]
            permission.can_update = values[2]
            permission.can_delete = values[3]

    try:
        db.session.commit()

        print("\nDEFAULT PERMISSIONS APPLIED SUCCESSFULLY!")
        print("New permissions added:", added_count)
        print("Existing permissions updated:", updated_count)

    except Exception:
        db.session.rollback()
        raise
