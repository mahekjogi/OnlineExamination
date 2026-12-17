from app import create_app
from app.models import Role

app = create_app()

with app.app_context():
    roles = Role.query.filter_by(is_deleted=False).all()

    for role in roles:
        print(role.to_dict())