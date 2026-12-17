
from app import create_app
from app.models import User, Role, Page, PagePermission

app = create_app()

with app.app_context():

    admin = User.query.filter_by(
        id=1,
        is_active=True,
        is_deleted=False
    ).first()

    if not admin:
        print("ADMIN NOT FOUND")
        raise SystemExit

    role = Role.query.get(admin.role_id)

    print("\n========== ADMIN PERMISSIONS ==========")

    pages = Page.query.filter_by(
        is_deleted=False
    ).order_by(Page.id.asc()).all()

    for page in pages:

        permission = PagePermission.query.filter_by(
            role_id=role.id,
            page_id=page.id
        ).first()

        if not permission:
            print(page.page_key, "| PERMISSION MISSING")
            continue

        print(
            page.page_key,
            "| View:", permission.can_view,
            "| Add:", permission.can_add,
            "| Update:", permission.can_update,
            "| Delete:", permission.can_delete
        )

    print("\n=======================================")
