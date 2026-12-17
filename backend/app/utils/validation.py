
import re
import unicodedata


def validate_fullname(fullname):
    if not isinstance(fullname, str):
        return False

    fullname = fullname.strip()

    if not fullname or len(fullname) < 2 or len(fullname) > 100:
        return False

    # Only letters and spaces are allowed.
    for char in fullname:
        if char == " ":
            continue

        category = unicodedata.category(char)

        if category.startswith(("L", "M")):
            continue

        return False

    return True


def validate_email(email):
    if not isinstance(email, str):
        return False

    email = email.strip()

    if not email or len(email) > 120:
        return False

    pattern = (
        r"^[A-Za-z][A-Za-z0-9._%+-]*"
        r"@[A-Za-z0-9-]+"
        r"(?:\.[A-Za-z0-9-]+)*"
        r"\.com$"
    )

    if not re.fullmatch(pattern, email, re.IGNORECASE):
        return False

    return True
