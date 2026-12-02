"""
Calendar & Scheduling Automation Tools (Milestone 8).

Provides calendar event inspection (LOW risk), overlap/conflict checking (LOW risk),
and event creation (MEDIUM risk requiring human approval).
"""

import sqlite3
import ssl
from pathlib import Path
from typing import Any, Optional

import app.database as db


def _get_ssl_context() -> Optional[ssl.SSLContext]:
    """Return an SSL context backed by certifi CA bundle when available."""
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return None


def _get_db_connection() -> sqlite3.Connection:
    db_path = Path(db.DB_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_calendar_table() -> None:
    """Ensure calendar events table exists."""
    conn = _get_db_connection()
    try:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS calendar_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    start_time TEXT NOT NULL,
                    end_time TEXT NOT NULL,
                    description TEXT,
                    source TEXT DEFAULT 'local',
                    google_event_id TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cols = [r["name"] for r in conn.execute("PRAGMA table_info(calendar_events)").fetchall()]
            if "source" not in cols:
                conn.execute("ALTER TABLE calendar_events ADD COLUMN source TEXT DEFAULT 'local'")
            if "google_event_id" not in cols:
                conn.execute("ALTER TABLE calendar_events ADD COLUMN google_event_id TEXT")
            if "recurrence" not in cols:
                conn.execute("ALTER TABLE calendar_events ADD COLUMN recurrence TEXT DEFAULT 'none'")
    finally:
        conn.close()


def _get_active_google_access_token() -> str:
    """Retrieve active Google OAuth access token if user authenticated via Google OAuth."""
    try:
        from app.tools.email_tools import _refresh_google_token_if_needed
        conn = _get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                "SELECT * FROM email_accounts WHERE account_type = 'google_oauth' AND is_connected = 1 ORDER BY id DESC LIMIT 1"
            )
            row = cur.fetchone()
            if row:
                return _refresh_google_token_if_needed(dict(row))
        finally:
            conn.close()
    except Exception:
        pass
    return ""


def calendar_list_events(
    start_date: Optional[str] = None, end_date: Optional[str] = None
) -> dict[str, Any]:
    """
    List calendar events within an optional time range (LOW risk).
    """
    _ensure_calendar_table()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        if start_date and end_date:
            cur.execute(
                "SELECT id, title, start_time, end_time, description, source, recurrence FROM calendar_events "
                "WHERE start_time >= ? AND start_time <= ? ORDER BY start_time ASC",
                (start_date, end_date),
            )
        elif start_date:
            cur.execute(
                "SELECT id, title, start_time, end_time, description, source, recurrence FROM calendar_events "
                "WHERE start_time >= ? ORDER BY start_time ASC",
                (start_date,),
            )
        else:
            cur.execute(
                "SELECT id, title, start_time, end_time, description, source, recurrence "
                "FROM calendar_events ORDER BY start_time ASC"
            )
        rows = [dict(r) for r in cur.fetchall()]
        return {
            "success": True,
            "count": len(rows),
            "events": rows,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "status": "EXECUTION_FAILURE",
        }
    finally:
        conn.close()


def calendar_check_conflict(start_time: str, end_time: str) -> dict[str, Any]:
    """
    Check if a proposed timeslot conflicts with existing events (LOW risk).
    """
    _ensure_calendar_table()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        # Overlap condition: start < existing.end AND end > existing.start
        cur.execute(
            """
            SELECT id, title, start_time, end_time FROM calendar_events
            WHERE start_time < ? AND end_time > ?
            """,
            (end_time, start_time),
        )
        conflicts = [dict(r) for r in cur.fetchall()]
        has_conflict = len(conflicts) > 0
        return {
            "success": True,
            "has_conflict": has_conflict,
            "conflicts_count": len(conflicts),
            "conflicts": conflicts,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "status": "EXECUTION_FAILURE",
        }
    finally:
        conn.close()


def _build_rrule_and_occurrences(
    start_dt: Any,
    end_dt: Any,
    frequency: str = "none",
    weekdays: Optional[list[str]] = None,
    repeat_until: Optional[str] = None,
) -> tuple[str, str, list[tuple[str, str]]]:
    """
    Build an RFC 5545 RRULE string (for Google Calendar) and expand local occurrences.
    Returns (rrule_str, human_label, [(start_iso, end_iso), ...]).
    """
    from datetime import datetime, timedelta
    import calendar as py_cal

    freq_clean = (frequency or "none").lower().strip()
    duration = end_dt - start_dt
    single = [(start_dt.strftime("%Y-%m-%dT%H:%M:%S"), end_dt.strftime("%Y-%m-%dT%H:%M:%S"))]

    if freq_clean in ("", "none"):
        return "", "none", single

    # Determine end boundary
    until_dt: Optional[datetime] = None
    if repeat_until and repeat_until.strip():
        try:
            u_str = repeat_until.strip()[:10]
            until_dt = datetime.strptime(u_str, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        except Exception:
            until_dt = None

    if until_dt is None:
        if freq_clean in ("daily", "weekdays", "weekends"):
            until_dt = start_dt + timedelta(days=30)
        elif freq_clean == "weekly":
            until_dt = start_dt + timedelta(days=60)
        else:
            until_dt = start_dt + timedelta(days=180)

    until_utc_str = until_dt.strftime("%Y%m%dT235959Z")
    day_map = {"MO": 0, "TU": 1, "WE": 2, "TH": 3, "FR": 4, "SA": 5, "SU": 6}
    rev_day = {0: "MO", 1: "TU", 2: "WE", 3: "TH", 4: "FR", 5: "SA", 6: "SU"}

    occurrences: list[tuple[str, str]] = []
    max_occ = 60

    if freq_clean == "daily":
        rrule = f"RRULE:FREQ=DAILY;UNTIL={until_utc_str}"
        label = "Daily"
        cur = start_dt
        while cur <= until_dt and len(occurrences) < max_occ:
            occurrences.append((cur.strftime("%Y-%m-%dT%H:%M:%S"), (cur + duration).strftime("%Y-%m-%dT%H:%M:%S")))
            cur += timedelta(days=1)

    elif freq_clean == "weekdays":
        rrule = f"RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL={until_utc_str}"
        label = "Weekdays (Mon-Fri)"
        cur = start_dt
        while cur <= until_dt and len(occurrences) < max_occ:
            if cur.weekday() < 5:
                occurrences.append((cur.strftime("%Y-%m-%dT%H:%M:%S"), (cur + duration).strftime("%Y-%m-%dT%H:%M:%S")))
            cur += timedelta(days=1)

    elif freq_clean == "weekends":
        rrule = f"RRULE:FREQ=WEEKLY;BYDAY=SA,SU;UNTIL={until_utc_str}"
        label = "Weekends (Sat-Sun)"
        cur = start_dt
        while cur <= until_dt and len(occurrences) < max_occ:
            if cur.weekday() >= 5:
                occurrences.append((cur.strftime("%Y-%m-%dT%H:%M:%S"), (cur + duration).strftime("%Y-%m-%dT%H:%M:%S")))
            cur += timedelta(days=1)

    elif freq_clean == "weekly":
        clean_days = [d.upper()[:2] for d in (weekdays or []) if d.upper()[:2] in day_map]
        if not clean_days:
            clean_days = [rev_day[start_dt.weekday()]]
        target_idxs = {day_map[d] for d in clean_days}
        rrule = f"RRULE:FREQ=WEEKLY;BYDAY={','.join(clean_days)};UNTIL={until_utc_str}"
        label = f"Weekly ({', '.join(clean_days)})"
        cur = start_dt
        while cur <= until_dt and len(occurrences) < max_occ:
            if cur.weekday() in target_idxs:
                occurrences.append((cur.strftime("%Y-%m-%dT%H:%M:%S"), (cur + duration).strftime("%Y-%m-%dT%H:%M:%S")))
            cur += timedelta(days=1)

    elif freq_clean == "monthly":
        rrule = f"RRULE:FREQ=MONTHLY;UNTIL={until_utc_str}"
        label = f"Monthly (Day {start_dt.day})"
        cur = start_dt
        while cur <= until_dt and len(occurrences) < max_occ:
            occurrences.append((cur.strftime("%Y-%m-%dT%H:%M:%S"), (cur + duration).strftime("%Y-%m-%dT%H:%M:%S")))
            next_m = cur.month + 1
            next_y = cur.year + (1 if next_m > 12 else 0)
            next_m = 1 if next_m > 12 else next_m
            max_d = py_cal.monthrange(next_y, next_m)[1]
            cur = cur.replace(year=next_y, month=next_m, day=min(start_dt.day, max_d))
    else:
        return "", "none", single

    return rrule, label, (occurrences or single)


def calendar_create_event(
    title: str,
    start_time: str,
    end_time: str,
    description: str = "",
    _skip_google_push: bool = False,
    frequency: str = "none",
    weekdays: Optional[list[str]] = None,
    repeat_until: Optional[str] = None,
) -> dict[str, Any]:
    """
    Create a new calendar appointment (supports recurrence, past-date validation, and Google Calendar RRULE sync).
    """
    from datetime import datetime, timedelta

    if not title or not title.strip():
        return {
            "success": False,
            "error": "Event title cannot be empty.",
            "status": "VALIDATION_FAILURE",
        }

    try:
        s_clean = start_time.strip().replace("Z", "")[:19]
        e_clean = end_time.strip().replace("Z", "")[:19]
        if len(s_clean) == 16:
            s_clean += ":00"
        if len(e_clean) == 16:
            e_clean += ":00"
        start_dt = datetime.fromisoformat(s_clean)
        end_dt = datetime.fromisoformat(e_clean)
    except Exception:
        return {
            "success": False,
            "error": "Invalid date/time format.",
            "status": "VALIDATION_FAILURE",
        }

    if end_dt <= start_dt:
        return {
            "success": False,
            "error": "End time must be after start time.",
            "status": "VALIDATION_FAILURE",
        }

    if not _skip_google_push and start_dt < (datetime.now() - timedelta(minutes=2)):
        return {
            "success": False,
            "error": "Cannot schedule an event in the past. Please select a current or future date/time.",
            "status": "VALIDATION_FAILURE",
        }

    rrule, rec_label, occurrences = _build_rrule_and_occurrences(
        start_dt, end_dt, frequency=frequency, weekdays=weekdays, repeat_until=repeat_until
    )

    _ensure_calendar_table()
    google_synced = False
    google_event_id = None
    google_sync_note = ""

    # Real-time push to Google Calendar if user is connected via Google OAuth
    if not _skip_google_push and _get_active_google_access_token():
        g_res = calendar_create_google_event(
            title=title.strip(),
            start_time=occurrences[0][0],
            end_time=occurrences[0][1],
            description=description.strip(),
            recurrence_rrule=rrule,
        )
        if g_res.get("success"):
            google_synced = True
            google_event_id = g_res.get("google_event_id")
        else:
            google_sync_note = g_res.get("error", "")

    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        created_ids: list[int] = []
        with conn:
            for occ_start, occ_end in occurrences:
                cur.execute(
                    """
                    INSERT INTO calendar_events (title, start_time, end_time, description, source, google_event_id, recurrence)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        title.strip(),
                        occ_start,
                        occ_end,
                        description.strip(),
                        "google" if google_synced else "local",
                        google_event_id,
                        rec_label,
                    ),
                )
                if cur.lastrowid:
                    created_ids.append(int(cur.lastrowid))

        return {
            "success": True,
            "event_id": created_ids[0] if created_ids else None,
            "created_count": len(created_ids),
            "title": title,
            "start_time": occurrences[0][0],
            "end_time": occurrences[0][1],
            "recurrence": rec_label,
            "rrule": rrule,
            "google_synced": google_synced,
            "google_event_id": google_event_id,
            "google_sync_note": google_sync_note,
            "status": "EVENT_CREATED",
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "status": "EXECUTION_FAILURE",
        }
    finally:
        conn.close()


def calendar_delete_event(event_id: int, delete_series: bool = False) -> dict[str, Any]:
    """Delete a single calendar event by ID, or an entire recurring series if delete_series=True."""
    _ensure_calendar_table()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT id, title, recurrence, google_event_id FROM calendar_events WHERE id = ?",
            (event_id,),
        )
        row = cur.fetchone()
        if not row:
            return {"success": False, "error": "Event not found.", "deleted_count": 0}

        title = row["title"]
        recurrence = row["recurrence"] or "none"
        google_event_id = row["google_event_id"]

        # Delete from Google Calendar if linked and deleting series (or standalone Google event)
        if google_event_id and (delete_series or recurrence in ("", "none")):
            tok = _get_active_google_access_token()
            if tok:
                try:
                    import httpx
                    httpx.delete(
                        f"https://www.googleapis.com/calendar/v3/calendars/primary/events/{urllib.parse.quote(str(google_event_id))}",
                        headers={"Authorization": f"Bearer {tok}"},
                        timeout=10.0,
                    )
                except Exception:
                    pass

        with conn:
            if delete_series and recurrence not in ("", "none"):
                d_cur = conn.execute(
                    "DELETE FROM calendar_events WHERE title = ? AND recurrence = ?",
                    (title, recurrence),
                )
            else:
                d_cur = conn.execute("DELETE FROM calendar_events WHERE id = ?", (event_id,))
            deleted_count = d_cur.rowcount

        return {
            "success": True,
            "event_id": event_id,
            "deleted_count": deleted_count,
            "series_deleted": bool(delete_series and recurrence not in ("", "none")),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
    finally:
        conn.close()


def parse_calendar_event_request(text: str) -> dict[str, str]:
    """
    Extracts title, start_time, and end_time ISO strings from natural language prompts
    such as 'add one more event on 10:20 AM on 9th october' or 'schedule meeting tomorrow at 3 PM'.
    """
    import re
    from datetime import datetime, timedelta

    now = datetime.now()
    text_lower = text.lower()

    # 1. Date parsing
    target_date = now.date()
    months = {
        "january": 1,
        "february": 2,
        "march": 3,
        "april": 4,
        "may": 5,
        "june": 6,
        "july": 7,
        "august": 8,
        "september": 9,
        "october": 10,
        "november": 11,
        "december": 12,
        "jan": 1,
        "feb": 2,
        "mar": 3,
        "apr": 4,
        "jun": 6,
        "jul": 7,
        "aug": 8,
        "sep": 9,
        "sept": 9,
        "oct": 10,
        "nov": 11,
        "dec": 12,
    }

    month_keys = "|".join(sorted(months.keys(), key=len, reverse=True))
    m_date1 = re.search(rf"\b(\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?({month_keys})\b", text_lower)
    m_date2 = re.search(rf"\b({month_keys})\s+(\d{{1,2}})(?:st|nd|rd|th)?\b", text_lower)

    if m_date1:
        day = int(m_date1.group(1))
        month = months[m_date1.group(2)]
        try:
            target_date = target_date.replace(month=month, day=day)
        except ValueError:
            pass
    elif m_date2:
        month = months[m_date2.group(1)]
        day = int(m_date2.group(2))
        try:
            target_date = target_date.replace(month=month, day=day)
        except ValueError:
            pass
    elif "tomorrow" in text_lower:
        target_date = target_date + timedelta(days=1)

    # 2. Time parsing
    hour = 10
    minute = 0
    m_time = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b", text_lower)
    if not m_time:
        m_time = re.search(r"\b(?:at|on)\s+(\d{1,2}):(\d{2})\b", text_lower)

    if m_time:
        hour = int(m_time.group(1))
        minute = int(m_time.group(2)) if m_time.group(2) else 0
        ampm = m_time.group(3).lower() if len(m_time.groups()) >= 3 and m_time.group(3) else None
        if ampm == "pm" and hour < 12:
            hour += 12
        elif ampm == "am" and hour == 12:
            hour = 0

    dt_start = datetime(target_date.year, target_date.month, target_date.day, hour, minute)
    dt_end = dt_start + timedelta(hours=1)

    # 3. Title parsing
    title = "Scheduled Event"
    m_title = re.search(r"\b(?:called|named|titled)\s+[\"']?([^\"'\n]+)[\"']?", text, re.IGNORECASE)
    if not m_title:
        pattern = (
            r"\b(?:meeting|event)\s+(?:with|for|about)\s+"
            r"([a-zA-Z0-9_\s]+?)(?:\s+(?:on|at|tomorrow|today|\d)|$)"
        )
        m_title = re.search(pattern, text, re.IGNORECASE)
    if not m_title:
        m_title = re.search(
            r"\b(?:schedule|add|create)\s+([a-zA-Z0-9_\s]+?)(?:\s+(?:on|at|tomorrow|today|\d)|$)",
            text,
            re.IGNORECASE,
        )

    if m_title and len(m_title.group(1).strip()) > 2:
        extracted = m_title.group(1).strip()
        cleaned_cand = re.sub(
            r"^(?:one\s+more\s+|an?\s+|new\s+)", "", extracted, flags=re.I
        ).strip()
        if cleaned_cand.lower() not in ["event", "meeting", "reminder", "appointment"]:
            title = cleaned_cand.title()
        elif "on" in text_lower:
            title = f"Event on {target_date.strftime('%B %d')}"
    elif "on" in text_lower:
        title = f"Event on {target_date.strftime('%B %d')}"

    return {
        "title": title,
        "start_time": dt_start.strftime("%Y-%m-%dT%H:%M:00"),
        "end_time": dt_end.strftime("%Y-%m-%dT%H:%M:00"),
    }


def calendar_sync_google(
    calendar_id_or_url: str,
    api_key: Optional[str] = None,
    access_token: Optional[str] = None,
) -> dict[str, Any]:
    """
    Sync events from Google Calendar into local SQLite storage.
    Supports:
    1. Google Calendar REST API v3 via API key or OAuth Bearer token
    2. Google Calendar iCal / .ics private or public feed URLs
    """
    import json
    import os
    import re
    import urllib.parse
    import urllib.request
    from datetime import datetime

    _ensure_calendar_table()
    raw_source = calendar_id_or_url.strip()
    if not raw_source:
        return {
            "success": False,
            "error": "Google Calendar ID or Feed URL cannot be empty.",
            "status": "VALIDATION_FAILURE",
        }

    resolved_api_key = api_key or os.getenv("GOOGLE_CALENDAR_API_KEY")
    resolved_token = access_token or os.getenv("GOOGLE_ACCESS_TOKEN") or _get_active_google_access_token()

    parsed_events: list[dict[str, str]] = []

    # Case 1: Direct iCal / ICS Feed (Public or Secret iCal Address from Google Calendar Settings)
    if "calendar.google.com" in raw_source.lower() and (
        raw_source.lower().endswith(".ics") or "/ical/" in raw_source.lower()
    ) or (raw_source.lower().startswith("http") and raw_source.lower().endswith(".ics")):
        try:
            import httpx
            resp = httpx.get(
                raw_source,
                headers={"User-Agent": "LocalAgenticCalendarSync/1.0"},
                timeout=12.0,
                follow_redirects=True,
            )
            resp.raise_for_status()
            raw_ics = resp.text

            vevent_matches = re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", raw_ics, re.DOTALL)
            for block in vevent_matches:
                summary_m = re.search(r"SUMMARY(?::|;[^:]*:)(.*)", block)
                dtstart_m = re.search(r"DTSTART(?::|;[^:]*:)(.*)", block)
                dtend_m = re.search(r"DTEND(?::|;[^:]*:)(.*)", block)
                desc_m = re.search(r"DESCRIPTION(?::|;[^:]*:)(.*)", block)

                title = summary_m.group(1).strip() if summary_m else "Google Calendar Event"
                desc = desc_m.group(1).strip().replace("\\n", "\n") if desc_m else ""

                def _parse_ics_date(d_str: str) -> str:
                    s = d_str.strip().replace("Z", "")
                    if len(s) == 8:
                        return f"{s[:4]}-{s[4:6]}-{s[6:8]}T09:00:00"
                    if len(s) >= 15:
                        return f"{s[:4]}-{s[4:6]}-{s[6:8]}T{s[9:11]}:{s[11:13]}:{s[13:15]}"
                    return datetime.now().strftime("%Y-%m-%dT%H:00:00")

                if dtstart_m:
                    start_iso = _parse_ics_date(dtstart_m.group(1))
                else:
                    start_iso = datetime.now().strftime("%Y-%m-%dT%H:00:00")
                end_iso = _parse_ics_date(dtend_m.group(1)) if dtend_m else start_iso

                parsed_events.append({
                    "title": title,
                    "start_time": start_iso,
                    "end_time": end_iso,
                    "description": desc,
                })
        except Exception as e:
            return {
                "success": False,
                "error": f"Failed to retrieve Google Calendar iCal feed: {e}",
                "status": "NETWORK_FAILURE",
            }

    # Case 2: Google Calendar REST API v3
    else:
        cal_id = raw_source
        encoded_id = urllib.parse.quote(cal_id)

        now_iso = datetime.now().strftime("%Y-%m-%dT00:00:00Z")
        url = (
            f"https://www.googleapis.com/calendar/v3/calendars/{encoded_id}/events"
            f"?timeMin={now_iso}&singleEvents=true&orderBy=startTime&maxResults=50"
        )
        if resolved_api_key:
            url += f"&key={resolved_api_key}"

        headers = {"Accept": "application/json", "User-Agent": "LocalAgenticCalendarSync/1.0"}
        if resolved_token:
            headers["Authorization"] = f"Bearer {resolved_token}"

        try:
            import httpx
            resp = httpx.get(url, headers=headers, timeout=12.0)
            if resp.status_code >= 400:
                err_body = resp.text
                enable_url = ""
                m_url = re.search(r"https://console\.developers\.google\.com/[^\s\"']+", err_body)
                if m_url:
                    enable_url = m_url.group(0)
                msg = (
                    "Google Calendar API is disabled in your Google Cloud project. Enable it in Cloud Console and retry."
                    if enable_url or resp.status_code == 403
                    else f"Google Calendar API HTTP {resp.status_code}"
                )
                return {
                    "success": False,
                    "error": msg,
                    "enable_url": enable_url,
                    "status": "API_FAILURE",
                }
            data = resp.json()

            for item in data.get("items", []):
                title = item.get("summary") or "Untitled Event"
                start_obj = item.get("start", {})
                end_obj = item.get("end", {})
                start_raw = start_obj.get("dateTime") or start_obj.get("date") or ""
                end_raw = end_obj.get("dateTime") or end_obj.get("date") or ""

                start_clean = re.sub(r"[+-]\d{2}:\d{2}$|Z$", "", start_raw)
                end_clean = re.sub(r"[+-]\d{2}:\d{2}$|Z$", "", end_raw)
                if len(start_clean) == 10:
                    start_clean += "T09:00:00"
                if len(end_clean) == 10:
                    end_clean += "T10:00:00"

                parsed_events.append({
                    "title": title,
                    "start_time": start_clean,
                    "end_time": end_clean or start_clean,
                    "description": item.get("description") or "",
                })
        except urllib.error.HTTPError as he:
            err_body = ""
            try:
                err_body = he.read().decode("utf-8", errors="replace")
            except Exception:
                pass
            enable_url = ""
            m_url = re.search(r"https://console\.developers\.google\.com/[^\s\"']+", err_body)
            if m_url:
                enable_url = m_url.group(0)
            msg = (
                "Google Calendar API is disabled in your Google Cloud project. Enable it in Cloud Console and retry."
                if enable_url or he.code == 403
                else f"Google Calendar API HTTP {he.code}: {he.reason}"
            )
            return {
                "success": False,
                "error": msg,
                "enable_url": enable_url,
                "status": "API_FAILURE",
            }
        except Exception as e:
            return {
                "success": False,
                "error": (
                    f"Google Calendar API request failed: {e}. "
                    "Ensure your Google Calendar ID is valid and an API Key or OAuth Token "
                    "is provided, or provide your Google Calendar Secret iCal Address URL directly."
                ),
                "status": "API_FAILURE",
            }

    # Save idempotently into local SQLite database
    conn = _get_db_connection()
    inserted_count = 0
    try:
        cur = conn.cursor()
        with conn:
            for ev in parsed_events:
                cur.execute(
                    "SELECT id FROM calendar_events WHERE title = ? AND start_time = ?",
                    (ev["title"], ev["start_time"]),
                )
                if not cur.fetchone():
                    cur.execute(
                        """
                        INSERT INTO calendar_events (title, start_time, end_time, description, source)
                        VALUES (?, ?, ?, ?, 'google')
                        """,
                        (ev["title"], ev["start_time"], ev["end_time"], ev["description"]),
                    )
                    inserted_count += 1
        return {
            "success": True,
            "synced_count": len(parsed_events),
            "newly_added": inserted_count,
            "pushed_to_google": _push_unsynced_local_events(resolved_token, calendar_id) if resolved_token else 0,
            "source": raw_source,
            "events": parsed_events,
        }
    except Exception as e:
        return {"success": False, "error": str(e), "status": "DATABASE_ERROR"}
    finally:
        conn.close()


def _push_unsynced_local_events(access_token: str, calendar_id: str = "primary") -> int:
    """Push any local-only future events to Google Calendar when two-way sync runs."""
    import httpx
    from datetime import datetime

    pushed = 0
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        # Group recurring series or standalone local events that have no google_event_id
        cur.execute(
            """
            SELECT MIN(id) as id, title, MIN(start_time) as start_time, MIN(end_time) as end_time,
                   description, recurrence
            FROM calendar_events
            WHERE (google_event_id IS NULL OR google_event_id = '')
              AND (source IS NULL OR source = 'local')
              AND start_time >= ?
            GROUP BY title, recurrence
            LIMIT 25
            """,
            (datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),),
        )
        rows = [dict(r) for r in cur.fetchall()]
        if not rows:
            return 0

        url = f"https://www.googleapis.com/calendar/v3/calendars/{urllib.parse.quote(calendar_id)}/events"
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "User-Agent": "LocalAgenticCalendarSync/1.0",
        }
        for ev in rows:
            s_t = ev["start_time"] if len(ev["start_time"]) >= 19 else ev["start_time"] + ":00"
            e_t = ev["end_time"] if len(ev["end_time"]) >= 19 else ev["end_time"] + ":00"
            payload = {
                "summary": ev["title"],
                "description": ev.get("description") or "",
                "start": {"dateTime": f"{s_t}+05:30", "timeZone": "Asia/Kolkata"},
                "end": {"dateTime": f"{e_t}+05:30", "timeZone": "Asia/Kolkata"},
            }
            try:
                resp = httpx.post(url, json=payload, headers=headers, timeout=10.0)
                if resp.status_code < 400:
                    gid = resp.json().get("id")
                    if gid:
                        with conn:
                            conn.execute(
                                "UPDATE calendar_events SET source = 'google', google_event_id = ? "
                                "WHERE title = ? AND (google_event_id IS NULL OR google_event_id = '')",
                                (gid, ev["title"]),
                            )
                        pushed += 1
            except Exception:
                continue
    finally:
        conn.close()
    return pushed


def calendar_create_google_event(
    title: str,
    start_time: str,
    end_time: str,
    description: str = "",
    calendar_id: str = "primary",
    access_token: Optional[str] = None,
    recurrence_rrule: str = "",
) -> dict[str, Any]:
    """
    Create an event in Google Calendar via REST API v3 and mirror it in local SQLite calendar.
    Requires an OAuth access token (provided or via GOOGLE_ACCESS_TOKEN env var).
    """
    import json
    import os
    import urllib.parse
    import urllib.request

    resolved_token = access_token or os.getenv("GOOGLE_ACCESS_TOKEN") or _get_active_google_access_token()
    google_event_id = None
    api_synced = False

    if resolved_token:
        try:
            encoded_id = urllib.parse.quote(calendar_id.strip() or "primary")
            url = f"https://www.googleapis.com/calendar/v3/calendars/{encoded_id}/events"
            s_time = start_time.strip()
            e_time = end_time.strip()

            s_payload = (
                {"dateTime": s_time}
                if ("+" in s_time or "Z" in s_time or "-" in s_time[10:])
                else {
                    "dateTime": f"{s_time}:00" if len(s_time) == 16 else s_time,
                    "timeZone": "UTC",
                }
            )
            e_payload = (
                {"dateTime": e_time}
                if ("+" in e_time or "Z" in e_time or "-" in e_time[10:])
                else {
                    "dateTime": f"{e_time}:00" if len(e_time) == 16 else e_time,
                    "timeZone": "UTC",
                }
            )

            event_body_dict: dict[str, Any] = {
                "summary": title.strip(),
                "description": description.strip(),
                "start": s_payload,
                "end": e_payload,
            }
            if recurrence_rrule:
                event_body_dict["recurrence"] = [recurrence_rrule]
            body = json.dumps(event_body_dict).encode("utf-8")

            import httpx
            resp = httpx.post(
                url,
                content=body,
                headers={
                    "Authorization": f"Bearer {resolved_token}",
                    "Content-Type": "application/json",
                    "User-Agent": "LocalAgenticCalendarSync/1.0",
                },
                timeout=12.0,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:300]}")
            res_data = resp.json()
            google_event_id = res_data.get("id")
            api_synced = True
        except Exception as e:
            return {
                "success": False,
                "error": f"Failed to create Google Calendar event: {e}",
                "status": "GOOGLE_API_ERROR",
            }

    local_res = calendar_create_event(
        title, start_time, end_time, description, _skip_google_push=True
    )
    if not local_res.get("success"):
        return local_res

    local_res["google_synced"] = api_synced
    if google_event_id:
        local_res["google_event_id"] = google_event_id
    if not resolved_token:
        local_res["note"] = (
            "Saved to local calendar. To sync directly to remote Google Calendar, "
            "provide a Google OAuth access token."
        )
    return local_res
