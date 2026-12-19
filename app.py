"""
PhishGuard — Local Flask Backend & SQLite Storage
-----------------------------------------------------------------
Stores ONLY non-sensitive training simulation metadata:
  - participant_id  (generated anonymous ID, e.g., PG-A1B2C3)
  - dummy_email     (fictional email entered during the demo)
  - submitted_at    (server date & time of submission)
  - form_submitted  (1 = Yes, 0 = No)

SECURITY RULES ENFORCED HERE:
  - There is NO password column in the database.
  - Any unexpected "password" field sent to the API is ignored.
  - No emails or form inputs are printed or logged.
  - All SQL queries use "?" placeholders to prevent SQL injection.
  - Jinja2 auto-escaping is enabled to prevent XSS on /results.
  - Runs strictly on 127.0.0.1 (local machine only).
"""

from datetime import datetime
from pathlib import Path
import re
import secrets
import sqlite3

from flask import (
    Flask,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    url_for,
)

# Resolve paths relative to this file so it runs cleanly from any folder
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "phishguard.db"

app = Flask(__name__, template_folder=str(BASE_DIR / "templates"))

# Simple email format check (not overly strict, accepts ".example" domains)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def get_db_connection():
    """Open a connection to the local SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Lets us access columns by name
    return conn


def init_db():
    """Create the submissions table if it does not exist yet."""
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS submissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                participant_id TEXT NOT NULL UNIQUE,
                dummy_email TEXT NOT NULL,
                submitted_at TEXT NOT NULL,
                form_submitted INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        conn.commit()


def generate_participant_id():
    """Generate a short, anonymous participant ID like 'PG-4F9A1C'."""
    return f"PG-{secrets.token_hex(3).upper()}"


@app.after_request
def add_security_headers(response):
    """Add basic HTTP security headers for good cybersecurity hygiene."""
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


# -----------------------------------------------------------------
# Static Simulation Page Routes
# -----------------------------------------------------------------

@app.route("/")
def index():
    """Serve the existing Campus Portal phishing simulation page."""
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def stylesheet():
    """Serve the stylesheet."""
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/script.js")
def javascript():
    """Serve the frontend JavaScript file."""
    return send_from_directory(BASE_DIR, "script.js")


# -----------------------------------------------------------------
# API Endpoint: Save Non-Sensitive Simulation Submission
# -----------------------------------------------------------------

@app.route("/api/submissions", methods=["POST"])
def create_submission():
    """
    Record a completed demo submission.
    Expects JSON: { "email": "demo.student@campus-portal.example" }
    Passwords are never accepted, read, stored, logged, or returned.
    """
    payload = request.get_json(silent=True) or {}

    # Read ONLY the email field — ignore everything else (including any password key)
    raw_email = payload.get("email", "")
    if not isinstance(raw_email, str):
        return jsonify({"ok": False, "error": "Invalid email value."}), 400

    dummy_email = raw_email.strip()
    if not dummy_email or len(dummy_email) > 254 or not EMAIL_PATTERN.match(dummy_email):
        return jsonify({"ok": False, "error": "Please enter a valid dummy email address."}), 400

    participant_id = generate_participant_id()
    submitted_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    form_submitted = 1

    # Save with parameterized SQL query (prevents SQL injection)
    with get_db_connection() as conn:
        conn.execute(
            """
            INSERT INTO submissions (participant_id, dummy_email, submitted_at, form_submitted)
            VALUES (?, ?, ?, ?)
            """,
            (participant_id, dummy_email, submitted_at, form_submitted),
        )
        conn.commit()

    return jsonify(
        {
            "ok": True,
            "participant_id": participant_id,
            "submitted_at": submitted_at,
            "form_submitted": True,
            "password_status": "Not captured",
        }
    ), 201


# -----------------------------------------------------------------
# Simulation Results Page Routes
# -----------------------------------------------------------------

@app.route("/results")
def results():
    """Render the Simulation Results table from SQLite."""
    with get_db_connection() as conn:
        rows = conn.execute(
            """
            SELECT participant_id, dummy_email, submitted_at, form_submitted
            FROM submissions
            ORDER BY id DESC
            """
        ).fetchall()

    total_count = len(rows)
    submitted_count = sum(1 for row in rows if row["form_submitted"] == 1)

    return render_template(
        "results.html",
        submissions=rows,
        total_count=total_count,
        submitted_count=submitted_count,
    )


@app.route("/results/clear", methods=["POST"])
def clear_results():
    """Delete all stored training records (useful for resetting a classroom demo)."""
    with get_db_connection() as conn:
        conn.execute("DELETE FROM submissions")
        conn.commit()

    return redirect(url_for("results"))


# Create the database table on startup (also works if imported by a WSGI server)
init_db()


if __name__ == "__main__":
    # Bind strictly to localhost (127.0.0.1) so it is only accessible on this computer
    print("PhishGuard running at http://127.0.0.1:8080")
    print("Simulation Results at http://127.0.0.1:8080/results")
    app.run(host="127.0.0.1", port=8080, debug=False)
