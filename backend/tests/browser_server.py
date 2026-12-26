"""Serve the built UI with the disposable, already-migrated test database only."""

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()
assert os.environ["APP_ENV"] == "development" and os.environ["DEMO_MODE"] == "true"
assert os.environ["DATABASE_URL"].endswith("/drivora_demo")
os.environ["DATABASE_URL"] = os.environ["DATABASE_URL"].removesuffix("demo") + "test"
os.environ["FRONTEND_URL"] = "http://127.0.0.1:8137"
for key in ("GEMINI_API_KEY", "RAZORPAY_KEY_ID", "EMAIL_API_KEY"):
    os.environ[key] = ""
root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "backend"))
import uvicorn
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from main import app

dist = root / "frontend" / "dist"
app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")


@app.get("/{path:path}")
def site(path: str):
    return FileResponse(
        dist
        / (
            path
            if path in ("mark.svg", "drive.svg", "manifest.webmanifest", "sw.js")
            else "index.html"
        )
    )


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8137)
