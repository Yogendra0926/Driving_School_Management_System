"""Loopback-only API for the student journey suite. No messages leave this process."""

import os
import sys
from pathlib import Path

from dotenv import load_dotenv


def run():
    load_dotenv()
    if not (
        os.getenv("APP_ENV") == "development"
        and os.getenv("DEMO_MODE") == "true"
        and os.getenv("DATABASE_URL", "").endswith("/drivora_demo")
    ):
        raise RuntimeError("Student browser tests require the disposable demo configuration")
    os.environ["DATABASE_URL"] = os.environ["DATABASE_URL"].removesuffix("demo") + "test"
    os.environ["FRONTEND_URL"] = "http://127.0.0.1:8137"
    for key in ("GEMINI_API_KEY", "RAZORPAY_KEY_ID", "EMAIL_API_KEY"):
        os.environ[key] = ""
    os.environ["BREVO_API_KEY"] = "test-only"
    os.environ["BREVO_SENDER_EMAIL"] = "sender@example.test"
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    import uvicorn

    import otp
    from main import app

    mailbox = {}

    def capture(email, purpose, code):
        if not email.endswith("@example.test"):
            return False
        mailbox[(email, purpose)] = code
        return True

    # This route exists only in this isolated test process and only for synthetic addresses.
    otp.send = capture

    @app.get("/__test_mail")
    def mail(email: str, purpose: str):
        return {"code": mailbox.pop((email, purpose), None)}

    uvicorn.run(app, host="127.0.0.1", port=8138, access_log=False)


if __name__ == "__main__":
    run()
