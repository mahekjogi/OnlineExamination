
from app import create_app
from app.extensions import db

from app.models.role import Role
from app.models.permission import Permission
from app.models.role_permission import RolePermission


app = create_app()

with app.app_context():

    # Permissions and their allowed roles
    # here name means permission name
    permissions_data = [
        {
            "name": "subject.view",
            "description": "View all subjects",
            # decription means What the permission does.
            "roles": ["Admin", "Teacher", "Student"]
            # roles means Which roles can use this permission.
        },
        {
            "name": "subject.create",
            "description": "Create a new subject",
            "roles": [""]
        },
        {
            "name": "subject.update",
            "description": "Update an existing subject",
            "roles": [""]
        },
        {
            "name": "subject.delete",
            "description": "Delete a subject",
            "roles": [""]
        },
        {
            "name": "exam.create",
            "description": "Create a new exam",
            "roles": ["Teacher", "Admin"]
        },
         {
        "name": "exam.view",
        "description": "View exams",
        "roles": ["Admin", "Teacher", "Student"]
    },
    {
        "name": "exam.update",
        "description": "Update an exam",
        "roles": ["Teacher"]
    },
    {
        "name": "exam.delete",
        "description": "Delete an exam",
        "roles": ["Teacher"]
    },

    # Question Permissions
    {
        "name": "question.create",
        "description": "Create questions",
        "roles": ["Teacher"]
    },
    {
        "name": "question.update",
        "description": "Update questions",
        "roles": ["Teacher"]
    },
    {
        "name": "question.delete",
        "description": "Delete questions",
        "roles": ["Teacher"]
    },
    {
        "name": "question.view",
        "description": "View questions of an exam",
        "roles": ["Admin", "Teacher", "Student"]
    },
    {
    "name": "result.view",
    "description": "View exam results",
    "roles": ["Admin", "Teacher", "Student"]
    },

    ]

    for item in permissions_data:

        # 1. This checks whether the permission already exists in the PostgreSQL database.
        permission = Permission.query.filter_by(
            name=item["name"]
        ).first()

        # 2. If permission does not exist, create it
        if not permission:
            permission = Permission(
                name=item["name"],
                description=item["description"]
            )

            db.session.add(permission)
            db.session.flush()

        # 3.This loop assigns the permission to every role listed in roles
        for role_name in item["roles"]:

            role = Role.query.filter_by(
                name=role_name
            ).first()

            if not role:
                print(f"Role not found: {role_name}")
                continue

            # 4. This checks whether the role already has that permission. If it does, another mapping is not created.
            existing = RolePermission.query.filter_by(
                role_id=role.id,
                permission_id=permission.id
            ).first()

            # 5. Create mapping if it does not exist
            if not existing:
                mapping = RolePermission(
                    role_id=role.id,
                    permission_id=permission.id
                )

                db.session.add(mapping)

    # Save all changes
    db.session.commit()

    print("Permissions created and assigned successfully!")
