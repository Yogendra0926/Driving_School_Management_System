# Integration checks use the isolated test database configured by conftest.
import uuid

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from db import engine, env
from main import app
from seed import seed


def test_public_to_invoice():
    command.upgrade(Config("alembic.ini"), "head")
    with engine.begin() as c:
        seed(c)
    public = TestClient(app)
    client = TestClient(app)
    email = "new" + uuid.uuid4().hex + "@example.test"
    phone = "9" + str(uuid.uuid4().int)[:9]
    package = public.get("/api/school").json()["courses"][2]
    payload = dict(
        email=email, name="New Student", phone=phone, course=package["id"], pickup="Pune"
    )
    lead = public.post("/api/enquiries", json=payload).json()["id"]
    assert public.post("/api/enquiries", json=payload).status_code == 409
    assert client.post(
        "/api/login", json=dict(email="owner@drivora.test", password=env("DEMO_PASSWORD"))
    ).is_success

    def action(name, **d):
        response = client.post(
            "/api/action/" + name, json=d, headers={"Idempotency-Key": uuid.uuid4().hex}
        )
        assert response.is_success, response.text
        return response.json()

    converted = action("convert", id=lead, password="temporary-for-testing")
    student = converted["student"]
    action(
        "transaction",
        kind="Payment",
        student=student,
        amount="5250",
        reference=uuid.uuid4().hex,
        method="UPI",
    )
    assert public.post(
        "/api/login", json=dict(email=email, password="temporary-for-testing")
    ).is_success
    state = public.get("/api/state").json()
    assert state["balances"][str(student)] == "5250.00"
    assert state["me"]["profile"]["pickup"] == "Pune"
    assert public.get("/api/report/" + str(student)).content.startswith(b"%PDF")
    upload = "/api/files/" + str(student) + "/Identity"
    assert (
        public.post(upload, files={"file": ("fake.jpg", b"hello", "image/jpeg")}).status_code == 422
    )
    proof = public.post(
        upload, files={"file": ("demo.pdf", b"%PDF-1.4\n%%EOF", "application/pdf")}
    ).json()
    action("verify", id=proof["id"], status="Verified")
    assert TestClient(app).get("/api/files/" + str(proof["id"])).status_code == 401
    assert public.post("/api/refresh").is_success
    assert public.post("/api/logout").is_success
    assert public.get("/api/state").status_code == 401
