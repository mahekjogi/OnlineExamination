
from flask import Flask
from config import Config
from dotenv import load_dotenv

load_dotenv()

from app.extensions import db, migrate, bcrypt, jwt, cors


def create_app():

    app = Flask(__name__)

    # Load Configuration
    app.config.from_object(Config)

    # Initialize Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    bcrypt.init_app(app)
    jwt.init_app(app)

    # Initialize CORS
    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                    "http://localhost:5174",
                    "http://127.0.0.1:5174"
                ]
            }
        },
        supports_credentials=True,
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"]
    )

    # Import Models
    from app import models

    # Register Routes
    from app.routes.role_routes import role_bp
    from app.routes.page_routes import page_bp
    from app.routes.permission_routes import permission_bp
    from app.routes.auth_routes import auth_bp
    from app.routes.user_routes import user_bp
    from app.routes.dashboard_routes import dashboard_bp
    from app.routes.subject_routes import subject_bp
    from app.routes.exam_routes import exam_bp
    from app.routes.question_routes import question_bp
    from app.routes.exam_attempt_routes import exam_attempt_bp
    from app.routes.result_routes import result_bp
    from app.routes.password_reset_routes import password_reset_bp

    app.register_blueprint(role_bp)
    app.register_blueprint(page_bp)
    app.register_blueprint(permission_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(user_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(subject_bp)
    app.register_blueprint(exam_bp)
    app.register_blueprint(question_bp)
    app.register_blueprint(exam_attempt_bp)
    app.register_blueprint(result_bp)
    app.register_blueprint(password_reset_bp)

    # Home API
    @app.route("/")
    def home():
        return {
            "success": True,
            "message": "Online Examination Backend is Running"
        }

    # Health Check API
    @app.route("/api/health")
    def health():
        return {
            "success": True,
            "message": "Backend is Healthy"
        }

    return app
