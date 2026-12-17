
from getpass import getpass

from app import create_app
from app.extensions import db, bcrypt
from app.models import User, Role


app = create_app()


def create_admin():

    print("\n========== CREATE ADMIN ACCOUNT ==========\n")

    fullname = input("Enter Admin Full Name: ").strip()
    email = input("Enter Admin Email: ").strip().lower()

    if not fullname or not email:
        print("\nERROR: Name and email are required.")
        return

    if "@" not in email or "." not in email:
        print("\nERROR: Enter a valid email address.")
        return

    password = getpass("Enter Admin Password: ")
    confirm_password = getpass("Confirm Admin Password: ")

    if len(password) < 8:
        print("\nERROR: Password must be at least 8 characters.")
        return

    if password != confirm_password:
        print("\nERROR: Passwords do not match.")
        return

    with app.app_context():

        try:
            admin_role = Role.query.filter(
                db.func.lower(Role.name) == "admin",
                Role.is_system.is_(True),
                Role.is_active.is_(True),
                Role.is_deleted.is_(False)
            ).first()

            if not admin_role:
                print("\nERROR: Active system Admin role not found.")
                return

            existing_user = User.query.filter_by(
                email=email
            ).first()

            if existing_user:
                print("\nERROR: This email is already registered.")
                print("No existing user was changed.")
                return

            password_hash = bcrypt.generate_password_hash(
                password
            ).decode("utf-8")

            admin_user = User(
                fullname=fullname,
                email=email,
                password_hash=password_hash,
                role_id=admin_role.id,
                is_active=True,
                is_deleted=False,
                email_verified=True
            )

            db.session.add(admin_user)
            db.session.commit()

            print("\n==========================================")
            print("ADMIN ACCOUNT CREATED SUCCESSFULLY!")
            print("==========================================")
            print("Admin ID:", admin_user.id)
            print("Full Name:", admin_user.fullname)
            print("Email:", admin_user.email)
            print("Role:", admin_role.name)
            print("Active:", admin_user.is_active)
            print("==========================================")

        except Exception as error:
            db.session.rollback()
            print("\nERROR: Admin account creation failed.")
            print("Details:", str(error))


if __name__ == "__main__":
    create_admin()
