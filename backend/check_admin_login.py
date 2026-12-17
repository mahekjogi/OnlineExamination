
from getpass import getpass

from app import create_app
from app.models import User, Role
from app.extensions import bcrypt
from flask_jwt_extended import decode_token


app = create_app()


with app.app_context():

    print("\n========== ADMIN LOGIN CHECK ==========\n")

    email = input("Enter Admin Email: ").strip().lower()
    password = getpass("Enter Admin Password: ")

    user = User.query.filter_by(
        email=email,
        is_active=True,
        is_deleted=False
    ).first()

    if not user:
        print("\nLOGIN FAILED: User not found or inactive.")

    elif not bcrypt.check_password_hash(
        user.password_hash,
        password
    ):
        print("\nLOGIN FAILED: Invalid password.")

    else:
        role = Role.query.filter_by(
            id=user.role_id,
            is_active=True,
            is_deleted=False
        ).first()

        if not role:
            print("\nLOGIN FAILED: Role is inactive or unavailable.")

        elif role.name.strip().lower() != "admin":
            print("\nLOGIN FAILED: This account is not Admin.")

        else:
            from flask_jwt_extended import create_access_token

            token = create_access_token(
                identity=str(user.id),
                additional_claims={"role": role.name}
            )

            decoded = decode_token(token)

            print("\nADMIN LOGIN CHECK SUCCESSFUL!")
            print("User ID:", user.id)
            print("Email:", user.email)
            print("Role:", role.name)
            print("JWT Token Generated:", bool(token))
            print("JWT Identity:", decoded.get("sub"))
            print("JWT Role:", decoded.get("role"))
            print("\n========================================")
