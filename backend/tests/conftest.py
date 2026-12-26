import os

from dotenv import load_dotenv

load_dotenv()
if (
    os.getenv("APP_ENV") != "development"
    or not os.getenv("DATABASE_URL", "").endswith("/drivora_demo")
    or os.getenv("DEMO_MODE") != "true"
):
    raise RuntimeError("Only local development demo configuration may run tests")
os.environ["DATABASE_URL"] = os.environ["DATABASE_URL"].removesuffix("demo") + "test"
os.environ["GEMINI_API_KEY"] = ""
os.environ["BREVO_API_KEY"] = ""
os.environ["BREVO_SENDER_EMAIL"] = ""
