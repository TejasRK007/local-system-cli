import json
import os
import urllib.parse
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient

from app.server import app
from app.tools.email_tools import (
    email_get_account,
    email_link_google_oauth,
    _refresh_google_token_if_needed,
    _trash_gmail_api_message,
    email_bulk_cleanup,
)
from app.tools.calendar_tools import _get_active_google_access_token

client = TestClient(app)


def test_google_auth_status_unconfigured():
    with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "", "GOOGLE_CLIENT_SECRET": ""}):
        res = client.get("/api/auth/google/status")
        assert res.status_code == 200
        data = res.json()
        assert data["configured"] is False


def test_google_auth_status_configured():
    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": "test-client-id.apps.googleusercontent.com",
            "GOOGLE_CLIENT_SECRET": "test-secret",
            "GOOGLE_REDIRECT_URI": "http://localhost:8000/api/auth/google/callback",
        },
    ):
        res = client.get("/api/auth/google/status")
        assert res.status_code == 200
        data = res.json()
        assert data["configured"] is True
        assert data["client_id"] == "test-client-id.apps.googleusercontent.com"
        assert data["redirect_uri"] == "http://localhost:8000/api/auth/google/callback"


def test_google_login_missing_client_id_raises_400():
    with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": ""}):
        res = client.get("/api/auth/google/login", follow_redirects=False)
        assert res.status_code == 400
        assert "GOOGLE_CLIENT_ID" in res.json()["detail"]


def test_google_login_generates_correct_oauth_url_and_scopes():
    client_id = "test-client-123.apps.googleusercontent.com"
    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": client_id,
            "GOOGLE_CLIENT_SECRET": "GOCSPX-secret",
            "GOOGLE_REDIRECT_URI": "http://localhost:8000/api/auth/google/callback",
        },
    ):
        res = client.get("/api/auth/google/login", follow_redirects=False)
        assert res.status_code == 302
        redirect_url = res.headers["location"]
        assert redirect_url.startswith("https://accounts.google.com/o/oauth2/v2/auth?")

        parsed = urllib.parse.urlparse(redirect_url)
        params = urllib.parse.parse_qs(parsed.query)

        assert params["client_id"][0] == client_id
        assert params["redirect_uri"][0] == "http://localhost:8000/api/auth/google/callback"
        assert params["response_type"][0] == "code"
        assert params["access_type"][0] == "offline"
        assert params["prompt"][0] == "consent"

        scopes = params["scope"][0].split(" ")
        assert "openid" in scopes
        assert "email" in scopes
        assert "profile" in scopes
        assert "https://www.googleapis.com/auth/gmail.modify" in scopes
        assert "https://www.googleapis.com/auth/gmail.send" in scopes
        assert "https://www.googleapis.com/auth/calendar.events" in scopes


def test_google_callback_handles_error():
    res = client.get(
        "/api/auth/google/callback?error=access_denied", follow_redirects=False
    )
    assert res.status_code == 302
    assert "google_error=access_denied" in res.headers["location"]


def test_google_callback_successful_exchange_and_account_linking():
    fake_token_response = json.dumps({
        "access_token": "ya29.fake-live-access-token",
        "refresh_token": "1//fake-live-refresh-token",
        "expires_in": 3600,
        "token_type": "Bearer",
    }).encode("utf-8")

    fake_userinfo_response = json.dumps({
        "email": "developer.real@gmail.com",
        "name": "Developer Real",
        "verified_email": True,
    }).encode("utf-8")

    def mock_urlopen(req, timeout=None):
        mock_resp = MagicMock()
        mock_resp.__enter__.return_value = mock_resp
        url = req.full_url if hasattr(req, "full_url") else str(req)
        if "oauth2.googleapis.com/token" in url:
            mock_resp.read.return_value = fake_token_response
        elif "oauth2/v2/userinfo" in url:
            mock_resp.read.return_value = fake_userinfo_response
        elif "gmail/v1/users/me/messages" in url:
            mock_resp.read.return_value = json.dumps({"messages": []}).encode("utf-8")
        else:
            mock_resp.read.return_value = b"{}"
        return mock_resp

    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": "test-client-id",
            "GOOGLE_CLIENT_SECRET": "test-client-secret",
            "GOOGLE_REDIRECT_URI": "http://localhost:8000/api/auth/google/callback",
        },
    ):
        with patch("urllib.request.urlopen", side_effect=mock_urlopen):
            res = client.get(
                "/api/auth/google/callback?code=fake-auth-code-12345",
                follow_redirects=False,
            )
            assert res.status_code == 302
            loc = res.headers["location"]
            assert "google_auth=success" in loc
            assert "developer.real%40gmail.com" in loc or "developer.real@gmail.com" in loc

    # Check connected account state in SQLite
    acc = email_get_account()
    assert acc["connected"] is True
    assert acc["account_type"] == "google_oauth"
    assert acc["email"] == "developer.real@gmail.com"
    assert acc["is_oauth"] is True


def test_calendar_inherits_google_oauth_token():
    # Link test account
    email_link_google_oauth(
        email_address="calendar.user@gmail.com",
        access_token="ya29.calendar-test-token",
        refresh_token="1//calendar-refresh-token",
        expires_in=3600,
    )

    token = _get_active_google_access_token()
    assert token == "ya29.calendar-test-token"


def test_google_token_refresh_flow():
    email_link_google_oauth(
        email_address="refresh.user@gmail.com",
        access_token="old-expired-token",
        refresh_token="valid-refresh-token",
        expires_in=-100,  # expired in the past
    )

    fake_refresh_response = json.dumps({
        "access_token": "ya29.brand-new-refreshed-token",
        "expires_in": 3600,
    }).encode("utf-8")

    mock_resp = MagicMock()
    mock_resp.__enter__.return_value = mock_resp
    mock_resp.read.return_value = fake_refresh_response

    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": "client-id",
            "GOOGLE_CLIENT_SECRET": "client-secret",
        },
    ):
        with patch("urllib.request.urlopen", return_value=mock_resp):
            refreshed = _refresh_google_token_if_needed({
                "email": "refresh.user@gmail.com",
                "access_token": "old-expired-token",
                "refresh_token": "valid-refresh-token",
                "token_expiry": "2020-01-01T00:00:00",
            })
            assert refreshed == "ya29.brand-new-refreshed-token"


def test_disconnect_google_account_restores_sandbox():
    res = client.post(
        "/api/email/account",
        json={"email": "demo.executive@local.ai", "account_type": "demo"},
    )
    assert res.status_code == 200
    acc = email_get_account()
    assert acc["account_type"] == "demo"
    assert acc["email"] == "demo.executive@local.ai"


def test_gmail_api_trash_invocation():
    account = {
        "email": "test@gmail.com",
        "access_token": "valid-token",
        "refresh_token": "refresh-token",
    }

    mock_resp = MagicMock()
    mock_resp.__enter__.return_value = mock_resp
    mock_resp.status = 200
    mock_resp.read.return_value = b"{}"

    with patch("urllib.request.urlopen", return_value=mock_resp) as mock_urlopen:
        ok = _trash_gmail_api_message(account, "msg-12345")
        assert ok is True
        assert mock_urlopen.called
        req = mock_urlopen.call_args[0][0]
        assert "gmail/v1/users/me/messages/msg-12345/trash" in req.full_url
        assert req.headers["Authorization"] == "Bearer valid-token"


def test_google_callback_syncs_calendar_events_automatically(tmp_path, monkeypatch):
    import app.database as db
    from datetime import datetime, timedelta, timezone

    test_db = tmp_path / "test_oauth_cal_cb.db"
    monkeypatch.setattr(db, "DB_PATH", test_db)
    monkeypatch.setenv("AGENT_DB_PATH", str(test_db))
    db.init_db(test_db)

    tomorrow_utc = (datetime.now(timezone.utc) + timedelta(days=1)).replace(
        hour=10, minute=0, second=0, microsecond=0
    )
    tomorrow_end_utc = tomorrow_utc + timedelta(hours=1)
    all_day_str = (datetime.now().date() + timedelta(days=2)).strftime("%Y-%m-%d")
    all_day_end_str = (datetime.now().date() + timedelta(days=3)).strftime("%Y-%m-%d")

    fake_token_response = json.dumps({
        "access_token": "ya29.cal-cb-access-token",
        "refresh_token": "1//cal-cb-refresh-token",
        "expires_in": 3600,
        "token_type": "Bearer",
    }).encode("utf-8")

    fake_userinfo_response = json.dumps({
        "email": "cal.callback.user@gmail.com",
        "name": "Calendar User",
        "verified_email": True,
    }).encode("utf-8")

    fake_calendar_response = json.dumps({
        "items": [
            {
                "id": "gcal-ev-101",
                "summary": "Product Architecture Review",
                "description": "Synced from Google Calendar",
                "start": {"dateTime": tomorrow_utc.strftime("%Y-%m-%dT%H:%M:%SZ")},
                "end": {"dateTime": tomorrow_end_utc.strftime("%Y-%m-%dT%H:%M:%SZ")},
            },
            {
                "id": "gcal-ev-102",
                "summary": "All-Hands Day",
                "start": {"date": all_day_str},
                "end": {"date": all_day_end_str},
            },
        ]
    }).encode("utf-8")

    seen_calendar_auth_headers = []

    def mock_urlopen(req, timeout=None):
        mock_resp = MagicMock()
        mock_resp.__enter__.return_value = mock_resp
        url = req.full_url if hasattr(req, "full_url") else str(req)
        if "oauth2.googleapis.com/token" in url:
            mock_resp.read.return_value = fake_token_response
        elif "oauth2/v2/userinfo" in url:
            mock_resp.read.return_value = fake_userinfo_response
        elif "gmail/v1/users/me/messages" in url:
            mock_resp.read.return_value = json.dumps({"messages": []}).encode("utf-8")
        elif "googleapis.com/calendar/v3/calendars/primary/events" in url:
            seen_calendar_auth_headers.append(req.headers.get("Authorization"))
            mock_resp.read.return_value = fake_calendar_response
        else:
            mock_resp.read.return_value = b"{}"
        return mock_resp

    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": "test-client-id",
            "GOOGLE_CLIENT_SECRET": "test-client-secret",
            "GOOGLE_REDIRECT_URI": "http://localhost:8000/api/auth/google/callback",
        },
    ):
        with patch("urllib.request.urlopen", side_effect=mock_urlopen):
            res = client.get(
                "/api/auth/google/callback?code=fake-cal-auth-code",
                follow_redirects=False,
            )
            assert res.status_code == 302
            loc = res.headers["location"]
            assert "google_auth=success" in loc
            assert "cal_synced=1" in loc
            assert "cal_count=2" in loc

    assert seen_calendar_auth_headers == ["Bearer ya29.cal-cb-access-token"]

    ev_res = client.get("/api/calendar/events")
    assert ev_res.status_code == 200
    titles = [ev["title"] for ev in ev_res.json()["events"]]
    assert "Product Architecture Review" in titles
    assert "All-Hands Day" in titles


def test_google_calendar_rest_sync_reuses_token_upserts_and_prunes(tmp_path, monkeypatch):
    import app.database as db
    from datetime import datetime, timedelta
    from app.tools.calendar_tools import calendar_create_event, calendar_list_events

    test_db = tmp_path / "test_cal_upsert.db"
    monkeypatch.setattr(db, "DB_PATH", test_db)
    monkeypatch.setenv("AGENT_DB_PATH", str(test_db))
    db.init_db(test_db)

    local_start = (datetime.now().astimezone() + timedelta(days=1)).replace(
        hour=8, minute=0, second=0, microsecond=0
    )
    calendar_create_event(
        title="Local Dentist",
        start_time=local_start.strftime("%Y-%m-%dT%H:%M:%S"),
        end_time=(local_start + timedelta(hours=1)).strftime("%Y-%m-%dT%H:%M:%S"),
        description="Private local appointment",
    )

    email_link_google_oauth(
        email_address="sync.user@gmail.com",
        access_token="ya29.shared-oauth-token",
        refresh_token="1//shared-refresh",
        expires_in=3600,
    )

    ev1_start = (datetime.now().astimezone() + timedelta(days=1)).replace(
        hour=14, minute=0, second=0, microsecond=0
    )
    ev2_start = (datetime.now().astimezone() + timedelta(days=2)).replace(
        hour=16, minute=0, second=0, microsecond=0
    )

    payload_round_1 = {
        "items": [
            {
                "id": "evt-1",
                "summary": "Morning Sync",
                "description": "Round 1",
                "start": {"dateTime": ev1_start.isoformat()},
                "end": {"dateTime": (ev1_start + timedelta(hours=1)).isoformat()},
            },
            {
                "id": "evt-2",
                "summary": "Design Review",
                "description": "Will be removed remotely",
                "start": {"dateTime": ev2_start.isoformat()},
                "end": {"dateTime": (ev2_start + timedelta(hours=1)).isoformat()},
            },
        ]
    }
    payload_round_2 = {
        "items": [
            {
                "id": "evt-1",
                "summary": "Morning Sync (Rescheduled)",
                "description": "Round 2",
                "start": {"dateTime": (ev1_start + timedelta(hours=1)).isoformat()},
                "end": {"dateTime": (ev1_start + timedelta(hours=2)).isoformat()},
            }
        ]
    }

    current_payload = [payload_round_1]

    def mock_urlopen(req, timeout=None):
        assert req.headers.get("Authorization") == "Bearer ya29.shared-oauth-token"
        mock_resp = MagicMock()
        mock_resp.__enter__.return_value = mock_resp
        mock_resp.read.return_value = json.dumps(current_payload[0]).encode("utf-8")
        return mock_resp

    with patch("urllib.request.urlopen", side_effect=mock_urlopen):
        res1 = client.post("/api/calendar/google/sync", json={"calendar_id_or_url": "primary"})
        assert res1.status_code == 200
        assert res1.json()["synced_count"] == 2

        current_payload[0] = payload_round_2
        res2 = client.post("/api/calendar/google/sync", json={"calendar_id_or_url": "primary"})
        assert res2.status_code == 200
        assert res2.json()["synced_count"] == 1

    titles = [ev["title"] for ev in calendar_list_events()["events"]]
    assert "Local Dentist" in titles
    assert "Morning Sync (Rescheduled)" in titles
    assert "Morning Sync" not in titles
    assert "Design Review" not in titles

    # Disconnecting back to demo clears remote Google events & stops returning Google token, keeping local events
    disc_res = client.post(
        "/api/email/account",
        json={"email": "demo.executive@local.ai", "account_type": "demo"},
    )
    assert disc_res.status_code == 200
    assert _get_active_google_access_token() == ""
    titles_after_disconnect = [ev["title"] for ev in calendar_list_events()["events"]]
    assert titles_after_disconnect == ["Local Dentist"]


def test_google_calendar_401_refreshes_oauth_token_automatically(tmp_path, monkeypatch):
    import io
    import urllib.error
    import app.database as db
    from datetime import datetime, timedelta

    test_db = tmp_path / "test_cal_401.db"
    monkeypatch.setattr(db, "DB_PATH", test_db)
    monkeypatch.setenv("AGENT_DB_PATH", str(test_db))
    db.init_db(test_db)

    email_link_google_oauth(
        email_address="retry.user@gmail.com",
        access_token="ya29.stale-access-token",
        refresh_token="1//valid-refresh-token",
        expires_in=3600,
    )

    ev_start = (datetime.now().astimezone() + timedelta(days=1)).replace(
        hour=11, minute=0, second=0, microsecond=0
    )

    def mock_urlopen(req, timeout=None):
        url = req.full_url if hasattr(req, "full_url") else str(req)
        if "oauth2.googleapis.com/token" in url:
            mock_resp = MagicMock()
            mock_resp.__enter__.return_value = mock_resp
            mock_resp.read.return_value = json.dumps({
                "access_token": "ya29.fresh-refreshed-cal-token",
                "expires_in": 3600,
            }).encode("utf-8")
            return mock_resp

        auth_header = req.headers.get("Authorization")
        if auth_header == "Bearer ya29.stale-access-token":
            raise urllib.error.HTTPError(
                url,
                401,
                "Unauthorized",
                hdrs=None,
                fp=io.BytesIO(b'{"error": {"message": "Invalid Credentials"}}'),
            )

        assert auth_header == "Bearer ya29.fresh-refreshed-cal-token"
        mock_resp = MagicMock()
        mock_resp.__enter__.return_value = mock_resp
        mock_resp.read.return_value = json.dumps({
            "items": [
                {
                    "id": "evt-refresh-1",
                    "summary": "Recovered Meeting",
                    "start": {"dateTime": ev_start.isoformat()},
                    "end": {"dateTime": (ev_start + timedelta(hours=1)).isoformat()},
                }
            ]
        }).encode("utf-8")
        return mock_resp

    with patch.dict(
        os.environ,
        {
            "GOOGLE_CLIENT_ID": "test-client-id",
            "GOOGLE_CLIENT_SECRET": "test-client-secret",
        },
    ):
        with patch("urllib.request.urlopen", side_effect=mock_urlopen):
            res = client.post("/api/calendar/google/sync", json={"calendar_id_or_url": "primary"})
            assert res.status_code == 200
            data = res.json()
            assert data["success"] is True
            assert data["events"][0]["title"] == "Recovered Meeting"
