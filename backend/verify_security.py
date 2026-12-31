"""Local-only regression checks. Use disposable credentials and storage."""
import os
import secrets
import tempfile
from unittest.mock import patch

temp = tempfile.TemporaryDirectory()
for key in ("TURSO_DATABASE_URL","TURSO_AUTH_TOKEN","RENDER","VERCEL","SECRET_KEY","SAIKO_REQUIRE_EXISTING_DB"):
    os.environ.pop(key,None)
pw = secrets.token_urlsafe(32)
os.environ.update(DATA_DIR=temp.name, SAIKO_DB_MODE="local", ADMIN_PASSWORD=pw,
                  OWNER_PROFILE_HASH="", HTTPS="1")
import app as m

client = m.app.test_client()
headers = {"X-Requested-With":"saiko"}
body = dict(code="998", number=m.OWNER[4:], password=pw)
def sign_in():
    response = client.post("/api/login?entry=1", headers=headers, json=body)
    assert response.status_code == 200, response.status_code
    assert "no-store" in response.headers["Cache-Control"]
    cookie = response.headers["Set-Cookie"]
    assert all(flag in cookie for flag in ("Secure", "HttpOnly", "SameSite=Lax"))

sign_in()
assert client.get("/api/me?entry=1").status_code == 200
assert client.post("/api/logout",headers={**headers,"Sec-Fetch-Site":"cross-site"}).status_code == 403
assert client.post("/api/logout").status_code == 400
assert client.post("/api/logout",headers=headers).status_code == 200
with m.app.app_context():
    assert m.row("SELECT COUNT(*) AS n FROM admin_sessions")["n"] == 0
sign_in()
with patch.object(m, "now", return_value=m.now()+m.ADMIN_SESSION_SECONDS+1):
    assert client.get("/api/me?entry=1").status_code == 401
with m.app.app_context():
    # Test only the database window, without sending invalid credentials.
    for _ in range(m.MAX_TRIES_LOGIN):
        with m.app.test_request_context():
            assert m.reserve_login("fixture")
    with m.app.test_request_context():
        assert m.reserve_login("fixture") is None
    with m.app.test_request_context():
        assert m.reserve_login("other-student")
    with patch.object(m,"now",return_value=m.now()+m.BLOCK_SECONDS+1):
        with m.app.test_request_context():
            assert m.reserve_login("fixture")
print("PASS secure cookie, request checks, logout, admin expiry and shared window")
