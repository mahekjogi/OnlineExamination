
import re

from flask import Blueprint, request, jsonify
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError

from app.extensions import db
from app.models import Page, PagePermission
from app.utils.permission_checker import permission_required

page_bp = Blueprint(
    "page",
    __name__,
    url_prefix="/api/pages"
)

# HELPERS

def get_json_data():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return None, (
            jsonify({
                "success": False,
                "message": "Valid JSON object is required"
            }),
            400
        )

    return data, None

def validate_page_key(page_key):

    if not isinstance(page_key, str):
        return False

    page_key = page_key.strip().lower()

    return bool(
        re.fullmatch(
            r"[a-z0-9_-]+",
            page_key
        )
    )

# GET ALL PAGES

@page_bp.route("/", methods=["GET"])
@permission_required("pages", "view")
def get_pages():

    pages = Page.query.filter_by(
        is_deleted=False
    ).order_by(Page.id.asc()).all()

    return jsonify({
        "success": True,
        "pages": [
            page.to_dict()
            for page in pages
        ]
    }), 200

# GET SINGLE PAGE

@page_bp.route("/<int:page_id>", methods=["GET"])
@permission_required("pages", "view")
def get_page(page_id):

    page = Page.query.filter_by(
        id=page_id,
        is_deleted=False
    ).first()

    if not page:
        return jsonify({
            "success": False,
            "message": "Page not found"
        }), 404

    return jsonify({
        "success": True,
        "page": page.to_dict()
    }), 200

# CREATE PAGE

@page_bp.route("/", methods=["POST"])
@permission_required("pages", "add")
def create_page():

    data, error = get_json_data()

    if error:
        return error

    page_name = data.get("page_name")
    page_key = data.get("page_key")
    description = data.get("description")

    if not isinstance(page_name, str) or not page_name.strip():
        return jsonify({
            "success": False,
            "message": "Valid page name is required"
        }), 400

    if not validate_page_key(page_key):
        return jsonify({
            "success": False,
            "message": "Page key must contain only lowercase letters, numbers, hyphens or underscores"
        }), 400

    if description is not None and not isinstance(description, str):
        return jsonify({
            "success": False,
            "message": "Description must be a string or null"
        }), 400

    page_name = page_name.strip()
    page_key = page_key.strip().lower()

    if len(page_name) > 150:
        return jsonify({
            "success": False,
            "message": "Page name is too long"
        }), 400

    existing_page = Page.query.filter(
        Page.is_deleted.is_(False),
        db.or_(
            func.lower(Page.page_name) == page_name.lower(),
            func.lower(Page.page_key) == page_key
        )
    ).first()

    if existing_page:
        return jsonify({
            "success": False,
            "message": "Page name or page key already exists"
        }), 409

    try:

        page = Page(
            page_name=page_name,
            page_key=page_key,
            description=description.strip() if description else None
        )

        db.session.add(page)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Page created successfully",
            "page": page.to_dict()
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Page creation failed"
        }), 500

# UPDATE PAGE

@page_bp.route("/<int:page_id>", methods=["PUT"])
@permission_required("pages", "update")
def update_page(page_id):

    page = Page.query.filter_by(
        id=page_id,
        is_deleted=False
    ).first()

    if not page:
        return jsonify({
            "success": False,
            "message": "Page not found"
        }), 404

    data, error = get_json_data()

    if error:
        return error

    if not data:
        return jsonify({
            "success": False,
            "message": "At least one field is required"
        }), 400

    if "page_name" in data:

        page_name = data["page_name"]

        if not isinstance(page_name, str) or not page_name.strip():
            return jsonify({
                "success": False,
                "message": "Valid page name is required"
            }), 400

        page_name = page_name.strip()

        if len(page_name) > 150:
            return jsonify({
                "success": False,
                "message": "Page name is too long"
            }), 400

        existing_page = Page.query.filter(
            func.lower(Page.page_name) == page_name.lower(),
            Page.id != page.id,
            Page.is_deleted.is_(False)
        ).first()

        if existing_page:
            return jsonify({
                "success": False,
                "message": "Page name already exists"
            }), 409

        page.page_name = page_name

    if "page_key" in data:

        page_key = data["page_key"]

        if not validate_page_key(page_key):
            return jsonify({
                "success": False,
                "message": "Invalid page key format"
            }), 400

        page_key = page_key.strip().lower()

        existing_page = Page.query.filter(
            func.lower(Page.page_key) == page_key,
            Page.id != page.id,
            Page.is_deleted.is_(False)
        ).first()

        if existing_page:
            return jsonify({
                "success": False,
                "message": "Page key already exists"
            }), 409

        page.page_key = page_key

    if "description" in data:

        description = data["description"]

        if description is not None and not isinstance(description, str):
            return jsonify({
                "success": False,
                "message": "Description must be a string or null"
            }), 400

        page.description = (
            description.strip()
            if description
            else None
        )

    try:

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Page updated successfully",
            "page": page.to_dict()
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Page update failed"
        }), 500

# DELETE PAGE (SOFT DELETE)

@page_bp.route("/<int:page_id>", methods=["DELETE"])
@permission_required("pages", "delete")
def delete_page(page_id):

    page = Page.query.filter_by(
        id=page_id,
        is_deleted=False
    ).first()

    if not page:
        return jsonify({
            "success": False,
            "message": "Page not found"
        }), 404

    try:

        PagePermission.query.filter_by(
            page_id=page.id
        ).delete(
            synchronize_session=False
        )

        page.is_deleted = True

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Page deleted successfully"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Page deletion failed"
        }), 500
