
from app import create_app
from app.models import Page

app = create_app()

with app.app_context():
    pages = Page.query.order_by(Page.id.asc()).all()

    for page in pages:
        print({
            "id": page.id,
            "page_name": page.page_name,
            "page_key": page.page_key
        })
