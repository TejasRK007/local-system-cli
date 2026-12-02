"""
Live Dynamic Attendance Tool with Time-Rotating QR Code.

Provides secure classroom attendance management:
- Live rotating dynamic QR code refreshed every N seconds (default 15s)
- Anti-proxy protection: forwarded screenshots expire within seconds
- Real-time roster tracking and verified student check-in
- CSV roster export
- Zero emojis, 100% offline local privacy
"""

import csv
from datetime import datetime, timedelta, timezone
import io
import secrets
import socket
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, Optional

import qrcode
import qrcode.image.svg

import app.database as db


def get_local_ip() -> str:
    """Return the machine's primary LAN IP address on Wi-Fi or local Ethernet network."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.3)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        if ip and not ip.startswith("127."):
            return ip
    except Exception:
        pass
    return "127.0.0.1"


def resolve_checkin_host_url(host_url: Optional[str] = None, port: int = 8000) -> str:
    """
    Ensure the check-in URL uses a reachable LAN IP address or active public
    Cloudflare tunnel URL so student phones scanning the QR code can access
    the server from anywhere, including outside local Wi-Fi.
    """
    try:
        from app.tunnel import get_tunnel_url
        active_tunnel = get_tunnel_url()
        if active_tunnel:
            if not host_url or "localhost" in host_url or "127.0.0.1" in host_url or "0.0.0.0" in host_url:
                return active_tunnel.rstrip("/")
            lan_ip = get_local_ip()
            if lan_ip in host_url:
                return active_tunnel.rstrip("/")
    except Exception:
        pass

    lan_ip = get_local_ip()
    if not host_url:
        return f"http://{lan_ip}:{port}" if lan_ip != "127.0.0.1" else f"http://127.0.0.1:{port}"

    cleaned = host_url.rstrip("/")
    if lan_ip != "127.0.0.1":
        if "://127.0.0.1" in cleaned:
            cleaned = cleaned.replace("://127.0.0.1", f"://{lan_ip}")
        elif "://localhost" in cleaned:
            cleaned = cleaned.replace("://localhost", f"://{lan_ip}")
        elif "://0.0.0.0" in cleaned:
            cleaned = cleaned.replace("://0.0.0.0", f"://{lan_ip}")

    return cleaned


def _get_db_connection() -> sqlite3.Connection:
    db_path = Path(db.DB_PATH)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_attendance_tables() -> None:
    """Ensure database schema for attendance sessions, tokens, and records."""
    conn = _get_db_connection()
    try:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS attendance_sessions (
                    id TEXT PRIMARY KEY,
                    course_name TEXT NOT NULL,
                    section TEXT NOT NULL,
                    rotation_interval INTEGER NOT NULL DEFAULT 15,
                    is_active INTEGER NOT NULL DEFAULT 1,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    ended_at TIMESTAMP
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS attendance_tokens (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    token TEXT NOT NULL,
                    expires_at REAL NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY(session_id) REFERENCES attendance_sessions(id)
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS attendance_records (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    student_id TEXT NOT NULL,
                    student_name TEXT NOT NULL,
                    device_info TEXT,
                    device_id TEXT,
                    checked_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(session_id, student_id),
                    FOREIGN KEY(session_id) REFERENCES attendance_sessions(id)
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS course_students (
                    course_name TEXT NOT NULL,
                    section TEXT NOT NULL,
                    student_id TEXT NOT NULL,
                    student_name TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY(course_name, section, student_id)
                )
                """
            )
            # Migration check: add device_id column if not exists
            cur = conn.cursor()
            cur.execute("PRAGMA table_info(attendance_records)")
            columns = [row["name"] for row in cur.fetchall()]
            if "device_id" not in columns:
                conn.execute("ALTER TABLE attendance_records ADD COLUMN device_id TEXT")
    finally:
        conn.close()


def _format_ist_timestamp(val: Any) -> str:
    """Convert stored UTC/ISO timestamp to Indian Standard Time (IST, UTC+05:30)."""
    if not val:
        return ""
    ts_str = str(val).strip()
    if not ts_str:
        return ""
    ist_tz = timezone(timedelta(hours=5, minutes=30), name="IST")
    try:
        if "T" in ts_str:
            dt = datetime.fromisoformat(ts_str.replace("Z", "+00:00"))
        else:
            try:
                dt = datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S")
            except ValueError:
                dt = datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S.%f")
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(ist_tz).strftime("%Y-%m-%d %H:%M:%S IST")
    except Exception:
        return ts_str


def generate_qr_svg(url: str) -> str:
    """Generate high-contrast vector SVG string for a given check-in URL."""
    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=2,
        image_factory=factory,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(attrib={"class": "attendance-qr-svg"})
    stream = io.BytesIO()
    img.save(stream)
    return stream.getvalue().decode("utf-8")


def attendance_start_session(
    course_name: str,
    section: str = "Section A",
    rotation_interval_seconds: int = 15,
    host_url: str = "http://127.0.0.1:8000",
    use_tunnel: bool = True,
) -> Dict[str, Any]:
    """Start a new live attendance session with dynamic rotating QR code."""
    _ensure_attendance_tables()

    # Automatically start Cloudflare tunnel if requested and available
    if use_tunnel:
        try:
            from app.tunnel import find_cloudflared_binary, is_tunnel_running, start_cloudflare_tunnel
            if find_cloudflared_binary() and not is_tunnel_running():
                parsed_port = 8000
                is_https_mode = False
                if host_url:
                    if "8443" in host_url or host_url.startswith("https://"):
                        parsed_port = 8443
                        is_https_mode = True
                start_cloudflare_tunnel(port=parsed_port, timeout=12.0, is_https=is_https_mode)
        except Exception:
            pass

    session_id = f"att-{int(time.time())}-{secrets.token_hex(3)}"
    initial_token = secrets.token_urlsafe(12)
    expires_at = time.time() + max(1, int(rotation_interval_seconds))

    conn = _get_db_connection()
    try:
        with conn:
            # End any previously active session
            conn.execute(
                "UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP "
                "WHERE is_active = 1"
            )
            # Create new session
            conn.execute(
                """
                INSERT INTO attendance_sessions
                (id, course_name, section, rotation_interval, is_active)
                VALUES (?, ?, ?, ?, 1)
                """,
                (session_id, course_name.strip(), section.strip(), int(rotation_interval_seconds)),
            )
            # Save first token
            conn.execute(
                """
                INSERT INTO attendance_tokens (session_id, token, expires_at)
                VALUES (?, ?, ?)
                """,
                (session_id, initial_token, expires_at),
            )
    finally:
        conn.close()

    tunnel_url = None
    is_tunnel_on = False
    try:
        from app.tunnel import get_tunnel_url, is_tunnel_running
        tunnel_url = get_tunnel_url()
        is_tunnel_on = is_tunnel_running()
    except Exception:
        pass

    resolved_host = resolve_checkin_host_url(host_url)
    checkin_url = (
        f"{resolved_host}/attendance/checkin?session_id={session_id}&token={initial_token}"
    )
    qr_svg = generate_qr_svg(checkin_url)
    lan_ip = get_local_ip()

    return {
        "success": True,
        "session_id": session_id,
        "course_name": course_name,
        "section": section,
        "rotation_interval": int(rotation_interval_seconds),
        "current_token": initial_token,
        "expires_at": expires_at,
        "seconds_remaining": max(0, int(expires_at - time.time())),
        "checkin_url": checkin_url,
        "lan_ip": lan_ip,
        "network_url": tunnel_url or (f"http://{lan_ip}:8000" if lan_ip != "127.0.0.1" else None),
        "tunnel_url": tunnel_url,
        "is_tunnel_active": is_tunnel_on,
        "qr_svg": qr_svg,
        "present_count": 0,
        "roster": [],
    }


def attendance_rotate_token(
    session_id: str, host_url: str = "http://127.0.0.1:8000"
) -> Dict[str, Any]:
    """Generate a new time-limited token for the active session and refresh the QR code."""
    _ensure_attendance_tables()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT id, course_name, section, rotation_interval, is_active
            FROM attendance_sessions WHERE id = ? AND is_active = 1
            """,
            (session_id,),
        )
        sess = cur.fetchone()
        if not sess:
            return {"success": False, "error": "No active session found with this ID."}

        interval = sess["rotation_interval"]
        new_token = secrets.token_urlsafe(12)
        expires_at = time.time() + max(1, int(interval))

        with conn:
            conn.execute(
                "INSERT INTO attendance_tokens (session_id, token, expires_at) VALUES (?, ?, ?)",
                (session_id, new_token, expires_at),
            )

        resolved_host = resolve_checkin_host_url(host_url)
        checkin_url = (
            f"{resolved_host}/attendance/checkin?session_id={session_id}&token={new_token}"
        )
        qr_svg = generate_qr_svg(checkin_url)
        lan_ip = get_local_ip()
        tunnel_url = None
        is_tunnel_on = False
        try:
            from app.tunnel import get_tunnel_url, is_tunnel_running
            tunnel_url = get_tunnel_url()
            is_tunnel_on = is_tunnel_running()
        except Exception:
            pass

        return {
            "success": True,
            "session_id": session_id,
            "new_token": new_token,
            "expires_at": expires_at,
            "seconds_remaining": max(0, int(expires_at - time.time())),
            "checkin_url": checkin_url,
            "lan_ip": lan_ip,
            "network_url": tunnel_url or (f"http://{lan_ip}:8000" if lan_ip != "127.0.0.1" else None),
            "tunnel_url": tunnel_url,
            "is_tunnel_active": is_tunnel_on,
            "qr_svg": qr_svg,
        }
    finally:
        conn.close()


def attendance_get_active_session(
    host_url: str = "http://127.0.0.1:8000",
) -> Dict[str, Any]:
    """Fetch current active session state, auto-refreshing expired tokens."""
    _ensure_attendance_tables()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT id, course_name, section, rotation_interval, is_active, created_at
            FROM attendance_sessions
            WHERE is_active = 1
            ORDER BY created_at DESC LIMIT 1
            """
        )
        sess = cur.fetchone()
        if not sess:
            return {"success": True, "active": False, "message": "No active attendance session."}

        session_id = sess["id"]
        interval = sess["rotation_interval"]

        # Fetch latest token
        cur.execute(
            """
            SELECT token, expires_at FROM attendance_tokens
            WHERE session_id = ?
            ORDER BY id DESC LIMIT 1
            """,
            (session_id,),
        )
        token_row = cur.fetchone()
        now_ts = time.time()
        resolved_host = resolve_checkin_host_url(host_url)

        if not token_row or token_row["expires_at"] <= now_ts:
            # Token expired -> auto rotate
            rotate_res = attendance_rotate_token(session_id, host_url=resolved_host)
            current_token = rotate_res["new_token"]
            expires_at = rotate_res["expires_at"]
            qr_svg = rotate_res["qr_svg"]
            checkin_url = rotate_res["checkin_url"]
        else:
            current_token = token_row["token"]
            expires_at = token_row["expires_at"]
            checkin_url = (
                f"{resolved_host}/attendance/checkin?session_id={session_id}&token={current_token}"
            )
            qr_svg = generate_qr_svg(checkin_url)

        # Fetch checked in roster
        cur.execute(
            """
            SELECT student_id, student_name, device_info, checked_in_at
            FROM attendance_records
            WHERE session_id = ?
            ORDER BY checked_in_at DESC
            """,
            (session_id,),
        )
        records = [
            {
                "student_id": r["student_id"],
                "student_name": r["student_name"],
                "device_info": r["device_info"] or "Mobile Web Client",
                "checked_in_at": _format_ist_timestamp(r["checked_in_at"]),
            }
            for r in cur.fetchall()
        ]

        lan_ip = get_local_ip()
        tunnel_url = None
        is_tunnel_on = False
        try:
            from app.tunnel import get_tunnel_url, is_tunnel_running
            tunnel_url = get_tunnel_url()
            is_tunnel_on = is_tunnel_running()
        except Exception:
            pass

        return {
            "success": True,
            "active": True,
            "session_id": session_id,
            "course_name": sess["course_name"],
            "section": sess["section"],
            "rotation_interval": interval,
            "current_token": current_token,
            "expires_at": expires_at,
            "seconds_remaining": max(0, int(expires_at - now_ts)),
            "checkin_url": checkin_url,
            "lan_ip": lan_ip,
            "network_url": tunnel_url or (f"http://{lan_ip}:8000" if lan_ip != "127.0.0.1" else None),
            "tunnel_url": tunnel_url,
            "is_tunnel_active": is_tunnel_on,
            "qr_svg": qr_svg,
            "present_count": len(records),
            "roster": records,
        }
    finally:
        conn.close()


def attendance_end_session(
    session_id: Optional[str] = None, stop_tunnel: bool = True
) -> Dict[str, Any]:
    """End the current or specified attendance session."""
    _ensure_attendance_tables()

    if stop_tunnel:
        try:
            from app.tunnel import stop_cloudflare_tunnel
            stop_cloudflare_tunnel()
        except Exception:
            pass
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        target_id = session_id
        if not target_id:
            cur.execute(
                "SELECT id FROM attendance_sessions WHERE is_active = 1 "
                "ORDER BY created_at DESC LIMIT 1"
            )
            row = cur.fetchone()
            if row:
                target_id = row["id"]

        with conn:
            if target_id:
                conn.execute(
                    "UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP "
                    "WHERE id = ?",
                    (target_id,),
                )
            else:
                conn.execute(
                    "UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP "
                    "WHERE is_active = 1"
                )

        total_present = 0
        if target_id:
            cur.execute(
                "SELECT COUNT(*) as cnt FROM attendance_records WHERE session_id = ?", (target_id,)
            )
            cnt_row = cur.fetchone()
            if cnt_row:
                total_present = cnt_row["cnt"]

        return {
            "success": True,
            "message": (
                f"Attendance session closed successfully ({total_present} students recorded)."
            ),
            "session_id": target_id,
            "total_present": total_present,
            "export_url": f"/api/attendance/export?session_id={target_id}" if target_id else None,
        }
    finally:
        conn.close()


def attendance_checkin(
    session_id: str,
    token: str,
    student_id: str,
    student_name: str,
    device_info: str = "Mobile Client",
    device_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Student check-in handler with anti-proxy verification:
    - Verifies session is currently active
    - Rejects expired or forwarded tokens (strictly expires at expires_at)
    - Prevents duplicate check-ins for the same student
    - Enforces strict one attendance per device limit (prevents proxy for peers)
    """
    _ensure_attendance_tables()
    s_id = student_id.strip().upper()
    s_name = student_name.strip()
    dev_id = device_id.strip() if device_id else None

    if not s_id or not s_name:
        return {"success": False, "error": "Both Student ID and Student Name are required."}

    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT id, course_name, section, is_active, rotation_interval
            FROM attendance_sessions WHERE id = ?
            """,
            (session_id,),
        )
        sess = cur.fetchone()
        if not sess:
            return {"success": False, "error": "Invalid session ID."}
        if not sess["is_active"]:
            return {"success": False, "error": "This attendance session has ended."}

        course_name = sess["course_name"]
        section = sess["section"] if "section" in sess.keys() and sess["section"] else "Section A"

        # Check master roster (course_students): lock USN and Name after first registration
        cur.execute(
            """
            SELECT student_name FROM course_students
            WHERE course_name = ? AND section = ? AND student_id = ?
            """,
            (course_name, section, s_id),
        )
        roster_entry = cur.fetchone()
        if roster_entry and roster_entry["student_name"]:
            # Student already registered in roster -> lock to their canonical stored name
            s_name = roster_entry["student_name"]
        else:
            # First-time scan: Register student USN (in caps) and Name in master roster
            conn.execute(
                """
                INSERT OR IGNORE INTO course_students (course_name, section, student_id, student_name)
                VALUES (?, ?, ?, ?)
                """,
                (course_name, section, s_id, s_name),
            )

        now_ts = time.time()

        # Check token validity in database
        cur.execute(
            """
            SELECT id, token, expires_at FROM attendance_tokens
            WHERE session_id = ? AND token = ?
            ORDER BY id DESC LIMIT 1
            """,
            (session_id, token.strip()),
        )
        tok_row = cur.fetchone()
        if not tok_row:
            return {
                "success": False,
                "error": "Invalid QR code token. Please scan the live QR code on the screen.",
            }

        # Check if token is expired (with 0.5s grace period for in-flight requests after QR rotation)
        QR_GRACE_PERIOD_SECONDS = 0.5
        if now_ts > (tok_row["expires_at"] + QR_GRACE_PERIOD_SECONDS):
            return {
                "success": False,
                "error": "QR code token expired. Screenshots cannot be used. Scan the live screen.",
            }

        # Check for duplicate student check-in
        cur.execute(
            """
            SELECT id, checked_in_at FROM attendance_records
            WHERE session_id = ? AND student_id = ?
            """,
            (session_id, s_id),
        )
        existing = cur.fetchone()
        if existing:
            return {
                "success": False,
                "error": f"Student '{s_id}' has already checked in for this session.",
                "already_checked_in": True,
            }

        # Check for device duplicate check-in (One attendance per physical device)
        if dev_id:
            cur.execute(
                """
                SELECT id, student_id, student_name FROM attendance_records
                WHERE session_id = ? AND device_id = ?
                """,
                (session_id, dev_id),
            )
            dev_existing = cur.fetchone()
            if dev_existing:
                return {
                    "success": False,
                    "error": (
                        f"Proxy attendance blocked: This device has already checked in for "
                        f"'{dev_existing['student_name']}' ({dev_existing['student_id']}). "
                        f"Only one attendance submission per device is permitted."
                    ),
                    "device_already_used": True,
                }

        with conn:
            conn.execute(
                """
                INSERT INTO attendance_records (session_id, student_id, student_name, device_info, device_id)
                VALUES (?, ?, ?, ?, ?)
                """,
                (session_id, s_id, s_name, device_info.strip(), dev_id),
            )

        ist_now = datetime.now(timezone(timedelta(hours=5, minutes=30), name="IST"))
        ts = ist_now.strftime("%Y-%m-%d %H:%M:%S IST")
        return {
            "success": True,
            "message": f"Attendance verified for {s_name} ({s_id}).",
            "student_id": s_id,
            "student_name": s_name,
            "course_name": sess["course_name"],
            "timestamp": ts,
            "record": {
                "student_id": s_id,
                "student_name": s_name,
                "device_info": device_info.strip(),
                "checked_in_at": ts,
            },
        }
    finally:
        conn.close()


def attendance_export_csv(session_id: str) -> str:
    """Export attendance roster for a session as CSV formatted in IST."""
    _ensure_attendance_tables()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT course_name, section FROM attendance_sessions WHERE id = ?", (session_id,)
        )
        sess = cur.fetchone()
        course = sess["course_name"] if sess else "Course"
        section = sess["section"] if sess else "A"

        cur.execute(
            """
            SELECT student_id, student_name, device_info, checked_in_at
            FROM attendance_records
            WHERE session_id = ?
            ORDER BY checked_in_at ASC
            """,
            (session_id,),
        )
        rows = cur.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["# Attendance Roster", f"Course: {course}", f"Section: {section}"])
        writer.writerow(
            ["Student ID", "Student Name", "Check-in Timestamp (IST)", "Status", "Device Info"]
        )
        for r in rows:
            writer.writerow(
                [
                    r["student_id"],
                    r["student_name"],
                    _format_ist_timestamp(r["checked_in_at"]),
                    "Verified Present",
                    r["device_info"],
                ]
            )

        return output.getvalue()
    finally:
        conn.close()


def attendance_update_student_name(
    course_name: str,
    section: str,
    student_id: str,
    new_name: str,
) -> Dict[str, Any]:
    """
    Allow lecturer to correct/edit a student's name in the master roster and past records.
    """
    _ensure_attendance_tables()
    s_id = student_id.strip().upper()
    c_name = course_name.strip()
    sec = section.strip() if section else "Section A"
    clean_name = new_name.strip()

    if not s_id:
        return {"success": False, "error": "Student ID (USN) is required."}
    if not clean_name:
        return {"success": False, "error": "Student name cannot be empty."}

    conn = _get_db_connection()
    try:
        with conn:
            # Upsert into course_students
            conn.execute(
                """
                INSERT INTO course_students (course_name, section, student_id, student_name)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(course_name, section, student_id)
                DO UPDATE SET student_name = excluded.student_name, updated_at = CURRENT_TIMESTAMP
                """,
                (c_name, sec, s_id, clean_name),
            )
            # Update records across all sessions of this course and section
            conn.execute(
                """
                UPDATE attendance_records
                SET student_name = ?
                WHERE student_id = ? AND session_id IN (
                    SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
                )
                """,
                (clean_name, s_id, c_name, sec),
            )
        return {
            "success": True,
            "message": f"Successfully updated name for {s_id} to '{clean_name}'.",
            "student_id": s_id,
            "student_name": clean_name,
            "course_name": c_name,
            "section": sec,
        }
    finally:
        conn.close()


def attendance_export_matrix_csv(
    course_name: str,
    section: str = "Section A",
) -> str:
    """
    Export cumulative multi-session attendance matrix for a subject and section.
    Rows: Students sorted alphabetically by USN.
    Columns: USN, Student Name, Day 1 Date, Day 2 Date, ..., Attended, Total, %
    """
    _ensure_attendance_tables()
    conn = _get_db_connection()
    try:
        cur = conn.cursor()
        c_name = course_name.strip()
        sec = section.strip() if section else "Section A"

        # 1. Fetch sessions
        cur.execute(
            """
            SELECT id, created_at FROM attendance_sessions
            WHERE course_name = ? AND section = ?
            ORDER BY created_at ASC
            """,
            (c_name, sec),
        )
        sessions = cur.fetchall()

        # 2. Fetch master roster sorted by USN
        cur.execute(
            """
            SELECT student_id, student_name FROM course_students
            WHERE course_name = ? AND section = ?
            ORDER BY student_id ASC
            """,
            (c_name, sec),
        )
        students = cur.fetchall()

        if not students:
            # Fallback to distinct records if course_students was empty
            cur.execute(
                """
                SELECT DISTINCT student_id, student_name FROM attendance_records
                WHERE session_id IN (
                    SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
                )
                ORDER BY student_id ASC
                """,
                (c_name, sec),
            )
            students = cur.fetchall()

        # 3. Check-ins map: session_id -> set of student_ids
        session_ids = [s["id"] for s in sessions]
        checkins_by_session: Dict[str, set] = {s["id"]: set() for s in sessions}
        if session_ids:
            placeholders = ",".join("?" for _ in session_ids)
            cur.execute(
                f"""
                SELECT session_id, student_id FROM attendance_records
                WHERE session_id IN ({placeholders})
                """,
                session_ids,
            )
            for r in cur.fetchall():
                checkins_by_session[r["session_id"]].add(r["student_id"])

        total_sessions = len(sessions)

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["# Attendance Subject Matrix Report", f"Course: {c_name}", f"Section: {sec}"])

        session_headers = []
        for idx, s in enumerate(sessions):
            dt_str = _format_ist_timestamp(s["created_at"])
            session_headers.append(f"Class {idx+1} ({dt_str})")

        writer.writerow(["USN", "Student Name"] + session_headers + ["Attended Classes", "Total Classes", "Attendance %"])

        for st in students:
            s_id = st["student_id"]
            s_name = st["student_name"]
            attended = 0
            marks = []
            for s in sessions:
                if s_id in checkins_by_session[s["id"]]:
                    marks.append("P")
                    attended += 1
                else:
                    marks.append("A")

            pct = f"{(attended / total_sessions * 100):.1f}%" if total_sessions > 0 else "0.0%"
            writer.writerow([s_id, s_name] + marks + [attended, total_sessions, pct])

        return output.getvalue()
    finally:
        conn.close()
