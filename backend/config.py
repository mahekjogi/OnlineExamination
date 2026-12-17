
import os
from datetime import timedelta
from dotenv import load_dotenv


# =====================================================
# ENVIRONMENT CONFIGURATION
# =====================================================

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

ENV_PATH = os.path.join(BASE_DIR, ".env")

# Load environment variables from backend/.env
load_dotenv(ENV_PATH, override=True)


# =====================================================
# FLASK CONFIGURATION
# =====================================================

class Config:

    # DATABASE CONFIGURATION
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:111206@localhost:5432/online_examination_new"
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # =================================================
    # JWT CONFIGURATION
    # =================================================

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    if not JWT_SECRET_KEY:
        raise RuntimeError(
            "JWT_SECRET_KEY environment variable is not configured. "
            "Please check your backend/.env file."
        )

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)

    # =================================================
    # EMAIL CONFIGURATION
    # =================================================

    MAIL_SERVER = os.getenv(
        "MAIL_SERVER",
        "smtp.gmail.com"
    )

    MAIL_PORT = int(os.getenv("MAIL_PORT", "587"))

    MAIL_USE_TLS = True

    MAIL_USE_SSL = False

    MAIL_USERNAME = os.getenv("MAIL_USERNAME")

    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD")

    MAIL_DEFAULT_SENDER = os.getenv("MAIL_USERNAME")

    # =================================================
    # FRONTEND CONFIGURATION
    # =================================================

    FRONTEND_URL = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173"
    )
