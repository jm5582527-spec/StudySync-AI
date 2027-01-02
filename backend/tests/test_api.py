import os
import sys
from datetime import date, timedelta
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

os.environ["DATABASE_URL"] = "sqlite:///./test_studysync.db"
os.environ["ADMIN_EMAIL"] = "ops-admin@test.edu"
os.environ["ADMIN_PASSWORD"] = "StrongAdminPassword!9"
os.environ["ADMIN_FULL_NAME"] = "Test Admin"

from app.core.config import get_settings
get_settings.cache_clear()

from app.main import app, init_db
from app.database import Base, engine


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    init_db()
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.path.exists("./test_studysync.db"):
        os.remove("./test_studysync.db")


client = TestClient(app)


def _register_and_login(email: str, name: str = "Test Student") -> str:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "college_name": "Test University",
            "department": "Computer Science",
            "course": "B.Tech",
            "year_of_study": "2nd Year",
        },
    )
    assert reg.status_code == 201, reg.text
    return reg.json()["access_token"]


def test_health():
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert root_res.json()["status"] == "running"

    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    v1_res = client.get("/api/v1/health")
    assert v1_res.status_code == 200
    assert v1_res.json()["status"] == "healthy"


def test_auth_and_role_isolation():
    token1 = _register_and_login("student1@test.edu", "Student One")
    token2 = _register_and_login("student2@test.edu", "Student Two")

    # Student 1 cannot access admin endpoints
    admin_res = client.get(
        "/api/v1/admin/stats", headers={"Authorization": f"Bearer {token1}"}
    )
    assert admin_res.status_code == 403

    # Student cannot log in via admin-login endpoint
    student_admin_login = client.post(
        "/api/v1/auth/admin-login",
        json={"email": "student1@test.edu", "password": "Password123!"},
    )
    assert student_admin_login.status_code == 403

    # Public admin registration is disabled (endpoint does not exist)
    no_setup = client.post(
        "/api/v1/admin/setup",
        json={
            "full_name": "Rogue Admin",
            "email": "rogue@test.edu",
            "password": "StrongAdminPassword!9",
            "confirm_password": "StrongAdminPassword!9",
        },
    )
    assert no_setup.status_code == 404

    # Authorized admin configured in backend settings logs in via dedicated endpoint
    admin_login = client.post(
        "/api/v1/auth/admin-login",
        json={"email": "ops-admin@test.edu", "password": "StrongAdminPassword!9"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    stats_res = client.get("/api/v1/admin/stats", headers=admin_headers)
    assert stats_res.status_code == 200
    assert stats_res.json()["total_students"] >= 2

    # Search and filter students
    search_res = client.get("/api/v1/admin/students?search=Student%20One", headers=admin_headers)
    assert search_res.status_code == 200
    assert len(search_res.json()) == 1
    student1_id = search_res.json()[0]["id"]

    # Deactivate & reactivate student
    deact = client.patch(
        f"/api/v1/admin/students/{student1_id}/status",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert deact.status_code == 200
    assert deact.json()["is_active"] is False

    react = client.patch(
        f"/api/v1/admin/students/{student1_id}/status",
        json={"is_active": True},
        headers=admin_headers,
    )
    assert react.status_code == 200
    assert react.json()["is_active"] is True

    # Aggregated analytics & admin settings
    analytics_res = client.get("/api/v1/admin/analytics", headers=admin_headers)
    assert analytics_res.status_code == 200
    assert "registration_trend" in analytics_res.json()

    settings_res = client.get("/api/v1/admin/settings", headers=admin_headers)
    assert settings_res.status_code == 200
    assert "platform" in settings_res.json()

    # Student 1 creates a subject; Student 2 cannot see or delete it
    sub_res = client.post(
        "/api/v1/subjects/",
        json={"name": "Algorithms", "code": "CS301", "priority": "high", "color": "#1746A2"},
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert sub_res.status_code == 201
    sub_id = sub_res.json()["id"]

    s2_list = client.get("/api/v1/subjects/", headers={"Authorization": f"Bearer {token2}"})
    assert s2_list.status_code == 200
    assert all(s["id"] != sub_id for s in s2_list.json())

    s2_del = client.delete(
        f"/api/v1/subjects/{sub_id}", headers={"Authorization": f"Bearer {token2}"}
    )
    assert s2_del.status_code == 404


def test_academic_flow_planner_prediction_and_ai():
    token = _register_and_login("student3@test.edu", "Student Three")
    headers = {"Authorization": f"Bearer {token}"}

    # Subject + Topic
    sub = client.post(
        "/api/v1/subjects/",
        json={"name": "Linear Algebra", "code": "MA201", "priority": "high"},
        headers=headers,
    ).json()
    top = client.post(
        "/api/v1/topics/",
        json={
            "subject_id": sub["id"],
            "chapter_name": "Ch 1",
            "title": "Eigenvalues",
            "difficulty": "hard",
            "estimated_minutes": 60,
        },
        headers=headers,
    )
    assert top.status_code == 201

    # Planner auto-generate & conflict check
    today_str = date.today().isoformat()
    gen = client.post(
        "/api/v1/planner/auto-generate",
        json={"start_date": today_str, "days": 3, "daily_hours": 3},
        headers=headers,
    )
    assert gen.status_code == 200
    assert len(gen.json()) >= 1

    # Manual session conflict check
    sess1 = client.post(
        "/api/v1/planner/sessions",
        json={
            "subject_id": sub["id"],
            "title": "Evening Practice",
            "session_type": "practice",
            "session_date": (date.today() + timedelta(days=5)).isoformat(),
            "start_time": "18:00",
            "end_time": "19:00",
        },
        headers=headers,
    )
    assert sess1.status_code == 201
    conflict = client.post(
        "/api/v1/planner/sessions",
        json={
            "subject_id": sub["id"],
            "title": "Overlapping",
            "session_type": "study",
            "session_date": (date.today() + timedelta(days=5)).isoformat(),
            "start_time": "18:30",
            "end_time": "19:30",
        },
        headers=headers,
    )
    assert conflict.status_code == 409

    # Tasks CRUD (create, update fields, toggle status, delete)
    task = client.post(
        "/api/v1/tasks/",
        json={
            "subject_id": sub["id"],
            "title": "Problem Set 1",
            "task_type": "Assignment",
            "priority": "high",
            "due_date": today_str,
        },
        headers=headers,
    )
    assert task.status_code == 201
    task_id = task.json()["id"]

    task_edit = client.put(
        f"/api/v1/tasks/{task_id}",
        json={"title": "Problem Set 1 Updated", "status": "completed"},
        headers=headers,
    )
    assert task_edit.status_code == 200
    assert task_edit.json()["title"] == "Problem Set 1 Updated"
    assert task_edit.json()["status"] == "completed"

    # Examinations + Notifications
    exam = client.post(
        "/api/v1/examinations/",
        json={
            "subject_id": sub["id"],
            "exam_name": "Linear Algebra Midterm",
            "exam_date": (date.today() + timedelta(days=2)).isoformat(),
            "exam_time": "10:00",
            "syllabus_topics": "Eigenvalues, Vector Spaces",
            "checklist": [{"item": "Review Ch 1", "done": False}],
        },
        headers=headers,
    )
    assert exam.status_code == 201

    notifs = client.get("/api/v1/notifications/", headers=headers)
    assert notifs.status_code == 200
    assert len(notifs.json()) >= 1
    first_notif_id = notifs.json()[0]["id"]
    mark_read = client.patch(f"/api/v1/notifications/{first_notif_id}/read", headers=headers)
    assert mark_read.status_code == 200
    assert mark_read.json()["is_read"] is True

    # Forgot password returns 503 when SMTP is not configured (never fakes email delivery)
    fp = client.post("/api/v1/auth/forgot-password", json={"email": "student3@test.edu"})
    assert fp.status_code == 503

    # Prediction refuses with < 3 records
    pred_low = client.get("/api/v1/prediction/", headers=headers)
    assert pred_low.status_code == 200
    assert pred_low.json()["sufficient_data"] is False

    # Add 3 exam results and verify analytics + prediction
    for idx, score in enumerate([72, 78, 84]):
        res = client.post(
            "/api/v1/performance/results",
            json={
                "subject_id": sub["id"],
                "subject_name": "Linear Algebra",
                "exam_name": f"Test {idx + 1}",
                "marks_obtained": score,
                "max_marks": 100,
                "exam_date": (date.today() - timedelta(days=30 - idx * 10)).isoformat(),
            },
            headers=headers,
        )
        assert res.status_code == 201

    analytics = client.get("/api/v1/performance/analytics", headers=headers)
    assert analytics.status_code == 200
    assert analytics.json()["overall_average"] == 78.0

    pred_ok = client.get("/api/v1/prediction/", headers=headers)
    assert pred_ok.status_code == 200
    assert pred_ok.json()["sufficient_data"] is True
    assert "predicted_score" in pred_ok.json()

    # AI Assistant fallback test
    chat = client.post(
        "/api/v1/assistant/chat",
        json={"message": "Help me organize my study schedule"},
        headers=headers,
    )
    assert chat.status_code == 200
    assert chat.json()["role"] == "assistant"
    assert len(chat.json()["content"]) > 10


def test_universal_forgot_password_multi_user(monkeypatch):
    """
    Verify any registered user can request a reset link sent to their own email
    via the HTTPS Email API (Resend/Brevo), with unique single-use expiring tokens.
    """
    _register_and_login("alice.reset@test.edu", "Alice Reset")
    _register_and_login("bob.reset@test.edu", "Bob Reset")

    sent_requests = []

    class DummyResponse:
        def __init__(self, status_code=200):
            self.status_code = status_code

        def raise_for_status(self):
            if self.status_code >= 400:
                raise Exception(f"HTTP {self.status_code}")

    class DummyClient:
        def __init__(self, timeout=15.0):
            self.timeout = timeout

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            return False

        def post(self, url, headers=None, json=None):
            sent_requests.append({"url": url, "headers": headers, "json": json})
            return DummyResponse(200)

    import re
    import httpx
    from app.core.config import get_settings

    monkeypatch.setenv("RESEND_API_KEY", "re_test_key_123")
    monkeypatch.setenv("EMAIL_FROM", "noreply@studysync.edu")
    monkeypatch.setenv("FRONTEND_URL", "https://studysync-ai-edu.vercel.app")
    get_settings.cache_clear()
    monkeypatch.setattr(httpx, "Client", DummyClient)

    try:
        # Both users request password resets via Resend HTTPS API
        r_alice = client.post("/api/v1/auth/forgot-password", json={"email": "Alice.Reset@test.edu"})
        r_bob = client.post("/api/v1/auth/forgot-password", json={"email": "bob.reset@test.edu"})
        assert r_alice.status_code == 200
        assert r_bob.status_code == 200
        assert len(sent_requests) == 2

        alice_req, bob_req = sent_requests[0], sent_requests[1]
        assert alice_req["url"] == "https://api.resend.com/emails"
        assert alice_req["headers"]["Authorization"] == "Bearer re_test_key_123"
        assert alice_req["json"]["to"] == ["alice.reset@test.edu"]
        assert bob_req["json"]["to"] == ["bob.reset@test.edu"]
        assert "noreply@studysync.edu" in alice_req["json"]["from"]

        alice_match = re.search(
            r"https://studysync-ai-edu\.vercel\.app/reset-password\?token=([^\s<]+)",
            alice_req["json"]["text"],
        )
        bob_match = re.search(
            r"https://studysync-ai-edu\.vercel\.app/reset-password\?token=([^\s<]+)",
            bob_req["json"]["text"],
        )
        assert alice_match and bob_match
        alice_token = alice_match.group(1)
        bob_token = bob_match.group(1)
        assert alice_token != bob_token

        # Reset Alice's password using Alice's token
        reset_res = client.post(
            "/api/v1/auth/reset-password",
            json={
                "token": alice_token,
                "new_password": "NewAlicePassword!9",
                "confirm_password": "NewAlicePassword!9",
            },
        )
        assert reset_res.status_code == 200

        # Token cannot be reused
        reuse_res = client.post(
            "/api/v1/auth/reset-password",
            json={
                "token": alice_token,
                "new_password": "AnotherPassword!9",
                "confirm_password": "AnotherPassword!9",
            },
        )
        assert reuse_res.status_code == 400

        # Alice logs in with new password, old password fails, Bob's original password still works
        assert client.post("/api/v1/auth/login", json={"email": "alice.reset@test.edu", "password": "Password123!"}).status_code == 401
        assert client.post("/api/v1/auth/login", json={"email": "alice.reset@test.edu", "password": "NewAlicePassword!9"}).status_code == 200
        assert client.post("/api/v1/auth/login", json={"email": "bob.reset@test.edu", "password": "Password123!"}).status_code == 200
    finally:
        get_settings.cache_clear()

