"""
FastAPI Server & REST API for the Local Agentic Automation System UI.
Serves the web dashboard and provides endpoints for tasks, workspaces,
audit logs, and Milestone 8 productivity tools.
"""

import os
import re
import secrets
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    import certifi
    os.environ.setdefault("SSL_CERT_FILE", certifi.where())
    os.environ.setdefault("REQUESTS_CA_BUNDLE", certifi.where())
except ImportError:
    pass

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import app.database as db
from app.policy import get_action_risk
from app.tasks.executor import StepExecutor
from app.tasks.goal_planner import GoalPlanner
from app.tasks.manager import TaskManager
from app.tasks.models import Task, TaskStatus
from app.tools.attendance_tools import (
    attendance_checkin,
    attendance_end_session,
    attendance_export_csv,
    attendance_export_matrix_csv,
    attendance_get_active_session,
    attendance_rotate_token,
    attendance_start_session,
    attendance_update_student_name,
    get_local_ip,
)
from app.tools.browser_tools import browser_fetch_page
from app.tools.calendar_tools import (
    calendar_create_event,
    calendar_create_recurring_events,
    calendar_delete_event,
    calendar_delete_series,
    calendar_list_events,
    calendar_sync_google,
)
from app.tools.document_tools import (
    _extract_text_from_file,
    _redact_secrets,
    read_document,
    summarize_document,
)
from app.tools.email_tools import (
    email_bulk_cleanup,
    email_classify_all,
    email_classify_message,
    email_draft,
    email_generate_context_aware_reply,
    email_generate_reply,
    email_get_account,
    email_get_cleanup_candidates,
    email_storage_delete,
    email_storage_delete_filtered,
    email_storage_summary,
    email_sync_all_start,
    email_sync_all_status,
    email_sync_date_range,
    email_get_intelligence_stats,
    email_get_memories,
    email_get_privacy_settings,
    email_get_sender_reputation,
    email_link_account,
    email_link_google_oauth,
    email_list_senders,
    email_mark_all_read,
    email_read,
    email_retrieve_context,
    email_search,
    email_send,
    email_set_privacy_settings,
    email_summarize,
    email_sync,
    email_toggle_star,
    email_update_category,
    email_update_memory_status,
    email_update_sender_reputation,
)
from app.tools.github_tools import (
    github_list_issues,
    github_connection_status,
    github_disconnect_account,
    github_list_user_repos,
    github_list_connected_repos,
    github_add_repository,
    github_remove_repository,
    github_get_repo_metadata,
    github_store_account,
    github_analyze_connected_repo,
    github_analyze_zip_upload,
    github_get_latest_analysis,
    github_get_analysis_by_id,
    _ensure_github_tables,
)
from app.tools.github_chat import (
    clear_chat_history,
    create_chat_session,
    execute_repository_chat,
    get_chat_history,
    list_analyzed_repos_for_chat,
)
from app.tools.github_workbench import (
    GitHubApprovalRequiredError,
    GitHubAuthError,
    GitHubDangerousOperationBlockedError,
    GitHubNotFoundError,
    GitHubRateLimitError,
    GitHubWorkbenchError,
    github_add_issue_comment_safe,
    github_analyze_workflow_failure,
    github_compare_commits,
    github_create_issue_safe,
    github_create_pr_comment_safe,
    github_get_issue_detail,
    github_get_pr_detail,
    github_get_pr_diff,
    github_get_repo_overview,
    github_get_workflow_run_details,
    github_list_repo_branches,
    github_list_repo_commits,
    github_list_repo_issues,
    github_list_repo_prs,
    github_list_workflow_runs,
    github_rerun_workflow_safe,
    github_review_pr,
    github_summarize_issue,
    github_update_issue_safe,
)
from app.tools.system_tools import get_system_info
from app.workspaces import WorkspaceManager

# Define directories
BASE_DIR = Path(__file__).resolve().parent
UI_DIR = BASE_DIR / "ui"

server_app = FastAPI(
    title="Local Agentic Automation System",
    description="Local-first agentic automation dashboard and API",
    version="0.8.0",
)
app = server_app
ACTIVE_PLANS: Dict[str, Any] = {}

# CORS
server_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------------------------------------------------
# External Student Route Restriction Middleware
# -----------------------------------------------------------------------------
ALLOWED_EXTERNAL_PREFIXES = (
    "/attendance/",
    "/static/",
    "/ui/assets/",
    "/favicon.ico",
)

ALLOWED_EXTERNAL_EXACT = (
    "/api/attendance/checkin",
    "/api/attendance/session/active",
    "/manifest.json",
    "/sw.js",
)


def _is_local_request(request: Request) -> bool:
    """Determine whether request originates locally (instructor/test suite) vs external (students)."""
    host_header = request.headers.get("host", "").lower()
    # Cloudflare public tunnel or reverse proxy forwarding is strictly external
    if "trycloudflare.com" in host_header or "cf-connecting-ip" in request.headers:
        return False

    client_ip = request.client.host if request.client else "127.0.0.1"
    # Localhost loopback addresses and testing client
    if client_ip in ("127.0.0.1", "::1", "localhost", "testclient"):
        return True

    # Host machine's own LAN IP
    try:
        local_ip = get_local_ip()
        if local_ip and client_ip == local_ip:
            return True
    except Exception:
        pass

    return False


@server_app.middleware("http")
async def student_access_control_middleware(request: Request, call_next):
    """
    Prevent students scanning the QR code from accessing the instructor dashboard
    or administrative APIs. External requests are restricted solely to the student
    attendance portal, scanner, and check-in endpoints.
    """
    if not _is_local_request(request):
        path = request.url.path
        # If student opens root URL, redirect directly to student scanner
        if path in ("/", "/index.html"):
            return RedirectResponse(url="/attendance/student", status_code=307)

        # Check allowed student routes
        is_allowed = (
            path in ALLOWED_EXTERNAL_EXACT
            or any(path.startswith(prefix) for prefix in ALLOWED_EXTERNAL_PREFIXES)
        )
        if not is_allowed:
            return JSONResponse(
                status_code=403,
                content={"detail": "Access restricted: student attendance portal only."},
            )

    return await call_next(request)


# -----------------------------------------------------------------------------
# Global Site Action Audit Middleware
# -----------------------------------------------------------------------------
_AUDIT_SENSITIVE_KEYS = {
    "password",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "client_secret",
    "api_key",
    "apikey",
    "authorization",
    "cookie",
    "code",
    "credentials",
}

_AUDIT_AUTH_GET_PATHS = (
    "/api/auth/google",
    "/api/auth/google/callback",
    "/api/auth/logout",
    "/api/github/auth/login",
    "/api/github/auth/callback",
)


def _sanitize_audit_obj(obj: Any, depth: int = 0) -> Any:
    """Recursively redact sensitive keys and truncate long values for audit logging."""
    if depth > 3:
        return "..."
    if isinstance(obj, dict):
        cleaned: Dict[str, Any] = {}
        for k, v in list(obj.items())[:15]:
            key_str = str(k)
            if any(s in key_str.lower() for s in _AUDIT_SENSITIVE_KEYS):
                cleaned[key_str] = "[REDACTED]"
            else:
                cleaned[key_str] = _sanitize_audit_obj(v, depth + 1)
        return cleaned
    if isinstance(obj, list):
        return [_sanitize_audit_obj(item, depth + 1) for item in obj[:10]]
    if isinstance(obj, str):
        return obj[:160] + ("..." if len(obj) > 160 else "")
    return obj


def _should_audit_request(method: str, path: str) -> bool:
    """Audit all mutating /api/ requests plus OAuth login/logout GET routes."""
    if not path.startswith("/api/"):
        return False
    if method in ("POST", "PUT", "PATCH", "DELETE"):
        return True
    if method == "GET" and path in _AUDIT_AUTH_GET_PATHS:
        return True
    return False


def _humanize_audit_entry(
    method: str,
    path: str,
    payload: Optional[Dict[str, Any]],
    query: Optional[Dict[str, str]],
    status_code: int,
    error_detail: str = "",
) -> tuple[str, str, str]:
    """Convert an HTTP API call into plain, non-technical English (action, user_request, summary)."""
    p = payload or {}
    q = query or {}

    def _clip(val: Any, n: int = 80) -> str:
        s = str(val or "").strip()
        return s[:n] + ("..." if len(s) > n else "")

    action = ""
    detail = ""

    # Tasks
    if path == "/api/tasks/create":
        action = "Created Task"
        goal = _clip(p.get("goal"))
        detail = f'Created task "{goal}"' if goal else "Created a new task"
    elif path == "/api/tasks/plan":
        action = "Planned Task"
        goal = _clip(p.get("goal"))
        detail = f'Planned steps for "{goal}"' if goal else "Planned a new task"
    elif path == "/api/tasks/execute":
        action = "Ran Task"
        detail = "Started executing planned task steps"
    elif path.startswith("/api/tasks/") and path.endswith("/status"):
        action = "Updated Task Status"
        st = str(p.get("status") or "").replace("_", " ").title()
        detail = f"Marked task as {st}" if st else "Updated task status"
    elif method == "DELETE" and path.startswith("/api/tasks/"):
        action = "Deleted Task"
        detail = "Removed task from task list"

    # Calendar
    elif path == "/api/calendar/create":
        action = "Scheduled Calendar Event"
        title = _clip(p.get("title"))
        freq = str(p.get("recurrence") or "none").lower()
        freq_note = f" ({freq})" if freq and freq != "none" else ""
        detail = f'Scheduled "{title}"{freq_note}' if title else f"Added a new calendar event{freq_note}"
    elif method == "DELETE" and path.startswith("/api/calendar/events/"):
        scope = str(q.get("scope") or "").lower()
        action = "Deleted Event Series" if scope == "series" else "Deleted Calendar Event"
        detail = "Removed all events in the recurring series" if scope == "series" else "Removed calendar event"
    elif path == "/api/calendar/google/sync":
        action = "Synced Google Calendar"
        detail = "Synchronized events with Google Calendar"

    # Email & Storage
    elif path == "/api/email/account":
        action = "Saved Email Account"
        email_addr = _clip(p.get("email") or p.get("username"))
        detail = f"Updated email account settings ({email_addr})" if email_addr else "Updated email account settings"
    elif path in ("/api/email/sync", "/api/email/sync/all", "/api/email/sync/range"):
        action = "Synced Emails"
        s_date, e_date = q.get("start_date") or p.get("start_date"), q.get("end_date") or p.get("end_date")
        detail = f"Synced emails from {s_date} to {e_date}" if (s_date and e_date) else "Fetched latest emails from inbox"
    elif path == "/api/email/mark_all_read":
        action = "Marked All Emails Read"
        detail = "Marked all inbox emails as read"
    elif path == "/api/email/draft":
        action = "Saved Email Draft"
        to_addr = _clip(p.get("to"))
        detail = f"Saved email draft to {to_addr}" if to_addr else "Saved an email draft"
    elif path == "/api/email/send":
        action = "Sent Email"
        subj = _clip(p.get("subject"))
        to_addr = _clip(p.get("to"))
        if subj and to_addr:
            detail = f'Sent "{subj}" to {to_addr}'
        else:
            detail = f"Sent email to {to_addr}" if to_addr else "Sent an email"
    elif path == "/api/email/summarize":
        action = "Summarized Email"
        detail = "Generated an AI summary of an email"
    elif path in ("/api/email/generate_reply", "/api/email/context_reply"):
        action = "Drafted AI Email Reply"
        detail = "Generated an AI reply suggestion"
    elif path == "/api/email/classify":
        action = "Categorized Emails"
        detail = "Sorted inbox emails into categories"
    elif path == "/api/email/category/update":
        action = "Changed Email Category"
        cat = _clip(p.get("category"))
        detail = f"Moved email to {cat}" if cat else "Updated email category"
    elif path == "/api/email/sender/reputation":
        action = "Updated Sender Preference"
        detail = "Updated sender trust preference"
    elif path == "/api/email/cleanup/execute":
        action = "Cleaned Up Emails"
        cnt = len(p.get("message_ids") or [])
        detail = f"Processed cleanup for {cnt} email(s)" if cnt else "Ran email cleanup"
    elif path == "/api/email/storage/delete":
        action = "Deleted Selected Emails"
        cnt = len(p.get("message_ids") or [])
        detail = f"Removed {cnt} selected email(s)" if cnt else "Removed selected emails"
    elif path == "/api/email/storage/delete_filtered":
        action = "Cleaned Up Filtered Emails"
        detail = "Deleted emails matching storage filter"
    elif path == "/api/email/star":
        action = "Starred / Unstarred Email"
        detail = "Updated email star status"
    elif path == "/api/email/privacy_settings":
        action = "Updated Email Privacy"
        detail = "Saved email privacy preferences"
    elif path == "/api/email/memory/status":
        action = "Updated Email AI Memory"
        detail = "Updated AI email memory setting"

    # Chat, Docs, Browser
    elif path == "/api/chat":
        action = "Asked AI Assistant"
        msg = _clip(p.get("message") or p.get("prompt"))
        detail = f'Asked: "{msg}"' if msg else "Sent a message to AI Assistant"
    elif path == "/api/docs/read":
        action = "Opened Document"
        doc_path = _clip(p.get("path") or p.get("file_path"))
        detail = f"Opened {doc_path}" if doc_path else "Read a document"
    elif path == "/api/docs/summarize":
        action = "Summarized Document"
        detail = "Generated an AI summary of a document"
    elif path == "/api/browser/fetch":
        action = "Opened Web Page"
        url = _clip(p.get("url"))
        detail = f"Visited {url}" if url else "Fetched a web page"

    # Workspaces & Settings
    elif path == "/api/workspaces":
        action = "Added Workspace"
        name = _clip(p.get("name") or p.get("path"))
        detail = f'Added workspace "{name}"' if name else "Added a workspace folder"
    elif method == "DELETE" and path.startswith("/api/workspaces/"):
        action = "Removed Workspace"
        detail = "Removed workspace folder"
    elif path.startswith("/api/workspaces/") and path.endswith("/toggle"):
        action = "Toggled Workspace"
        detail = "Enabled or disabled workspace access"
    elif path == "/api/system/access_mode":
        action = "Changed Access Mode"
        mode = _clip(p.get("mode"))
        detail = f"Set access mode to {mode}" if mode else "Updated system access mode"
    elif path == "/api/llm/config":
        action = "Updated AI Settings"
        prov = _clip(p.get("provider") or p.get("model"))
        detail = f"Configured AI model ({prov})" if prov else "Saved AI model configuration"
    elif path == "/api/llm/start_ollama":
        action = "Started Local AI"
        detail = "Started local Ollama AI engine"
    elif path.startswith("/api/llm/"):
        action = "Refreshed AI Models"
        detail = "Checked available AI models"

    # GitHub
    elif path == "/api/github/auth/login":
        action = "Started GitHub Sign-In"
        detail = "Opened GitHub authentication"
    elif path == "/api/github/auth/callback":
        action = "Signed In to GitHub"
        detail = "Connected GitHub account"
    elif path == "/api/github/auth/disconnect":
        action = "Disconnected GitHub"
        detail = "Signed out of GitHub"
    elif path == "/api/github/repos/add":
        action = "Added GitHub Repository"
        repo = _clip(p.get("full_name") or p.get("repo_url") or p.get("url"))
        detail = f"Connected repository {repo}" if repo else "Connected a GitHub repository"
    elif method == "DELETE" and path.startswith("/api/github/repos/"):
        action = "Removed GitHub Repository"
        detail = "Disconnected GitHub repository"
    elif path.startswith("/api/github/repos/") and path.endswith("/analyze"):
        action = "Analyzed GitHub Repository"
        detail = "Scanned repository files and structure"
    elif path == "/api/github/repos/upload-zip":
        action = "Uploaded Project ZIP"
        detail = "Uploaded a compressed project archive"
    elif path == "/api/github/chat/query":
        action = "Asked GitHub AI"
        qry = _clip(p.get("query") or p.get("message"))
        detail = f'Asked: "{qry}"' if qry else "Asked AI about repository code"
    elif path in ("/api/github/chat/clear", "/api/github/chat/new"):
        action = "Reset GitHub Chat"
        detail = "Started a new GitHub AI conversation"
    elif "/github/workbench/issues/" in path:
        if path.endswith("/create"):
            action = "Created GitHub Issue"
            detail = f'Created issue "{_clip(p.get("title"))}"' if p.get("title") else "Created a new GitHub issue"
        elif path.endswith("/comment"):
            action = "Commented on GitHub Issue"
            detail = "Posted a comment on a GitHub issue"
        elif path.endswith("/summarize"):
            action = "Summarized GitHub Issue"
            detail = "Generated an AI summary of a GitHub issue"
        else:
            action = "Updated GitHub Issue"
            detail = "Updated GitHub issue status or details"
    elif "/github/workbench/prs/" in path:
        action = "Reviewed Pull Request" if path.endswith("/review") else "Commented on Pull Request"
        detail = "Generated AI pull request review" if path.endswith("/review") else "Posted a comment on pull request"
    elif "/github/workbench/actions/" in path:
        action = "Re-ran GitHub Workflow" if path.endswith("/rerun") else "Analyzed Workflow Run"
        detail = "Triggered GitHub Actions workflow re-run" if path.endswith("/rerun") else "Analyzed GitHub Actions logs"

    # Google Auth
    elif path == "/api/auth/google":
        action = "Started Google Sign-In"
        detail = "Opened Google account sign-in"
    elif path == "/api/auth/google/callback":
        action = "Signed In with Google"
        detail = "Connected Google account"
    elif path == "/api/auth/logout":
        action = "Signed Out of Google"
        detail = "Disconnected Google account"

    # Attendance & Tunnel
    elif path == "/api/attendance/session/start":
        action = "Started Attendance Session"
        detail = "Opened a new live attendance session"
    elif path == "/api/attendance/session/rotate":
        action = "Refreshed Attendance QR"
        detail = "Generated a fresh attendance QR code"
    elif path == "/api/attendance/session/end":
        action = "Ended Attendance Session"
        detail = "Closed the active attendance session"
    elif path == "/api/attendance/checkin":
        action = "Recorded Check-In"
        detail = "Submitted attendance check-in"
    elif path == "/api/tunnel/start":
        action = "Started Public Link"
        detail = "Opened public tunnel for student attendance"
    elif path == "/api/tunnel/stop":
        action = "Stopped Public Link"
        detail = "Closed public attendance tunnel"

    # Friendly fallback
    else:
        parts = [seg.replace("_", " ").replace("-", " ").title() for seg in path.strip("/").split("/") if seg and seg != "api"]
        verb = {"POST": "Performed", "PUT": "Updated", "PATCH": "Updated", "DELETE": "Deleted"}.get(method, "Used")
        action = f"{verb} {' '.join(parts[:3])}".strip()
        detail = f"{action}"

    if status_code >= 400:
        detail = f"{detail} — could not complete{error_detail}"

    return action, detail, detail


@server_app.middleware("http")
async def global_audit_middleware(request: Request, call_next):
    """Automatically log every user-initiated mutating site action and auth event in plain English."""
    method = request.method.upper()
    path = request.url.path

    if not _should_audit_request(method, path):
        return await call_next(request)

    payload_obj: Optional[Dict[str, Any]] = None
    query_obj: Optional[Dict[str, str]] = None
    try:
        content_type = request.headers.get("content-type", "").lower()
        if "application/json" in content_type:
            raw_body = await request.body()
            if raw_body and len(raw_body) <= 32768:
                import json as _json
                parsed = _json.loads(raw_body.decode("utf-8", errors="ignore"))
                if isinstance(parsed, dict):
                    payload_obj = _sanitize_audit_obj(parsed)
        if request.url.query:
            from urllib.parse import parse_qsl
            q_dict = {k: v for k, v in parse_qsl(request.url.query, keep_blank_values=False)}
            if q_dict:
                query_obj = _sanitize_audit_obj(q_dict)
    except Exception:
        pass

    status_code = 500
    error_detail = ""
    try:
        response = await call_next(request)
        status_code = response.status_code
        return response
    except Exception as exc:
        error_detail = f" ({type(exc).__name__})"
        raise
    finally:
        # Avoid duplicate row when email cleanup succeeds (email_bulk_cleanup already logs rich counts)
        if not (path == "/api/email/cleanup/execute" and status_code < 400):
            path_lower = path.lower()
            is_medium_risk = method == "DELETE" or any(
                kw in path_lower
                for kw in ("delete", "cleanup", "remove", "send", "execute", "logout", "push", "merge")
            )
            risk_level = "medium" if is_medium_risk else "low"
            execution_status = "SUCCESS" if status_code < 400 else "FAILED"
            action_label, user_req_text, summary_text = _humanize_audit_entry(
                method, path, payload_obj, query_obj, status_code, error_detail
            )
            try:
                db.log_event(
                    user_request=user_req_text[:400],
                    action=action_label[:120],
                    risk_level=risk_level,
                    approval_required=False,
                    approval_result="USER_INITIATED",
                    execution_status=execution_status,
                    result_summary=summary_text[:400],
                )
            except Exception:
                pass


# -----------------------------------------------------------------------------
# Request Schemas
# -----------------------------------------------------------------------------
class ChatAttachment(BaseModel):
    name: str
    size: Optional[int] = 0
    type: Optional[str] = ""
    data: Optional[str] = None


class ChatRequest(BaseModel):
    message: str
    mode: Optional[str] = "safe"
    workspace: Optional[str] = None
    attachments: Optional[List[ChatAttachment]] = None
    history: Optional[List[Dict[str, Any]]] = None
    llm_enabled: Optional[bool] = True
    chat_id: Optional[str] = None


class RAGQueryRequest(BaseModel):
    chat_id: str
    message: str
    history: Optional[List[Dict[str, Any]]] = None
    top_k: Optional[int] = None


class RAGRedactRequest(BaseModel):
    chat_id: str
    document_id: str


class RAGAnalyzeRequest(BaseModel):
    chat_id: str
    document_id: str
    question: Optional[str] = None


class GoalPlanRequest(BaseModel):
    goal: str
    workspace: Optional[str] = None


class ExecutePlanRequest(BaseModel):
    task_id: str
    approved: bool = True


class TaskCreateRequest(BaseModel):
    goal: str
    auto_plan: bool = False
    status: Optional[str] = None


class ReadDocRequest(BaseModel):
    path: str
    max_chars: int = 4000


class EmailDraftRequest(BaseModel):
    to: str
    subject: str
    body: str


class EmailSendRequest(BaseModel):
    to: str
    subject: str
    body: str
    draft_id: Optional[int] = None


class EmailSummarizeRequest(BaseModel):
    message_id: str


class EmailReplyRequest(BaseModel):
    message_id: str
    tone: Optional[str] = "professional"
    user_notes: Optional[str] = ""


class EmailLinkAccountRequest(BaseModel):
    email: str
    account_type: Optional[str] = "demo"
    imap_host: Optional[str] = ""
    imap_port: Optional[int] = 993
    smtp_host: Optional[str] = ""
    smtp_port: Optional[int] = 587
    username: Optional[str] = ""
    password: Optional[str] = ""


class EmailClassifyRequest(BaseModel):
    message_id: Optional[str] = None
    force: bool = False


class EmailCategoryUpdateRequest(BaseModel):
    message_id: str
    category: str


class EmailSenderReputationRequest(BaseModel):
    sender_email: str
    reputation: str  # trusted, blocked, neutral
    display_name: Optional[str] = ""


class EmailBulkCleanupRequest(BaseModel):
    message_ids: List[str]
    confirm: bool = True


class EmailContextReplyRequest(BaseModel):
    message_id: str
    reply_type: Optional[str] = "professional"  # professional, concise, friendly, detailed, decline, custom, ai_smart, new_context_draft
    user_guidance: Optional[str] = ""


class EmailPrivacySettingsRequest(BaseModel):
    allow_cloud_processing: bool


class EmailMemoryUpdateRequest(BaseModel):
    memory_id: int
    is_completed: bool = True
    is_expired: bool = False


class EmailToggleStarRequest(BaseModel):
    message_id: str
    is_starred: Optional[bool] = None


class GitHubAddRepoRequest(BaseModel):
    repo: str


class GitHubAnalyzeRepoRequest(BaseModel):
    force_refresh: bool = False


class GitHubChatQueryRequest(BaseModel):
    repo_name: str
    message: str
    repo_id: Optional[int] = None
    commit_sha: Optional[str] = None
    session_id: Optional[int] = None


class GitHubChatClearRequest(BaseModel):
    repo_name: str
    session_id: Optional[int] = None


class GitHubChatNewSessionRequest(BaseModel):
    repo_name: str
    commit_sha: Optional[str] = None
    repo_id: Optional[int] = None
    title: Optional[str] = "New Chat"


# Milestone 9 - Prompt 4: Developer Workbench Models
class GitHubIssueCreateRequest(BaseModel):
    repo_name: str
    title: str
    body: str = ""
    labels: Optional[List[str]] = None
    assignees: Optional[List[str]] = None
    approved: bool = False


class GitHubIssueUpdateRequest(BaseModel):
    repo_name: str
    state: Optional[str] = None
    title: Optional[str] = None
    body: Optional[str] = None
    labels: Optional[List[str]] = None
    approved: bool = False


class GitHubIssueCommentRequest(BaseModel):
    repo_name: str
    body: str
    approved: bool = False


class GitHubIssueSummarizeRequest(BaseModel):
    repo_name: str


class GitHubPRReviewRequest(BaseModel):
    repo_name: str


class GitHubPRCommentRequest(BaseModel):
    repo_name: str
    body: str
    approved: bool = False


class GitHubWorkflowAnalyzeRequest(BaseModel):
    repo_name: str


class GitHubWorkflowRerunRequest(BaseModel):
    repo_name: str
    approved: bool = False


class CalendarEventRequest(BaseModel):
    title: str
    start_time: str
    end_time: str
    description: str = ""
    recurrence: str = "none"
    custom_days: Optional[List[int]] = None
    sync_to_google: bool = False
    calendar_id: Optional[str] = "primary"
    access_token: Optional[str] = None
    frequency: str = "none"
    weekdays: Optional[List[str]] = None
    repeat_until: Optional[str] = None


class BrowserFetchRequest(BaseModel):
    url: str
    max_chars: int = 4000


class AttendanceSessionStartRequest(BaseModel):
    course_name: Optional[str] = None
    course: Optional[str] = None
    section: str = "Section A"
    rotation_interval_seconds: Optional[int] = None
    rotation_interval: Optional[int] = None
    host_url: Optional[str] = None
    use_tunnel: Optional[bool] = True


class AttendanceCheckinRequest(BaseModel):
    session_id: str
    token: str
    student_id: str
    student_name: str
    device_info: Optional[str] = "Mobile Client"
    device_id: Optional[str] = None


class AttendanceRotateRequest(BaseModel):
    session_id: str
    host_url: Optional[str] = None


class StudentNameUpdateRequest(BaseModel):
    course_name: str
    section: Optional[str] = "Section A"
    student_id: str
    new_name: str


def _extract_request_host(request: Optional[Request] = None) -> str:
    """Determine best external URL from active Cloudflare tunnel, client request headers, or local network IP."""
    try:
        from app.tunnel import get_tunnel_url
        tunnel_url = get_tunnel_url()
        if tunnel_url:
            return tunnel_url
    except Exception:
        pass

    if request:
        host_header = request.headers.get("host")
        if host_header:
            scheme = request.url.scheme or "http"
            return f"{scheme}://{host_header}"
    lan_ip = get_local_ip()
    return f"http://{lan_ip}:8000" if lan_ip != "127.0.0.1" else "http://127.0.0.1:8000"


# -----------------------------------------------------------------------------
# API Endpoints
# -----------------------------------------------------------------------------
@server_app.get("/api/status")
def get_status() -> Dict[str, Any]:
    """Return system readiness, active LLM model, and workspace metrics."""
    workspaces = WorkspaceManager.list_workspaces()
    sys_info = get_system_info()
    provider = os.getenv("LLM_PROVIDER", "ollama")
    model = (
        os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
        if provider == "ollama"
        else os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    )
    lan_ip = get_local_ip()
    return {
        "status": "online",
        "llm_provider": provider,
        "llm_model": model,
        "workspaces_count": len(workspaces),
        "cpu_usage": sys_info.get("cpu_percent", 0),
        "ram_usage": sys_info.get("memory", {}).get("percent", 0),
        "platform": sys_info.get("platform", "Windows"),
        "lan_ip": lan_ip,
        "network_url": f"http://{lan_ip}:8000" if lan_ip != "127.0.0.1" else None,
    }


@server_app.get("/api/workspaces")
def list_workspaces() -> List[Dict[str, Any]]:
    """Return all configured workspaces."""
    return [w.to_dict() for w in WorkspaceManager.list_workspaces()]


@server_app.get("/api/workspaces/presets")
def get_workspace_presets() -> Dict[str, Any]:
    """Return common user directory presets with local paths."""
    from pathlib import Path
    home = Path.home()
    return {
        "downloads": {
            "name": "Downloads",
            "path": str(home / "Downloads"),
            "exists": (home / "Downloads").exists(),
        },
        "documents": {
            "name": "Documents",
            "path": str(home / "Documents"),
            "exists": (home / "Documents").exists(),
        },
        "desktop": {
            "name": "Desktop",
            "path": str(home / "Desktop"),
            "exists": (home / "Desktop").exists(),
        },
        "project": {
            "name": "Project Root",
            "path": str(Path.cwd().resolve()),
            "exists": True,
        },
    }


@server_app.post("/api/workspaces")
def add_workspace(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Add a new authorized workspace."""
    path = payload.get("path")
    name = payload.get("name")
    perms = payload.get("permissions", ["READ", "WRITE"])
    if not path or not name:
        raise HTTPException(status_code=400, detail="Path and name are required")
    try:
        ws = WorkspaceManager.add_workspace(path, name=name, permissions=perms)
        return {"success": True, "workspace": ws.to_dict()}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@server_app.delete("/api/workspaces/{workspace_id}")
def delete_workspace(workspace_id: str) -> Dict[str, Any]:
    """Unregister an authorized workspace."""
    success = WorkspaceManager.remove_workspace(workspace_id)
    if not success:
        ws = WorkspaceManager.get_workspace_by_name(workspace_id)
        if ws:
            success = WorkspaceManager.remove_workspace(ws.workspace_id)
    if not success:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return {"success": True, "workspace_id": workspace_id}


@server_app.patch("/api/workspaces/{workspace_id}/toggle")
def toggle_workspace(workspace_id: str) -> Dict[str, Any]:
    """Toggle workspace enabled/disabled."""
    ws = WorkspaceManager.get_workspace(workspace_id)
    if not ws:
        ws = WorkspaceManager.get_workspace_by_name(workspace_id)
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    if ws.enabled:
        WorkspaceManager.disable_workspace(ws.workspace_id)
    else:
        WorkspaceManager.enable_workspace(ws.workspace_id)
    updated = WorkspaceManager.get_workspace(ws.workspace_id)
    return {"success": True, "workspace": updated.to_dict() if updated else {}}


@server_app.get("/api/system/access_mode")
def get_system_access_mode() -> Dict[str, Any]:
    """Inspect whether All Files mode or Sandboxed Workspaces mode is active."""
    all_files = WorkspaceManager.is_all_files_mode()
    return {
        "all_files_mode": all_files,
        "mode_label": "All Files Access" if all_files else "Sandboxed Workspaces",
    }


@server_app.post("/api/system/access_mode")
def set_system_access_mode(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Dynamically toggle All Files access mode."""
    enable = bool(payload.get("all_files_mode", True))
    WorkspaceManager.set_all_files_mode(enable)
    return {
        "success": True,
        "all_files_mode": WorkspaceManager.is_all_files_mode(),
        "mode_label": (
            "All Files Access"
            if WorkspaceManager.is_all_files_mode()
            else "Sandboxed Workspaces"
        ),
    }


def _fetch_installed_ollama_models(timeout: float = 15.0) -> list[Dict[str, Any]]:
    """Return every model installed in the local Ollama daemon, sorted by name."""
    import json
    import urllib.request

    req = urllib.request.Request("http://127.0.0.1:11434/api/tags")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    models: list[Dict[str, Any]] = []
    for item in data.get("models", []) or []:
        name = item.get("name") or item.get("model") or ""
        if not name:
            continue
        details = item.get("details") or {}
        models.append(
            {
                "name": name,
                "size": item.get("size"),
                "modified_at": item.get("modified_at"),
                "parameter_size": details.get("parameter_size") or "",
                "family": details.get("family") or "",
            }
        )
    models.sort(key=lambda entry: entry["name"].lower())
    return models


@server_app.get("/api/llm/status")
def api_llm_status() -> Dict[str, Any]:
    """Return real-time status of local Ollama and Groq cloud configurations."""
    from app.llm import is_ollama_online
    ollama_ok = is_ollama_online()
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    provider = os.getenv("LLM_PROVIDER", "ollama").lower()
    model_name = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")

    models: list[str] = []
    if ollama_ok:
        try:
            models = [entry["name"] for entry in _fetch_installed_ollama_models(timeout=2)]
        except Exception:
            pass

    is_available = ollama_ok if provider == "ollama" else bool(groq_key)
    return {
        "provider": provider,
        "ollama_online": ollama_ok,
        "ollama_model": model_name,
        "ollama_models_installed": models,
        "groq_configured": bool(groq_key),
        "groq_model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
        "groq_key_preview": f"{groq_key[:6]}...{groq_key[-4:]}" if len(groq_key) > 10 else "",
        "llm_available": is_available,
    }


def fetch_groq_models(api_key: str) -> list[str]:
    """Fetch active chat models from Groq using provided API key."""
    import groq

    client = groq.Client(api_key=api_key.strip(), timeout=10.0)
    data = client.models.list().data
    ids = [m.id for m in data if hasattr(m, "id")]
    # Filter for chat/completion models, excluding whisper/guard/embedding models
    non_chat = ("whisper", "guard", "embedding", "moderation", "tts", "stt")
    chat_models = [mid for mid in ids if not any(k in mid.lower() for k in non_chat)]
    return chat_models if chat_models else ids


@server_app.post("/api/llm/groq/models")
def api_groq_models(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Fetch list of accessible models directly from Groq for the given API key."""
    groq_key = str(payload.get("groq_api_key") or os.getenv("GROQ_API_KEY", "") or "").strip()
    if not groq_key:
        return {"success": False, "error": "Groq API key is required."}
    try:
        models = fetch_groq_models(groq_key)
        return {"success": True, "models": models}
    except Exception as e:
        err_msg = str(e)
        if "401" in err_msg or "invalid_api_key" in err_msg.lower():
            return {"success": False, "error": "Invalid Groq API key. Check console.groq.com."}
        return {"success": False, "error": f"Failed to fetch Groq models: {err_msg}"}


@server_app.post("/api/llm/config")
def api_llm_config(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Configure active LLM provider (Ollama or Groq) and update credentials."""
    provider = payload.get("provider", "").lower().strip()
    groq_key = payload.get("groq_api_key")
    groq_model = payload.get("groq_model")
    ollama_model = payload.get("ollama_model")

    env_path = Path(".env")
    env_lines = env_path.read_text(encoding="utf-8").splitlines() if env_path.exists() else []

    def _set_env_key(key: str, val: str) -> list[str]:
        os.environ[key] = val
        found = False
        new_lines = []
        for line in env_lines:
            if line.startswith(f"{key}=") or line.startswith(f"{key} ="):
                new_lines.append(f"{key}={val}")
                found = True
            else:
                new_lines.append(line)
        if not found:
            new_lines.append(f"{key}={val}")
        return new_lines

    active_groq_model = None
    if groq_key is not None:
        groq_clean = groq_key.strip()
        if groq_clean:
            import groq

            try:
                client = groq.Client(api_key=groq_clean, timeout=10.0)
                available = fetch_groq_models(groq_clean)
            except Exception as e:
                err_msg = str(e)
                if "401" in err_msg or "invalid_api_key" in err_msg.lower():
                    clean_err = "Invalid Groq API key. Please check your key from console.groq.com."
                else:
                    clean_err = f"Groq authentication error: {err_msg}"
                return {"success": False, "error": clean_err}

            def _model_priority(name: str) -> int:
                n = name.lower()
                if "qwen" in n:
                    return 1
                if "gpt-oss" in n:
                    return 2
                if "llama" in n:
                    return 3
                if "english" in n:
                    return 4
                if "allam" in n or "arabic" in n:
                    return 10
                return 5

            available.sort(key=_model_priority)
            req_model = (groq_model or "").strip()
            target_model = (
                req_model
                if req_model
                else (available[0] if available else "qwen/qwen3.8-27b")
            )

            # Try requested model, and fallback to any available model from the account
            candidates = [target_model] + [m for m in available if m != target_model]
            working_model = None
            last_err = ""

            for candidate in candidates:
                try:
                    client.chat.completions.create(
                        model=candidate,
                        messages=[{"role": "user", "content": "hi"}],
                        max_tokens=3,
                    )
                    working_model = candidate
                    break
                except Exception as ex:
                    last_err = str(ex)
                    continue

            if not working_model:
                return {
                    "success": False,
                    "error": f"Groq test invocation failed for '{target_model}': {last_err}",
                    "available_models": available,
                }

            active_groq_model = working_model
            env_lines = _set_env_key("GROQ_API_KEY", groq_clean)
            env_lines = _set_env_key("GROQ_MODEL", working_model)
    elif groq_model:
        env_lines = _set_env_key("GROQ_MODEL", groq_model.strip())

    if ollama_model:
        env_lines = _set_env_key("OLLAMA_MODEL", ollama_model.strip())

    if "cpu_mode" in payload:
        cpu_m = bool(payload["cpu_mode"])
        env_lines = _set_env_key("OLLAMA_CPU_MODE", "1" if cpu_m else "0")
        if cpu_m:
            os.environ["OLLAMA_GPU_OVERHEAD"] = "0"
            os.environ["CUDA_VISIBLE_DEVICES"] = ""
        else:
            os.environ.pop("OLLAMA_GPU_OVERHEAD", None)
            os.environ.pop("CUDA_VISIBLE_DEVICES", None)

    if provider in ("ollama", "groq"):
        env_lines = _set_env_key("LLM_PROVIDER", provider)

    env_path.write_text("\n".join(env_lines) + "\n", encoding="utf-8")

    # Reset cached LLM singletons so the new API key / provider takes effect immediately
    try:
        import app.agent as _agent_mod
        _agent_mod.llm = None
        _agent_mod.llm_with_tools = None
    except Exception:
        pass
    try:
        import app.tasks.goal_planner as _gp_mod
        _gp_mod.llm = None  # type: ignore[attr-defined]
    except Exception:
        pass
    try:
        import app.tasks.planner as _pl_mod
        _pl_mod.llm = None  # type: ignore[attr-defined]
    except Exception:
        pass

    from app.llm import is_ollama_online

    active_prov = os.getenv("LLM_PROVIDER", "ollama")
    is_avail = is_ollama_online() if active_prov == "ollama" else bool(os.getenv("GROQ_API_KEY"))

    msg = f"LLM provider updated to {active_prov}."
    if active_groq_model:
        msg = f"Connected to Groq using model: {active_groq_model}."

    model_key = "GROQ_MODEL" if active_prov == "groq" else "OLLAMA_MODEL"
    return {
        "success": True,
        "provider": active_prov,
        "model": active_groq_model or os.getenv(model_key),
        "llm_available": is_avail,
        "message": msg,
    }


@server_app.post("/api/llm/start_ollama")
def api_start_ollama(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Attempt to launch the local Ollama background server if installed.

    Accepts optional JSON body:
      { "cpu_mode": true }   — forces CPU-only by setting OLLAMA_GPU_OVERHEAD=0
                               and CUDA_VISIBLE_DEVICES="" before launching.
    """
    import shutil
    import subprocess
    import time

    from app.llm import is_ollama_online

    if payload is None:
        payload = {}

    cpu_mode = bool(payload.get("cpu_mode", False))

    if is_ollama_online():
        return {
            "success": True,
            "message": "Ollama is already online and listening on port 11434.",
            "cpu_mode": cpu_mode,
        }

    ollama_path = shutil.which("ollama") or ""
    if not ollama_path:
        import platform as _platform
        _sys = _platform.system()
        if _sys == "Windows":
            _local = os.environ.get("LOCALAPPDATA", "")
            _candidate = os.path.join(_local, "Programs", "Ollama", "ollama.exe") if _local else ""
            ollama_path = _candidate if _candidate and Path(_candidate).exists() else ""
        elif _sys == "Darwin":
            _candidate = "/Applications/Ollama.app/Contents/Resources/ollama"
            ollama_path = _candidate if Path(_candidate).exists() else ""
        else:
            ollama_path = "/usr/local/bin/ollama" if Path("/usr/local/bin/ollama").exists() else ""
    if not ollama_path or not Path(ollama_path).exists():
        return {
            "success": False,
            "error": "Ollama executable not found. Please install from ollama.com.",
        }

    try:
        env = os.environ.copy()
        if cpu_mode:
            # Force CPU-only: disable GPU overhead and hide CUDA/ROCm devices
            env["OLLAMA_GPU_OVERHEAD"] = "0"
            env["CUDA_VISIBLE_DEVICES"] = ""
            env["HIP_VISIBLE_DEVICES"] = ""
            env["ROCR_VISIBLE_DEVICES"] = ""
            # Also persist these to the .env file so subsequent launches use CPU
            env_path = Path(".env")
            env_lines = (
                env_path.read_text(encoding="utf-8").splitlines()
                if env_path.exists()
                else []
            )

            def _set_or_update(lines: list, key: str, val: str) -> list:
                found = False
                result = []
                for line in lines:
                    if line.startswith(f"{key}=") or line.startswith(f"{key} ="):
                        result.append(f"{key}={val}")
                        found = True
                    else:
                        result.append(line)
                if not found:
                    result.append(f"{key}={val}")
                return result

            env_lines = _set_or_update(env_lines, "OLLAMA_GPU_OVERHEAD", "0")
            env_lines = _set_or_update(env_lines, "CUDA_VISIBLE_DEVICES", "")
            env_lines = _set_or_update(env_lines, "HIP_VISIBLE_DEVICES", "")
            env_lines = _set_or_update(env_lines, "ROCR_VISIBLE_DEVICES", "")
            env_path.write_text("\n".join(env_lines) + "\n", encoding="utf-8")
            # Also set in current process env
            os.environ["OLLAMA_GPU_OVERHEAD"] = "0"
            os.environ["CUDA_VISIBLE_DEVICES"] = ""
            os.environ["HIP_VISIBLE_DEVICES"] = ""
            os.environ["ROCR_VISIBLE_DEVICES"] = ""

        subprocess.Popen(
            [ollama_path, "serve"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            env=env,
        )
        # Give it up to 5 seconds to come online
        for _ in range(5):
            time.sleep(1)
            if is_ollama_online():
                mode_label = "CPU-only mode" if cpu_mode else "GPU-accelerated mode"
                return {
                    "success": True,
                    "message": f"Ollama started successfully in {mode_label}.",
                    "cpu_mode": cpu_mode,
                }

        return {
            "success": False,
            "message": (
                "Ollama launched but is still starting up. Wait a few seconds and try again."
            ),
            "cpu_mode": cpu_mode,
        }
    except Exception as e:
        return {"success": False, "error": f"Failed to start Ollama: {e}"}


@server_app.post("/api/llm/ollama/models")
def api_ollama_models(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Start the local Ollama daemon when needed and list every installed model.

    Accepts optional JSON body:
      { "cpu_mode": true }   — forwarded to the daemon launcher.
    """
    from app.llm import is_ollama_online

    body = payload or {}
    cpu_mode = bool(body.get("cpu_mode", False))
    started = False
    start_message = ""

    if not is_ollama_online():
        start_result = api_start_ollama({"cpu_mode": cpu_mode})
        if not start_result.get("success"):
            return {
                "success": False,
                "models": [],
                "started": False,
                "error": start_result.get("error")
                or start_result.get("message")
                or "Could not start Ollama.",
            }
        started = True
        start_message = start_result.get("message") or "Ollama started."

    try:
        models = _fetch_installed_ollama_models()
    except Exception as e:
        return {
            "success": False,
            "models": [],
            "started": started,
            "error": f"Ollama is online but its model list could not be read: {e}",
        }

    if not models:
        message = (
            "Ollama is running but no models are installed. "
            "Pull one first, e.g. ollama pull qwen2.5:3b"
        )
    elif started:
        message = f"{start_message} Found {len(models)} installed model(s)."
    else:
        message = f"Found {len(models)} installed model(s)."

    return {
        "success": True,
        "models": models,
        "count": len(models),
        "started": started,
        "configured_model": os.getenv("OLLAMA_MODEL", "qwen2.5:3b"),
        "message": message,
    }


_GPU_STATUS_CACHE: Optional[Dict[str, Any]] = None


@server_app.get("/api/llm/gpu_status")
def api_gpu_status(force: bool = False) -> Dict[str, Any]:
    """
    Detect whether a GPU suitable for LLM inference is available.

    Detection order:
      1. Apple Silicon (arm64 Darwin) - always Metal-capable, treated as gpu_available=True
      2. nvidia-smi (NVIDIA, all platforms)
      3. rocm-smi (AMD ROCm, Linux)
      4. WMI via PowerShell (Windows fallback)
      5. lspci (Linux fallback when no driver tools found)
    Intel integrated graphics are treated as cpu-only.
    """
    global _GPU_STATUS_CACHE
    forced_cpu = (
        os.getenv("OLLAMA_CPU_MODE", "0") == "1"
        or os.getenv("OLLAMA_GPU_OVERHEAD", "") == "0"
    )
    if _GPU_STATUS_CACHE is not None and not force:
        cached = dict(_GPU_STATUS_CACHE)
        cached["forced_cpu_mode"] = forced_cpu
        return cached
    import platform
    import subprocess

    gpu_available = False
    gpu_name = ""
    gpu_type = "none"
    _sys = platform.system()

    # 1. Apple Silicon: arm64 Darwin always has Metal GPU support in Ollama
    if _sys == "Darwin" and platform.machine() == "arm64":
        try:
            result = subprocess.run(
                ["system_profiler", "SPHardwareDataType"],
                capture_output=True, text=True, timeout=5
            )
            chip = ""
            for line in result.stdout.splitlines():
                if "Chip" in line or "Processor" in line:
                    chip = line.split(":")[-1].strip()
                    break
            gpu_name = chip if chip else "Apple Silicon"
        except Exception:
            gpu_name = "Apple Silicon"
        gpu_available = True
        gpu_type = "apple_metal"

    # 2. NVIDIA via nvidia-smi (works on Linux, Windows, occasionally Mac with eGPU)
    if not gpu_available:
        try:
            result = subprocess.run(
                ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                capture_output=True, text=True, timeout=3
            )
            if result.returncode == 0 and result.stdout.strip():
                gpu_name = result.stdout.strip().splitlines()[0].strip()
                gpu_available = True
                gpu_type = "nvidia"
        except Exception:
            pass

    # 3. AMD via rocm-smi (Linux)
    if not gpu_available:
        try:
            result = subprocess.run(
                ["rocm-smi", "--showproductname"],
                capture_output=True, text=True, timeout=3
            )
            if result.returncode == 0 and result.stdout.strip():
                for line in result.stdout.splitlines():
                    if "GPU" in line.upper() and ":" in line:
                        gpu_name = line.split(":")[-1].strip()
                        break
                gpu_name = gpu_name or "AMD GPU (ROCm)"
                gpu_available = True
                gpu_type = "amd"
        except Exception:
            pass

    # 4. Windows WMI via PowerShell
    if not gpu_available and _sys == "Windows":
        try:
            cmd = (
                "(Get-CimInstance Win32_VideoController | "
                "Select-Object -ExpandProperty Name) -join ','"
            )
            result = subprocess.run(
                ["powershell", "-NoProfile", "-Command", cmd],
                capture_output=True, text=True, timeout=5
            )
            if result.returncode == 0:
                names = [n.strip() for n in result.stdout.strip().split(",") if n.strip()]
                for name in names:
                    n_lower = name.lower()
                    nvidia_keys = ("nvidia", "geforce", "quadro", "tesla", "rtx", "gtx")
                    intel_keys = ("iris", "uhd", "hd graphics", "arc")
                    if any(k in n_lower for k in nvidia_keys):
                        gpu_name = name
                        gpu_available = True
                        gpu_type = "nvidia"
                        break
                    elif any(k in n_lower for k in ("amd", "radeon", "rx ")):
                        gpu_name = name
                        gpu_available = True
                        gpu_type = "amd"
                        break
                    elif "intel" in n_lower and any(k in n_lower for k in intel_keys):
                        # Intel Arc is discrete and capable; Iris/UHD is integrated
                        if "arc" in n_lower:
                            gpu_name = name
                            gpu_available = True
                            gpu_type = "intel_arc"
                            break
                        else:
                            gpu_name = gpu_name or name
                            gpu_type = "intel_integrated"
                if not gpu_name and names:
                    gpu_name = names[0]
        except Exception:
            pass

    # 5. Linux fallback: lspci
    if not gpu_available and _sys == "Linux":
        try:
            result = subprocess.run(
                ["lspci"],
                capture_output=True, text=True, timeout=5
            )
            if result.returncode == 0:
                for line in result.stdout.splitlines():
                    l_lower = line.lower()
                    if "vga" in l_lower or "3d controller" in l_lower or "display" in l_lower:
                        device = line.split(":")[-1].strip() if ":" in line else line.strip()
                        if any(k in l_lower for k in ("nvidia",)):
                            gpu_name = device
                            gpu_available = True
                            gpu_type = "nvidia"
                            break
                        elif any(k in l_lower for k in ("amd", "radeon")):
                            gpu_name = device
                            gpu_available = True
                            gpu_type = "amd"
                            break
                        elif "intel" in l_lower:
                            gpu_name = gpu_name or device
                            gpu_type = "intel_integrated"
        except Exception:
            pass

    forced_cpu = os.getenv("OLLAMA_GPU_OVERHEAD", "") == "0"

    res = {
        "gpu_available": gpu_available,
        "gpu_name": gpu_name or "Unknown",
        "gpu_type": gpu_type,
        "platform": _sys,
        "forced_cpu_mode": forced_cpu,
        "recommend_cpu_mode": not gpu_available,
        "recommendation": (
            f"GPU detected: {gpu_name} ({gpu_type}). GPU-accelerated inference available."
            if gpu_available
            else f"No capable GPU detected ({gpu_name or 'none'}). CPU mode recommended."
        ),
    }
    _GPU_STATUS_CACHE = res
    return res


@server_app.get("/api/audit")
def get_audit(limit: int = 25) -> List[Dict[str, Any]]:
    """Return recent SQLite audit events."""
    return db.get_recent_logs(limit=limit)


@server_app.get("/api/tasks")
def get_recent_tasks(limit: int = 50) -> List[Dict[str, Any]]:
    """Return recent tasks and their step states."""
    tasks = db.list_task_records(limit=limit)
    out = []
    for t in tasks:
        t_obj = Task.from_dict(t)
        steps = db.get_task_steps_records(t_obj.task_id)
        out.append({**t_obj.to_dict(), "goal": t_obj.user_request, "steps": steps})
    return out


@server_app.post("/api/tasks/create")
def create_pending_task(req: TaskCreateRequest) -> Dict[str, Any]:
    """Create and persist a pending task record without immediately executing it."""
    clean_goal = (req.goal or "").strip()
    if not clean_goal:
        return {"success": False, "error": "Task goal cannot be empty."}

    steps_spec: List[Dict[str, Any]] = []
    if req.auto_plan:
        try:
            plan = GoalPlanner.plan_goal(clean_goal)
            for i, s in enumerate(plan.steps):
                steps_spec.append(
                    {
                        "step_order": s.get("step_order", i + 1),
                        "action": s.get("action"),
                        "arguments": s.get("arguments", {}),
                    }
                )
        except Exception:
            steps_spec = []

    task = TaskManager.create_task(clean_goal, steps_spec)
    final_status = str(req.status or "PENDING").upper()
    if final_status in ("RUNNING", "COMPLETED", "FAILED"):
        db.update_task_record(task.task_id, status=final_status)
    else:
        final_status = "PENDING"
    return {
        "success": True,
        "task_id": task.task_id,
        "goal": clean_goal,
        "status": final_status,
        "task": {**task.to_dict(), "goal": task.user_request},
    }


@server_app.post("/api/tasks/{task_id}/run")
def run_existing_task(
    task_id: str, payload: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """Plan (if needed) and execute an existing persistent task record."""
    task = TaskManager.get_task(task_id)
    if not task:
        return {"success": False, "error": f"Task '{task_id}' not found."}

    if not task.steps:
        try:
            plan = GoalPlanner.plan_goal(task.user_request)
            if not plan.steps:
                return {
                    "success": False,
                    "error": plan.summary
                    or "No executable automation steps could be planned for this goal.",
                }
            for i, s in enumerate(plan.steps):
                order = s.get("step_order", i + 1)
                db.create_step_record(
                    step_id=f"{task.task_id}_s{order}",
                    task_id=task.task_id,
                    step_order=order,
                    action=str(s.get("action", "")).lower().strip(),
                    arguments=dict(s.get("arguments", {})),
                    status="PENDING",
                )
            task = TaskManager.get_task(task_id)
            if not task or not task.steps:
                return {"success": False, "error": "Failed to persist planned steps."}
        except Exception as exc:
            return {"success": False, "error": str(exc)}

    approved = True if payload is None else bool(payload.get("approved", True))
    executed = StepExecutor.execute_task(
        task,
        confirm_callback=lambda a, p, d: approved,
    )
    return {
        "success": executed.status in (TaskStatus.COMPLETED, TaskStatus.PARTIAL_FAILURE),
        "task_id": task_id,
        "status": executed.status.value,
        "error_summary": executed.error_summary,
        "steps": [s.to_dict() for s in executed.steps],
    }


@server_app.patch("/api/tasks/{task_id}/status")
def update_task_status_endpoint(task_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    """Update a task's status (PENDING, RUNNING, COMPLETED, FAILED)."""
    new_status = str(payload.get("status") or "COMPLETED").upper().strip()
    if new_status not in ("PENDING", "RUNNING", "COMPLETED", "FAILED"):
        raise HTTPException(status_code=400, detail="Invalid task status.")
    rec = db.get_task_record(task_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Task not found.")
    db.update_task_record(task_id, status=new_status)
    return {"success": True, "task_id": task_id, "status": new_status}


@server_app.delete("/api/tasks/{task_id}")
def delete_existing_task(task_id: str) -> Dict[str, Any]:
    """Delete a task record and its step history."""
    deleted = db.delete_task_record(task_id)
    if not deleted:
        return {"success": False, "error": f"Task '{task_id}' not found.", "task_id": task_id}
    return {"success": True, "task_id": task_id}


def _analyze_attached_document(
    file_name: str, file_path: Path, file_text: str, user_query: str
) -> str:
    """Analyze an attached file and generate a comprehensive executive summary."""
    clean_text = _redact_secrets(file_text)
    if not clean_text or len(clean_text.strip()) < 5:
        return f"Notice: Could not extract readable text from attached file **{file_name}**."

    # Attempt LLM generation
    try:
        from app.llm import get_configured_llm

        llm = get_configured_llm()
        prompt = (
            f"You are an expert AI document analyst assisting a developer.\n"
            f"The user attached a document named '{file_name}'.\n"
            f"User Question: '{user_query}'\n\n"
            f"--- EXTRACTED CONTENT (EXCERPT) ---\n"
            f"{clean_text[:3500]}\n"
            f"--- END OF EXCERPT ---\n\n"
            "Please provide an accurate, well-structured response answering the user question. "
            "Include: Document title, high-level summary of what it is, "
            "core topics/milestones covered, and key takeaways."
        )
        response = llm.invoke(prompt)
        res = str(getattr(response, "content", response) or "")
        if res and len(res.strip()) > 40 and "canned" not in res.lower():
            return res.strip()
    except Exception:
        pass

    # Heuristic structured summary
    lines = [item.strip() for item in clean_text.splitlines() if item.strip()]
    title = lines[0] if lines else file_name
    total_words = len(clean_text.split())

    sections = []
    for line in lines[:30]:
        if any(
            h in line.lower()
            for h in [
                "milestone",
                "roadmap",
                "purpose",
                "overview",
                "architecture",
                "goal",
                "summary",
                "layer",
                "principle",
                "handover",
                "safety",
                "scope",
            ]
        ):
            if line not in sections and len(line) < 140:
                sections.append(line)

    result = [
        f"**Document Analysis: `{file_name}`**\n",
        "### Document Overview",
    ]

    intro_lines = [
        item
        for item in lines[1:8]
        if len(item) > 25 and not item.startswith("Page") and not item.startswith("http")
    ][:3]
    if intro_lines:
        result.append(" ".join(intro_lines))
    else:
        result.append(
            f"This document is a technical reference containing ~{total_words} words "
            f"detailing: **{title}**."
        )

    if sections:
        result.append("\n### Core Themes & Topics Identified:")
        for s in sections[:6]:
            result.append(f"- **{s}**")

    result.append("\n### Excerpt & Content Preview:")
    excerpts = [
        f"> {item}" for item in lines[3:12] if len(item) > 20 and not item.startswith("Page")
    ][:4]
    if excerpts:
        result.append("\n".join(excerpts))
    else:
        result.append(f"> {clean_text[:280]}...")

    result.append(
        f"\n---\n"
        f"*File Details: `{file_name}` • ~{total_words} words extracted • "
        f"Ready for automation or queries.*"
    )
    return "\n".join(result)


_ACTION_VERBS = (
    "organize",
    "move",
    "rename",
    "delete",
    "copy",
    "sort",
    "create folder",
    "create directory",
    "compress",
    "extract archive",
    "clean up",
    "cleanup",
)


def _looks_like_file_automation(message: str) -> bool:
    """Detect filesystem-automation intent so RAG does not hijack such requests."""
    lower = message.lower()
    has_verb = any(verb in lower for verb in _ACTION_VERBS)
    has_file_word = any(
        word in lower for word in ("file", "files", "folder", "folders", "directory", "disk")
    )
    return has_verb and has_file_word


def _try_rag_answer(req: "ChatRequest") -> Optional[Dict[str, Any]]:
    """
    Attempt to answer a chat message using the chat-isolated RAG pipeline.

    Returns a response dict when the chat has ready documents and RAG is
    configured, otherwise returns None so the normal pipeline can handle it.
    """
    if not req.chat_id or not req.message.strip():
        return None
    try:
        from app.rag import records as rag_records
        from app.rag.config import rag_configured
        from app.rag.pipeline import answer_query as rag_answer_query

        if not rag_configured():
            return None
        chat_id = rag_records.validate_chat_id(req.chat_id)
        if not rag_records.has_ready_documents(chat_id):
            return None
        if _looks_like_file_automation(req.message):
            return None

        result = rag_answer_query(chat_id, req.message, history=req.history)
        if not result.get("success"):
            return None
        return {
            "success": True,
            "type": "conversation",
            "message": result.get("answer", ""),
            "sources": result.get("sources", []),
            "llm_provider": result.get("llm_provider", ""),
            "rag": True,
        }
    except Exception:
        # Never break the normal chat pipeline due to a RAG failure.
        return None


@server_app.post("/api/chat")
def handle_chat_message(req: ChatRequest) -> Dict[str, Any]:
    """Unified conversational and agentic planning handler."""
    msg = req.message.strip()
    if not msg and not req.attachments:
        return {"success": False, "error": "Empty message"}

    # 0. Attached Document Inspection
    if req.attachments and len(req.attachments) > 0:
        att = req.attachments[0]
        safe_name = Path(att.name).name
        uploads_dir = Path("uploads")
        uploads_dir.mkdir(parents=True, exist_ok=True)
        saved_file = uploads_dir / safe_name

        if att.data and "base64," in att.data:
            import base64

            b64_str = att.data.split("base64,", 1)[1]
            try:
                saved_file.write_bytes(base64.b64decode(b64_str))
            except Exception:
                pass

        # Check saved file or fallback to local user directories
        target_path = saved_file
        if not target_path.exists() or target_path.stat().st_size == 0:
            dl_path = Path(os.path.expanduser("~/Downloads")) / safe_name
            if dl_path.exists():
                target_path = dl_path

        if target_path.exists():
            extracted_text = _extract_text_from_file(target_path, max_chars=8000)
            redacted_text = _redact_secrets(extracted_text)

            analysis = _analyze_attached_document(
                file_name=safe_name,
                file_path=target_path,
                file_text=redacted_text,
                user_query=msg or "What is this document?",
            )
            return {
                "success": True,
                "type": "conversation",
                "message": analysis,
                "file_analyzed": safe_name,
            }

    # 0b. Retrieval-Augmented Generation over this chat's uploaded documents.
    rag_response = _try_rag_answer(req)
    if rag_response is not None:
        return rag_response

    msg_lower = msg.lower()

    # File search / listing guard: DO NOT trigger hardware metrics if searching files/PDFs!
    file_intent_words = [
        "pdf",
        "file",
        "files",
        "document",
        "documents",
        "folder",
        "folders",
        "find",
        "search",
        "list",
        "locate",
    ]
    is_file_search_query = any(f in msg_lower for f in file_intent_words)

    # 1. Device Storage & System Metrics Inspection
    # Match only if explicitly asking for storage capacity, hardware metrics, or specs
    storage_keywords = [
        "storage space",
        "disk space",
        "storage capacity",
        "hardware",
        "cpu usage",
        "ram usage",
        "memory usage",
        "system specs",
        "hardware specs",
        "specs of this",
        "specs of device",
        "system info",
        "specs",
        "drive space",
        "how much storage",
        "how much ram",
        "how much disk",
    ]
    is_explicit_storage = (
        any(k in msg_lower for k in storage_keywords)
        or ("storage" in msg_lower and not is_file_search_query)
        or (
            ("cpu" in msg_lower or "ram" in msg_lower or "disk" in msg_lower)
            and not is_file_search_query
        )
        or (
            "device" in msg_lower
            and any(
                w in msg_lower
                for w in ["storage", "spec", "metric", "hardware", "memory", "ram", "cpu", "disk"]
            )
            and not is_file_search_query
        )
    )
    if is_explicit_storage and not any(k in msg_lower for k in ["delete", "remove", "clean disk"]):
        try:
            info = get_system_info()
            os_desc = f"{info.get('os')} {info.get('release')} ({info.get('architecture')})"
            proc_desc = f"{info.get('processor')} ({info.get('cpu_count')} logical cores)"
            ram_desc = (
                f"{info.get('ram_percent')}% utilized "
                f"({info.get('ram_available_gb')} GB free of {info.get('ram_total_gb')} GB total)"
            )
            resp_text = (
                f"**Device & System Metrics**\n\n"
                f"- **Operating System**: {os_desc}\n"
                f"- **Processor**: {proc_desc}\n"
                f"- **RAM Memory**: {ram_desc}\n"
                f"- **Device Storage**:\n"
                f"  - **Free Space**: {info.get('disk_free_gb')} GB\n"
                f"  - **Used Space**: {info.get('disk_used_gb')} GB ({info.get('disk_percent')}%)\n"
                f"  - **Total Capacity**: {info.get('disk_total_gb')} GB\n\n"
                "Your storage and workspace directories are accessible for local automation."
            )
            return {
                "success": True,
                "type": "conversation",
                "message": resp_text,
            }
        except Exception:
            pass

    # 2. Priority Email Summarization (Points-wise, Priority-wise, Uniquely numbered 1 to N)
    is_email_summary_query = (
        (
            any(w in msg_lower for w in ["summarize", "summary", "brief", "digest"])
            and any(e in msg_lower for e in ["mail", "email", "inbox", "message", "communication"])
        )
        or ("priority" in msg_lower and any(e in msg_lower for e in ["mail", "email", "inbox"]))
        or "numbering them uniquely" in msg_lower
    )

    if is_email_summary_query:
        try:
            acc = email_get_account()
            unread_res = email_search(category="unread", max_results=12)
            msgs = unread_res.get("messages", [])
            if not msgs:
                all_res = email_search(category="all", max_results=10)
                msgs = all_res.get("messages", [])

            if not msgs:
                return {
                    "success": True,
                    "type": "conversation",
                    "message": (
                        "No emails found in your inbox to summarize. Sync mail or check back later."
                    ),
                }

            # Sort strictly priority-wise: URGENT/SECURITY/HIGH -> NORMAL -> LOW
            priority_rank = {"urgent": 0, "security": 1, "high": 2, "normal": 3, "low": 4}
            sorted_msgs = sorted(
                msgs, key=lambda m: priority_rank.get((m.get("priority") or "normal").lower(), 3)
            )

            llm_summary = None
            try:
                from app.llm import get_configured_llm

                llm = get_configured_llm()
                emails_text = "\n\n".join(
                    [
                        f"Email #{i + 1} [Priority: {(m.get('priority') or 'normal').upper()}]\n"
                        f"From: {m.get('sender', 'Unknown')}\n"
                        f"Subject: {m.get('subject', '(No Subject)')}\n"
                        f"Date: {m.get('date', 'Today')}\n"
                        f"Body:\n{m.get('body', '')[:600]}"
                        for i, m in enumerate(sorted_msgs)
                    ]
                )
                num_msgs = len(sorted_msgs)
                summary_prompt = (
                    f"You are an executive AI assistant. Summarize {num_msgs} emails.\n"
                    f"Organize them by priority and uniquely number each from 1 to {num_msgs}.\n\n"
                    "STRICT REQUIREMENTS:\n"
                    f"1. ZERO EMOJIS.\n"
                    f"2. Number each email from 1 to {num_msgs}.\n"
                    f"3. For each email, provide:\n"
                    f"   - Header: #1 to #{num_msgs}. [PRIORITY] Subject — From: Sender\n"
                    f"   - Key Points: 2 concise bullet points summarizing content.\n"
                    f"   - Required Action: Specific follow-up or 'None (Informational)'.\n\n"
                    f"Emails:\n{emails_text}"
                )
                resp = llm.invoke(summary_prompt)
                content = str(getattr(resp, "content", resp)).strip()
                if content:
                    llm_summary = content
            except Exception:
                pass

            def _clean_body_text(txt: str) -> str:
                if not txt:
                    return ""
                # Strip HTML comments like <!--[if !mso]>...<![endif]-->
                cleaned = re.sub(r"<!--[\s\S]*?-->", " ", txt)
                # Strip HTML tags
                cleaned = re.sub(r"<[^>]+>", " ", cleaned)
                # Strip emojis
                emoji_re = (
                    r"[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|"
                    r"[\u2b50-\u2b55]|[\ufe0f]|[\u200d]"
                )
                cleaned = re.sub(emoji_re, "", cleaned)
                return re.sub(r"\s+", " ", cleaned).strip()

            if not llm_summary:
                lines = [
                    f"### Priority-Wise Executive Email Summary ({len(sorted_msgs)} Messages)\n",
                    f"*Organized priority-wise and numbered from 1 to {len(sorted_msgs)}.*\n",
                ]
                for i, m in enumerate(sorted_msgs, 1):
                    prio = (m.get("priority") or "normal").upper()
                    sender_clean = (
                        _clean_body_text(m.get("sender", "Unknown")).split("<")[0].strip()
                        or "Unknown"
                    )
                    subj = _clean_body_text(m.get("subject", "(No Subject)"))
                    body = _clean_body_text(m.get("body", ""))
                    summary_snippet = body[:160] + ("..." if len(body) > 160 else "")
                    if not summary_snippet.strip():
                        summary_snippet = "Automated notification or social feed update from sender."
                    action_item = (
                        "Immediate review and response needed"
                        if prio in ("URGENT", "SECURITY", "HIGH")
                        else "None (Informational update)"
                    )

                    lines.append(f"**#{i}. [{prio}] {subj}**")
                    lines.append(f"- **From**: `{sender_clean}` ({m.get('date', 'Today')})")
                    lines.append(f"- **Key Points**: {summary_snippet}")
                    lines.append(f"- **Required Action**: {action_item}\n")
                llm_summary = "\n".join(lines)

            return {
                "success": True,
                "type": "conversation",
                "message": llm_summary,
                "quick_actions": [
                    {"id": "open_inbox", "label": "Open Inbox Tab", "action": "switch_to_inbox"},
                    {"id": "sync_mail", "label": "Sync Mail", "action": "sync_emails"},
                ],
            }
        except Exception:
            pass

    # 3. Executive Morning Briefing & Digest
    briefing_keywords = [
        "morning briefing",
        "daily briefing",
        "email briefing",
        "mail briefing",
        "daily digest",
        "brief me",
        "morning digest",
        "executive briefing",
        "inbox briefing",
    ]
    is_briefing_query = any(k in msg_lower for k in briefing_keywords) or (
        ("briefing" in msg_lower or "digest" in msg_lower)
        and any(e in msg_lower for e in ["mail", "email", "inbox", "today"])
    )
    if is_briefing_query:
        try:
            acc = email_get_account()
            unread_res = email_search(category="unread", max_results=6)
            msgs = unread_res.get("messages", [])
            if not msgs:
                all_res = email_search(category="all", max_results=4)
                msgs = all_res.get("messages", [])

            cal_res = calendar_list_events()
            cal_events = cal_res.get("events", [])[:3]

            lines = [
                "### Executive Briefing\n",
                f"Account: `{acc.get('email', 'Sandbox')}` | Pending Communications: {len(msgs)}",
                "",
                "**Actionable Communications:**",
            ]

            if msgs:
                for i, m in enumerate(msgs[:3], 1):
                    sender_clean = m.get("sender", "Unknown").split("<")[0].strip()
                    prio = (m.get("priority") or "normal").upper()
                    clean_body = re.sub(r"\s+", " ", m.get("body", "")).strip()[:110]
                    lines.append(f"{i}. [{prio}] **{m.get('subject', '(No Subject)')}**")
                    lines.append(f"   From: `{sender_clean}`")
                    lines.append(f"   Summary: {clean_body}...")
                lines.append("")
            else:
                lines.append("No pending unread communications in your inbox.\n")

            if cal_events:
                lines.append("**Scheduled Events:**")
                for ev in cal_events:
                    lines.append(
                        f"- **{ev.get('title')}** ({ev.get('start_time')} to {ev.get('end_time')})"
                    )
                lines.append("")

            lines.append(
                "*Open the **Inbox** tab to review messages, generate deep summaries, or reply.*"
            )

            return {
                "success": True,
                "type": "conversation",
                "message": "\n".join(lines),
            }
        except Exception:
            pass

    # 3b. Executive Daily Tasks & Agenda Inspection (Tasks for Today / Today's Schedule)
    is_today_tasks_query = any(
        p in msg_lower
        for p in [
            "tasks for today",
            "task for today",
            "tasks today",
            "task today",
            "today's tasks",
            "todays tasks",
            "today tasks",
            "tasks for tomorrow",
            "tomorrow's tasks",
            "tasks tomorrow",
            "what are the tasks",
            "what are my tasks",
            "what tasks do i have",
            "show tasks",
            "show my tasks",
            "list tasks",
            "list my tasks",
            "check tasks",
            "check my tasks",
            "any tasks",
            "do i have tasks",
            "what do i have today",
            "what do i have scheduled",
            "what is on my schedule",
            "what's on my schedule",
            "whats on my schedule",
            "what is my schedule",
            "what's my schedule",
            "whats my schedule",
            "my schedule today",
            "schedule today",
            "today's schedule",
            "todays schedule",
            "today's agenda",
            "todays agenda",
            "agenda today",
            "agenda for today",
            "what is on my agenda",
            "what's on my agenda",
            "whats on my agenda",
            "what do i have planned",
            "what is planned for today",
            "what's planned today",
            "meetings today",
            "today's meetings",
            "todays meetings",
            "meetings for today",
            "what meetings do i have",
            "show meetings",
            "list meetings",
            "my meetings",
        ]
    ) or (
        any(
            w in msg_lower
            for w in [
                "what are",
                "what is",
                "show",
                "list",
                "check",
                "tell me",
                "any",
                "do i have",
                "what do i have",
            ]
        )
        and any(
            t in msg_lower
            for t in ["task", "tasks", "schedule", "agenda", "meeting", "meetings", "todo", "todos"]
        )
        and any(
            d in msg_lower for d in ["today", "upcoming", "scheduled", "planned", "tomorrow", "day"]
        )
        and not any(
            a in msg_lower for a in ["create", "add", "new", "delete", "remove", "organize", "move"]
        )
    )

    if is_today_tasks_query:
        try:
            import datetime

            is_tomorrow = "tomorrow" in msg_lower
            now = datetime.datetime.now()
            target_dt = (now + datetime.timedelta(days=1)) if is_tomorrow else now
            date_iso = target_dt.strftime("%Y-%m-%d")
            day_label = target_dt.strftime("%A, %B %d, %Y")
            relative_label = "Tomorrow" if is_tomorrow else "Today"

            cal_res = calendar_list_events()
            all_events = cal_res.get("events", [])

            # Filter events for target date
            day_events = [
                ev for ev in all_events if (ev.get("start_time") or "").startswith(date_iso)
            ]
            other_upcoming = [
                ev
                for ev in all_events
                if not (ev.get("start_time") or "").startswith(date_iso)
                and (ev.get("start_time") or "") >= date_iso
            ][:3]

            # Fetch actionable emails
            actionable_emails = []
            try:
                mail_res = email_search(category="all", max_results=6)
                all_msgs = mail_res.get("messages", [])
                actionable_emails = [
                    m
                    for m in all_msgs
                    if (m.get("priority") or "normal").lower() in ("urgent", "security", "high")
                    or not m.get("is_read")
                ][:3]
            except Exception:
                pass

            lines = [
                f"### Agenda & Tasks for {relative_label} ({day_label})\n",
            ]

            lines.append(f"**Scheduled Calendar Events & Meetings ({len(day_events)}):**")
            if day_events:
                for i, ev in enumerate(day_events, 1):
                    raw_s = ev.get("start_time", "")
                    raw_e = ev.get("end_time", "")
                    s_fmt = raw_s.split("T")[-1][:5] if "T" in raw_s else raw_s
                    e_fmt = raw_e.split("T")[-1][:5] if "T" in raw_e else raw_e
                    span = f"{s_fmt} - {e_fmt}" if s_fmt and e_fmt else "All Day"
                    lines.append(f"{i}. [{span}] **{ev.get('title')}** (Confirmed)")
                    if ev.get("description"):
                        lines.append(f"   Notes: {ev.get('description')}")
            else:
                lines.append(f"No calendar events scheduled for {relative_label.lower()}.")
                if other_upcoming:
                    lines.append("\n**Upcoming Later This Week:**")
                    for ev in other_upcoming:
                        lines.append(f"- **{ev.get('title')}** ({ev.get('start_time')})")

            lines.append("")
            lines.append(f"**Action Items from Communications ({len(actionable_emails)}):**")
            if actionable_emails:
                for i, m in enumerate(actionable_emails, 1):
                    prio = (m.get("priority") or "normal").upper()
                    sender_clean = m.get("sender", "Unknown").split("<")[0].strip()
                    subj = m.get("subject", "(No Subject)")
                    status_lbl = "Unread" if not m.get("is_read") else "Follow-up required"
                    lines.append(f"{i}. [{prio}] **{subj}** - From `{sender_clean}` ({status_lbl})")
            else:
                lines.append(
                    "All inbox communications are reviewed. No urgent action items pending."
                )

            lines.append("")
            lines.append(
                "*All agenda and task data is processed locally with 100% offline privacy.*"
            )

            return {
                "success": True,
                "type": "conversation",
                "message": "\n".join(lines),
                "quick_actions": [
                    {
                        "id": "open_calendar",
                        "label": "Open Multi-Calendar",
                        "action": "switch_to_calendar",
                    },
                    {"id": "open_inbox", "label": "Review Inbox", "action": "switch_to_inbox"},
                    {
                        "id": "add_event",
                        "label": "Schedule New Event",
                        "prompt": "Schedule meeting today at 4:00 PM",
                    },
                ],
            }
        except Exception:
            pass

    # 4. Email & Inbox Status Inspection (Single-row list + quick action buttons)
    compound_action_words = [
        "schedule",
        "shedule",
        "calendar",
        "meeting",
        "todo",
        "to-do",
        "reminder",
        "draft",
        "compose",
        "send email",
        "send mail",
        "create event",
        "book meeting",
        "delete email",
        "delete mail",
    ]
    is_action_flow = any(w in msg_lower for w in compound_action_words)

    email_keywords = [
        "mail",
        "mails",
        "email",
        "emails",
        "inbox",
        "unread message",
        "unread",
        "read mail",
        "read mails",
        "read email",
        "read emails",
    ]
    if any(k in msg_lower for k in email_keywords) and not is_action_flow:
        try:
            acc = email_get_account()
            is_unread_query = "unread" in msg_lower
            is_urgent_query = any(
                w in msg_lower
                for w in ["urgent", "high priority", "critical", "important", "alert"]
            )

            # 1. Sender extraction (e.g. "from chatgpt", "form chatgpt", "by google", "sender alex")
            sender_match = re.search(r"\b(?:from|form|sender|by)\s+([a-zA-Z0-9_\-\.]+)", msg_lower)
            extracted_sender = sender_match.group(1).strip() if sender_match else ""
            if not extracted_sender:
                for cand in [
                    "chatgpt",
                    "google",
                    "marcus",
                    "alex",
                    "github",
                    "slack",
                    "apple",
                    "microsoft",
                ]:
                    if re.search(rf"\b{cand}\b", msg_lower):
                        extracted_sender = cand
                        break

            # 2. Subject / topic extraction (e.g. "about SLA", "regarding security")
            query_match = re.search(
                r"\b(?:about|regarding|topic|keyword|subject)\s+([a-zA-Z0-9_\-\.\s]+)", msg_lower
            )
            extracted_query = query_match.group(1).strip() if query_match else ""

            category = "unread" if (is_unread_query and not is_urgent_query) else "all"
            search_res = email_search(
                query=extracted_query, sender=extracted_sender, category=category, max_results=20
            )
            all_msgs = search_res.get("messages", [])

            # Secondary in-memory sender guard
            if extracted_sender:
                all_msgs = [
                    m
                    for m in all_msgs
                    if extracted_sender.lower() in (m.get("sender") or "").lower()
                ]

            unread_cnt = sum(1 for m in all_msgs if not m.get("is_read"))

            def _clean_body_text(txt: str) -> str:
                if not txt:
                    return ""
                # Strip HTML comments like <!--[if !mso]>...<![endif]-->
                cleaned = re.sub(r"<!--[\s\S]*?-->", " ", txt)
                # Strip HTML tags
                cleaned = re.sub(r"<[^>]+>", " ", cleaned)
                # Strip emojis
                emoji_re = (
                    r"[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|"
                    r"[\u2b50-\u2b55]|[\ufe0f]|[\u200d]"
                )
                cleaned = re.sub(emoji_re, "", cleaned)
                return re.sub(r"\s+", " ", cleaned).strip()

            if extracted_sender:
                title_sender = extracted_sender.capitalize()
                if all_msgs:
                    msgs_to_show = all_msgs
                    filter_desc = (
                        f"Sender matching `{extracted_sender}` "
                        f"({len(all_msgs)} matching message{'s' if len(all_msgs) != 1 else ''})"
                    )
                    msg_header = (
                        f"**Email Inbox: Messages from {title_sender}**\n\n"
                        f"- **Account**: `{acc.get('email', 'Sandbox')}`\n"
                        f"- **Filter**: {filter_desc}"
                    )
                else:
                    msgs_to_show = []
                    msg_header = (
                        f"**No Emails Found from {title_sender}**\n\n"
                        f"- **Account**: `{acc.get('email', 'Sandbox')}`\n"
                        f"- **Search Filter**: Sender matching `{extracted_sender}`\n\n"
                        f"No messages from this sender were found in your recent inbox."
                    )
            elif is_urgent_query:
                urgent_msgs = [
                    m
                    for m in all_msgs
                    if (m.get("priority") or "normal").lower() in ("urgent", "high", "security")
                    or any(
                        w in m.get("subject", "").lower()
                        for w in ["urgent", "security", "alert", "critical"]
                    )
                ]
                if urgent_msgs:
                    msgs_to_show = urgent_msgs
                    msg_header = (
                        f"**Urgent Communications** ({len(urgent_msgs)} urgent messages found)"
                    )
                else:
                    msgs_to_show = all_msgs[:8]
                    msg_header = (
                        f"**No Urgent Emails Found**\n\n"
                        f"All {len(all_msgs)} current messages in your inbox are marked "
                        "**NORMAL** priority. There are no critical alerts pending.\n\n"
                        "Recent Communications:"
                    )
            elif is_unread_query:
                msgs_to_show = [m for m in all_msgs if not m.get("is_read")] or all_msgs[:8]
                msg_header = f"**Unread Messages** ({len(msgs_to_show)} total unread)"
            else:
                msgs_to_show = all_msgs[:12]
                conn_mode = (
                    "IMAP Connected"
                    if acc.get("account_type") == "imap"
                    else "Offline Sandbox"
                )
                msg_header = (
                    f"**Email Inbox Status**\n\n"
                    f"- **Account**: `{acc.get('email', 'Sandbox')}` ({conn_mode})\n"
                    f"- **Recent Messages**: {len(all_msgs)} total ({unread_cnt} unread)"
                )

            emails_payload = []
            for i, m in enumerate(msgs_to_show, 1):
                clean_body = _clean_body_text(m.get("body", ""))[:140]
                sender_raw = _clean_body_text(m.get("sender", "Unknown"))
                sender_clean = sender_raw.split("<")[0].strip() or sender_raw
                emails_payload.append(
                    {
                        "id": m.get("id", f"msg-{i}"),
                        "index": i,
                        "sender": sender_clean,
                        "sender_email": sender_raw,
                        "subject": _clean_body_text(m.get("subject", "(No Subject)")),
                        "snippet": clean_body,
                        "priority": (m.get("priority") or "normal").lower(),
                        "date": m.get("date", "Today"),
                        "is_read": bool(m.get("is_read", False)),
                    }
                )

            quick_actions = [
                {
                    "id": "summarize_priority",
                    "label": "Summarize All Mails Priority-Wise (1 to N)",
                    "prompt": (
                        "Please summarize all these emails points-wise and priority-wise, "
                        "uniquely numbering each mail from 1 to N."
                    ),
                },
                {
                    "id": "extract_todos",
                    "label": "Extract Action Items & Tasks",
                    "prompt": "Extract all action items, tasks, and deadlines from these emails.",
                },
                {"id": "open_inbox", "label": "Open in Inbox Tab", "action": "switch_to_inbox"},
            ]

            return {
                "success": True,
                "type": "email_list",
                "message": msg_header,
                "emails": emails_payload,
                "quick_actions": quick_actions,
            }
        except Exception:
            pass

    # 4. Calendar & Schedule Operations (Event creation & Inspection)
    is_cal_add = any(
        w in msg_lower
        for w in [
            "add event",
            "create event",
            "new event",
            "schedule event",
            "schedule meeting",
            "book meeting",
            "add meeting",
            "set reminder",
            "add one more event",
            "put an event",
            "schedule a call",
        ]
    ) or (
        any(w in msg_lower for w in ["add", "create", "new", "schedule", "book", "set"])
        and any(c in msg_lower for c in ["event", "meeting", "reminder", "appointment"])
        and any(t in msg_lower for t in ["am", "pm", "at", "on", "tomorrow", "today", "clock", ":"])
    )
    if is_cal_add:
        try:
            from app.tools.calendar_tools import parse_calendar_event_request

            parsed = parse_calendar_event_request(msg)
            res = calendar_create_event(
                title=parsed["title"],
                start_time=parsed["start_time"],
                end_time=parsed["end_time"],
                description=f"Calendar event scheduled via assistant: {msg}",
            )
            if res.get("success"):
                return {
                    "success": True,
                    "type": "conversation",
                    "message": (
                        f"**Calendar Event Scheduled**\n\n"
                        f"- **Title**: {parsed['title']}\n"
                        f"- **Start Time**: `{parsed['start_time']}`\n"
                        f"- **End Time**: `{parsed['end_time']}`\n"
                        f"- **Status**: Scheduled (ID: #{res.get('event_id')})\n\n"
                        "The event has been added to your local calendar. "
                        "You can view all appointments in the **Multi-calendar** tab."
                    ),
                    "quick_actions": [
                        {
                            "id": "show_events",
                            "label": "Show Upcoming Events",
                            "prompt": "Show upcoming calendar events",
                        },
                        {
                            "id": "open_calendar",
                            "label": "Open Multi-Calendar Tab",
                            "action": "switch_to_calendar",
                        },
                    ],
                }
        except Exception:
            pass

    cal_keywords = ["calendar", "meeting", "meetings", "events", "schedule", "agenda"]
    if any(k in msg_lower for k in cal_keywords) and not is_action_flow:
        try:
            cal_res = calendar_list_events()
            events = cal_res.get("events", [])
            if events:
                lines = [f"**Upcoming Calendar Events** ({len(events)} total):\n"]
                for i, ev in enumerate(events[:5], 1):
                    t = ev.get("title")
                    st = ev.get("start_time")
                    et = ev.get("end_time")
                    lines.append(f"{i}. **{t}** - {st} to {et}")
                return {"success": True, "type": "conversation", "message": "\n".join(lines)}
            else:
                return {
                    "success": True,
                    "type": "conversation",
                    "message": (
                        "No upcoming events scheduled on your local calendar. "
                        "You can tell me to schedule one or visit the Multi-calendar tab."
                    ),
                }
        except Exception:
            pass

    # 5. Workspaces & Directory Inspection
    ws_keywords = ["workspace", "workspaces", "registered folder", "sandboxed folder"]
    if any(k in msg_lower for k in ws_keywords) and not any(
        k in msg_lower for k in ["create workspace", "delete workspace"]
    ):
        try:
            ws_list = WorkspaceManager.list_workspaces()
            if ws_list:
                lines = [f"**Authorized Workspaces** ({len(ws_list)} active):\n"]
                for w in ws_list:
                    perms = ", ".join(w.permissions)
                    lines.append(f"- **{w.name}** (`{w.path}`) — Permissions: `[{perms}]`")
                return {"success": True, "type": "conversation", "message": "\n".join(lines)}
            else:
                return {
                    "success": True,
                    "type": "conversation",
                    "message": (
                        "No authorized workspaces are currently registered. Register a directory "
                        "in the **Workspaces** tab to begin automating file actions safely."
                    ),
                }
        except Exception:
            pass

    # 6. Goal Planning & File / Productivity Automation
    planning_keywords = [
        "organize",
        "move",
        "rename",
        "create",
        "make",
        "mkdir",
        "touch",
        "generate",
        "delete",
        "remove",
        "copy",
        "archive",
        "zip",
        "unzip",
        "read",
        "fetch",
        "browse",
        "draft",
        "send",
        "clean",
        "sort",
        "scan",
        "backup",
        "find",
        "search",
        "list",
        "show",
        "locate",
    ]
    is_action = any(k in msg_lower for k in planning_keywords) and not is_today_tasks_query

    if is_action:
        try:
            plan = GoalPlanner.plan_goal(msg)
            task_id = f"task-{int(time.time())}"
            steps_payload = []
            for i, s in enumerate(plan.steps):
                steps_payload.append(
                    {
                        "step_id": f"s{i + 1}",
                        "step_order": s.get("step_order", i + 1),
                        "action": s.get("action"),
                        "arguments": s.get("arguments", {}),
                        "risk": get_action_risk(s.get("action", "")),
                    }
                )
            ACTIVE_PLANS[task_id] = {
                "goal": msg,
                "steps": steps_payload,
                "requires_approval": plan.requires_approval,
            }
            if plan.requires_approval:
                risk_lvl = plan.cumulative_risk.upper()
                msg_text = (
                    f"I have analyzed your goal ('{msg}') and synthesized an execution plan "
                    f"consisting of {len(steps_payload)} step(s).\n\n"
                    f"Safety Policy: Because this workflow includes modifying or external actions "
                    f"(Risk: {risk_lvl}), explicit human approval is required before execution."
                )
            else:
                modifying_verbs = (
                    "move", "rename", "delete", "remove", "copy",
                    "archive", "clean", "organize", "zip", "unzip",
                    "create", "make", "mkdir", "touch", "generate",
                )
                has_modifying_intent = any(v in msg_lower for v in modifying_verbs)
                search_triggers = (
                    "find", "search", "list", "locate", "show",
                    "what is in", "whats in", "view", "display",
                )
                search_targets = (
                    "file", "files", "fils", "fls", "pdf", "pdfs",
                    "doc", "docs", "txt", "folder", "folders",
                    "download", "desktop", "document", "directory",
                    "item", "items",
                )
                is_search_intent = not has_modifying_intent and (
                    (
                        any(w in msg_lower for w in search_triggers)
                        and any(f in msg_lower for f in search_targets)
                    )
                    or any(s.get("action") == "search" for s in plan.steps)
                )
                if is_search_intent:
                    if plan.discovered_files:
                        lines = [
                            f"**Discovered Files ({len(plan.discovered_files)} matching found):**\n"
                        ]
                        max_to_show = 30
                        for idx, f in enumerate(plan.discovered_files[:max_to_show], 1):
                            p_str = f.get("path", "")
                            p_name = Path(p_str).name
                            size_kb = round(f.get("size", 0) / 1024, 1)
                            lines.append(f"{idx}. **{p_name}** ({size_kb} KB) — `{p_str}`")
                        if len(plan.discovered_files) > max_to_show:
                            rem = len(plan.discovered_files) - max_to_show
                            lines.append(f"\n*...and {rem} more files.*")
                        msg_text = "\n".join(lines)
                    else:
                        ws_names = ", ".join(
                            [f"`{w.name}`" for w in WorkspaceManager.list_workspaces()]
                        )
                        # Check if user was asking about a common standard folder
                        standard_folder = None
                        if "download" in msg_lower:
                            standard_folder = "Downloads"
                        elif "desktop" in msg_lower:
                            standard_folder = "Desktop"
                        elif "document" in msg_lower:
                            standard_folder = "Documents"

                        if standard_folder:
                            standard_path = Path.home() / standard_folder
                            if WorkspaceManager.is_all_files_mode() and standard_path.exists():
                                found_items = []
                                try:
                                    for entry in standard_path.iterdir():
                                        if not entry.name.startswith("."):
                                            found_items.append(entry)
                                except Exception:
                                    pass
                                if found_items:
                                    item_cnt = len(found_items)
                                    hdr = (
                                        f"**Files in {standard_folder} "
                                        f"({item_cnt} items found):**\n"
                                    )
                                    lines = [hdr]
                                    for idx, p in enumerate(
                                        sorted(found_items, key=lambda x: x.name)[:30], 1
                                    ):
                                        sz = round(p.stat().st_size / 1024, 1) if p.is_file() else 0
                                        sz_str = f"({sz} KB)" if p.is_file() else "[Folder]"
                                        lines.append(f"{idx}. **{p.name}** {sz_str} — `{p}`")
                                    msg_text = "\n".join(lines)
                                else:
                                    msg_text = (
                                        f"The **{standard_folder}** directory "
                                        f"(`{standard_path}`) is currently empty."
                                    )
                            elif not any(
                                w.name.lower() == standard_folder.lower()
                                for w in WorkspaceManager.list_workspaces()
                            ):
                                msg_text = (
                                    f"The **{standard_folder}** folder (`{standard_path}`) "
                                    "is not yet registered in your authorized workspaces.\n\n"
                                    "Security Policy: The agent is restricted to authorized "
                                    "directories only.\n\n"
                                    "To authorize it, open the **Workspaces** tab and click "
                                    f"the **{standard_folder}** quick preset to grant "
                                    "`READ` permission."
                                )
                            else:
                                msg_text = f"No matching files found in **{standard_folder}**."
                        else:
                            ws_label = ws_names or "None"
                            msg_text = (
                                f"No matching files found across workspaces ({ws_label}).\n\n"
                                "To search a specific folder, mention it by name "
                                "(e.g. 'list files in downloads')."
                            )
                elif (
                    any(s.get("action") == "email_search" for s in plan.steps)
                    and len(plan.steps) == 1
                ):
                    is_urgent = any(
                        w in msg_lower for w in ["urgent", "high", "security", "alert"]
                    )
                    search_res = email_search(category="all", max_results=15)
                    all_m = search_res.get("messages", [])
                    if is_urgent:
                        filtered_m = [
                            m
                            for m in all_m
                            if (m.get("priority") or "normal").lower()
                            in ("urgent", "high", "security")
                            or any(
                                w in m.get("subject", "").lower()
                                for w in ["urgent", "security", "alert"]
                            )
                        ]
                    else:
                        filtered_m = all_m[:8]

                    if filtered_m:
                        lines = [f"**Matching Emails ({len(filtered_m)} found):**\n"]
                        for idx, m in enumerate(filtered_m, 1):
                            prio = (m.get("priority") or "normal").upper()
                            sender = m.get("sender", "Unknown").split("<")[0].strip()
                            subj = m.get("subject", "(No Subject)")
                            lines.append(f"{idx}. [{prio}] **{subj}** — From: `{sender}`")
                        msg_text = "\n".join(lines)
                    else:
                        msg_text = "No matching urgent or high-priority emails found in your inbox."
                else:
                    msg_text = (
                        f"I have analyzed your goal ('{msg}') and synthesized an execution plan "
                        f"consisting of {len(steps_payload)} verified step(s)."
                        if steps_payload
                        else plan.summary
                    )
            return {
                "success": True,
                "type": "plan",
                "task_id": task_id,
                "goal": msg,
                "workspace": plan.target_workspace.name if plan.target_workspace else None,
                "discovered_files_count": len(plan.discovered_files),
                "cumulative_risk": plan.cumulative_risk,
                "requires_approval": plan.requires_approval,
                "summary": plan.summary,
                "steps": steps_payload,
                "message": msg_text,
            }
        except Exception:
            pass

    # 7. Conversational Handling: Smart Offline Assistant & Local LLM
    llm_enabled = getattr(req, "llm_enabled", True)
    try:
        from app.assistant import get_assistant_conversational_response

        assistant_reply = get_assistant_conversational_response(
            msg, getattr(req, "history", None), llm_enabled=llm_enabled
        )
        if assistant_reply:
            return {
                "success": True,
                "type": "conversation",
                "message": assistant_reply,
            }
    except Exception:
        pass

    llm_error_reason = None
    if llm_enabled:
        try:
            from app.llm import get_configured_llm

            llm = get_configured_llm()
            resp = llm.invoke(msg)
            content = str(getattr(resp, "content", resp)).strip()
            if content:
                emoji_re = (
                    r"[\U00010000-\U0010ffff]|[\u2600-\u27bf]|[\u2300-\u23ff]|"
                    r"[\u2b50-\u2b55]|[\ufe0f]|[\u200d]"
                )
                content_clean = re.sub(emoji_re, "", content)
                return {
                    "success": True,
                    "type": "conversation",
                    "message": content_clean,
                }
        except Exception as e:
            llm_error_reason = str(e)

    # If LLM was enabled but was offline or failed:
    if llm_enabled:
        from app.llm import is_ollama_online
        provider = os.getenv("LLM_PROVIDER", "ollama").lower()
        err_msg = llm_error_reason or (
            "Local Ollama is not responding on port 11434."
            if provider == "ollama" and not is_ollama_online()
            else "LLM service is currently unavailable."
        )
        return {
            "success": True,
            "type": "conversation",
            "message": (
                "**LLM is not available.**\n\n"
                f"- Diagnosis: {err_msg}\n\n"
                "**How to enable:**\n"
                "1. **Cloud Fast Inference**: Click the **LLM On/Off** button in the header "
                "and enter your **Groq API Key** (from `console.groq.com`).\n"
                "2. **Local Private Model**: Open a terminal and run `ollama serve`, "
                "then `ollama pull qwen2.5:3b`.\n\n"
                "You can also toggle the LLM switch OFF to run in instant offline rule mode."
            ),
        }

    import datetime

    now_hour = datetime.datetime.now().hour
    if now_hour < 12:
        time_greeting = "Good morning"
    elif now_hour < 17:
        time_greeting = "Good afternoon"
    else:
        time_greeting = "Good evening"

    msg_words = msg.strip().split()
    if len(msg_words) <= 3:
        intro_line = f"{time_greeting}! I am standing by to assist you privately on this computer."
    else:
        intro_line = (
            "I am your local, private executive assistant operating directly on this device."
        )

    bullets = (
        "- **Emails & Communications**: Ask *'Read mails'*, or visit the **Inbox** tab.\n"
        "- **Workspaces & Files**: Ask *'Organize files'* in your registered workspaces.\n"
        "- **Device Storage & Metrics**: Ask *'Show system specs'*.\n"
        "- **Calendar & Agendas**: Ask *'Show upcoming meetings'*, or visit the Calendar tab."
    )
    return {
        "success": True,
        "type": "conversation",
        "message": (
            f"{intro_line}\n\n"
            f"Here is how I can assist you right now:\n"
            f"{bullets}\n\n"
            f"Let me know which task you would like to proceed with."
        ),
    }


@server_app.post("/api/tasks/plan")
def plan_goal(req: GoalPlanRequest) -> Dict[str, Any]:
    """Plan a goal and return synthesized steps with risk classification."""
    try:
        plan = GoalPlanner.plan_goal(req.goal)
        task_id = f"task-{int(time.time())}"
        steps_payload = []
        for i, s in enumerate(plan.steps):
            steps_payload.append(
                {
                    "step_id": f"s{i + 1}",
                    "step_order": s.get("step_order", i + 1),
                    "action": s.get("action"),
                    "arguments": s.get("arguments", {}),
                    "risk": get_action_risk(s.get("action", "")),
                }
            )

        ACTIVE_PLANS[task_id] = {
            "goal": req.goal,
            "steps": steps_payload,
            "requires_approval": plan.requires_approval,
        }

        return {
            "success": True,
            "task_id": task_id,
            "goal": req.goal,
            "workspace": plan.target_workspace.name if plan.target_workspace else None,
            "discovered_files_count": len(plan.discovered_files),
            "cumulative_risk": plan.cumulative_risk,
            "requires_approval": plan.requires_approval,
            "summary": plan.summary,
            "steps": steps_payload,
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


@server_app.post("/api/tasks/execute")
def execute_task_steps(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Execute a task's steps through StepExecutor."""
    task_id = payload.get("task_id")
    steps_data = payload.get("steps") or []
    req_text = payload.get("goal") or "Web UI Execution"

    if not steps_data and task_id and task_id in ACTIVE_PLANS:
        cached = ACTIVE_PLANS[task_id]
        steps_data = cached.get("steps", [])
        req_text = cached.get("goal", req_text)

    task = TaskManager.create_task(req_text, steps_data)

    # Execute
    executed_task = StepExecutor.execute_task(
        task,
        confirm_callback=lambda a, p, d: payload.get("approved", True),
    )

    return {
        "success": executed_task.status in (TaskStatus.COMPLETED, TaskStatus.PARTIAL_FAILURE),
        "task_id": task.task_id,
        "status": executed_task.status.value,
        "steps": [s.to_dict() for s in executed_task.steps],
    }


# -----------------------------------------------------------------------------
# M8 Productivity Tool Endpoints
# -----------------------------------------------------------------------------
@server_app.post("/api/docs/read")
def api_read_doc(req: ReadDocRequest) -> Dict[str, Any]:
    return read_document(req.path, max_chars=req.max_chars)


@server_app.post("/api/docs/summarize")
def api_summarize_doc(req: ReadDocRequest) -> Dict[str, Any]:
    return summarize_document(req.path, max_chars=req.max_chars)


# -----------------------------------------------------------------------------
# Document Intelligence & Secret Redaction — RAG Endpoints
# -----------------------------------------------------------------------------
def _require_rag_config() -> None:
    from app.rag.config import RAGConfig

    cfg = RAGConfig.from_env()
    missing = cfg.missing_embedding() + cfg.missing_vector()
    if missing:
        raise HTTPException(
            status_code=503,
            detail=(
                "RAG is not configured. Missing: "
                + ", ".join(missing)
                + ". Set the values in your .env file and restart."
            ),
        )


@server_app.get("/api/rag/status")
def api_rag_status() -> Dict[str, Any]:
    """Report RAG readiness without exposing any secret values."""
    from app.rag.config import RAGConfig

    cfg = RAGConfig.from_env()
    return {
        "success": True,
        "embeddings_configured": bool(cfg.gemini_api_key),
        "vector_store_configured": bool(cfg.pinecone_api_key),
        "llm_configured": bool(cfg.groq_api_key),
        "embedding_model": cfg.gemini_embedding_model,
        "index_name": cfg.pinecone_index_name,
        "top_k": cfg.top_k,
        "chunk_size": cfg.chunk_size,
        "chunk_overlap": cfg.chunk_overlap,
        "max_file_size_mb": cfg.max_file_size_mb,
    }


@server_app.post("/api/rag/documents")
def api_rag_upload_document(
    chat_id: str = Form(...),
    file: UploadFile = File(...),
) -> Dict[str, Any]:
    """Upload a document into a chat and start background ingestion."""
    _require_rag_config()
    from app.rag import service as rag_service
    from app.rag.processing import start_processing

    data = file.file.read()
    try:
        doc = rag_service.save_upload(chat_id, file.filename or "", data)
    except rag_service.UploadError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Upload failed: {exc}")

    started = start_processing(doc["document_id"])
    return {
        "success": True,
        "document": doc,
        "processing_started": bool(started),
    }


@server_app.get("/api/rag/documents")
def api_rag_list_documents(chat_id: str) -> Dict[str, Any]:
    from app.rag import records as rag_records

    try:
        namespace = rag_records.validate_chat_id(chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"success": True, "documents": rag_records.list_documents(namespace)}


@server_app.get("/api/rag/documents/{document_id}")
def api_rag_get_document(document_id: str, chat_id: str) -> Dict[str, Any]:
    from app.rag import records as rag_records

    try:
        namespace = rag_records.validate_chat_id(chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    doc = rag_records.get_document_for_chat(document_id, namespace)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found for this chat.")
    return {"success": True, "document": doc}


@server_app.delete("/api/rag/documents/{document_id}")
def api_rag_delete_document(document_id: str, chat_id: str) -> Dict[str, Any]:
    from app.rag import records as rag_records
    from app.rag import service as rag_service

    try:
        namespace = rag_records.validate_chat_id(chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    result = rag_service.delete_document(namespace, document_id)
    if not result.get("success"):
        raise HTTPException(status_code=404, detail=result.get("error", "Delete failed."))
    return result


@server_app.post("/api/rag/documents/{document_id}/retry")
def api_rag_retry_document(document_id: str, chat_id: str) -> Dict[str, Any]:
    _require_rag_config()
    from app.rag import records as rag_records
    from app.rag.processing import retry_document

    try:
        namespace = rag_records.validate_chat_id(chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if not rag_records.get_document_for_chat(document_id, namespace):
        raise HTTPException(status_code=404, detail="Document not found for this chat.")
    started = retry_document(document_id)
    return {"success": True, "document_id": document_id, "processing_started": bool(started)}


@server_app.post("/api/rag/documents/{document_id}/analyze")
def api_rag_analyze_document(document_id: str, req: RAGAnalyzeRequest) -> Dict[str, Any]:
    from app.rag import records as rag_records
    from app.rag.pipeline import analyze_document

    try:
        namespace = rag_records.validate_chat_id(req.chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    result = analyze_document(namespace, document_id, question=req.question)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Analysis failed."))
    return result


@server_app.post("/api/rag/documents/{document_id}/redact")
def api_rag_redact_document(document_id: str, req: RAGRedactRequest) -> Dict[str, Any]:
    from app.rag import records as rag_records
    from app.rag import service as rag_service

    try:
        namespace = rag_records.validate_chat_id(req.chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    result = rag_service.redact_document(namespace, document_id)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Redaction failed."))
    return result


@server_app.get("/api/rag/documents/{document_id}/redacted")
def api_rag_download_redacted(document_id: str, chat_id: str) -> Response:
    from app.rag import records as rag_records
    from app.rag import service as rag_service

    try:
        namespace = rag_records.validate_chat_id(chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    path = rag_service.get_redacted_file(namespace, document_id)
    if not path:
        raise HTTPException(
            status_code=404, detail="No redacted output exists. Run redaction first."
        )
    return FileResponse(
        str(path),
        media_type="text/plain",
        filename=f"{document_id}.redacted.txt",
    )


@server_app.post("/api/rag/query")
def api_rag_query(req: RAGQueryRequest) -> Dict[str, Any]:
    """Answer a question grounded in the current chat's documents."""
    _require_rag_config()
    from app.rag import records as rag_records
    from app.rag.pipeline import answer_query

    try:
        namespace = rag_records.validate_chat_id(req.chat_id)
    except rag_records.ChatIdError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    try:
        result = answer_query(
            namespace, req.message, history=req.history, top_k=req.top_k
        )
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"RAG query failed: {exc}")
    return result


@server_app.get("/api/email/inbox")
def api_email_inbox(
    query: str = "", category: str = "all", limit: int = 20, offset: int = 0
) -> Dict[str, Any]:
    return email_search(query=query, category=category, max_results=limit, offset=offset)


@server_app.get("/api/email/read")
def api_email_read(id: str) -> Dict[str, Any]:
    return email_read(id)


@server_app.post("/api/email/summarize")
def api_email_summarize(req: EmailSummarizeRequest) -> Dict[str, Any]:
    return email_summarize(req.message_id)


@server_app.post("/api/email/generate_reply")
def api_email_generate_reply(req: EmailReplyRequest) -> Dict[str, Any]:
    return email_generate_reply(
        message_id=req.message_id,
        tone=req.tone or "professional",
        user_notes=req.user_notes or "",
    )


@server_app.get("/api/email/account")
def api_email_account_get() -> Dict[str, Any]:
    return email_get_account()


@server_app.post("/api/email/account")
def api_email_account_link(req: EmailLinkAccountRequest) -> Dict[str, Any]:
    return email_link_account(
        email_address=req.email,
        account_type=req.account_type or "demo",
        imap_host=req.imap_host or "",
        imap_port=req.imap_port or 993,
        smtp_host=req.smtp_host or "",
        smtp_port=req.smtp_port or 587,
        username=req.username or "",
        password=req.password or "",
    )


def _get_google_redirect_uri(request: Optional[Request] = None) -> str:
    env_uri = os.getenv("GOOGLE_REDIRECT_URI", "").strip()
    if env_uri:
        return env_uri
    if request:
        base = str(request.base_url).rstrip("/")
        return f"{base}/api/auth/google/callback"
    return "http://localhost:8000/api/auth/google/callback"


@server_app.get("/api/auth/google/status")
def api_auth_google_status(request: Request) -> Dict[str, Any]:
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    redirect_uri = _get_google_redirect_uri(request)
    return {
        "configured": bool(client_id and client_secret),
        "client_id": client_id,
        "redirect_uri": redirect_uri,
    }


@server_app.get("/api/auth/google/login")
def api_auth_google_login(request: Request) -> RedirectResponse:
    import urllib.parse
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    redirect_uri = _get_google_redirect_uri(request)

    if not client_id:
        raise HTTPException(
            status_code=400,
            detail="GOOGLE_CLIENT_ID is not configured in .env. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
        )

    # Scopes required for complete Gmail (read, thread context, modify labels, move to trash, compose, send) & Calendar sync
    scopes = [
        "openid",
        "email",
        "profile",
        "https://www.googleapis.com/auth/gmail.modify",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/calendar.events",
    ]

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": " ".join(scopes),
        "access_type": "offline",
        "prompt": "consent",
    }
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(params)
    return RedirectResponse(url=url, status_code=302)


@server_app.get("/api/auth/google/callback")
def api_auth_google_callback(
    code: Optional[str] = None,
    error: Optional[str] = None,
    request: Request = None,  # type: ignore[assignment]
) -> RedirectResponse:
    import json
    import urllib.error
    import urllib.parse
    import urllib.request

    if error:
        return RedirectResponse(url=f"/?google_error={urllib.parse.quote(error)}#email", status_code=302)

    if not code:
        return RedirectResponse(url="/?google_error=missing_code#email", status_code=302)

    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
    redirect_uri = _get_google_redirect_uri(request)

    try:
        token_data = urllib.parse.urlencode({
            "code": code,
            "client_id": client_id,
            "client_secret": client_secret,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://oauth2.googleapis.com/token",
            data=token_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            token_json = json.loads(resp.read().decode("utf-8"))

        access_token = token_json.get("access_token")
        refresh_token = token_json.get("refresh_token", "")
        expires_in = int(token_json.get("expires_in", 3600))

        if not access_token:
            return RedirectResponse(url="/?google_error=token_exchange_failed#email", status_code=302)

        userinfo_req = urllib.request.Request(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )
        with urllib.request.urlopen(userinfo_req, timeout=12) as u_resp:
            userinfo = json.loads(u_resp.read().decode("utf-8"))

        email_address = userinfo.get("email") or "user@gmail.com"

        email_link_google_oauth(
            email_address=email_address,
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=expires_in,
        )

        try:
            email_sync()
        except Exception:
            pass

        cal_params = ""
        try:
            cal_res = calendar_sync_google("primary", access_token=access_token)
            if cal_res.get("success"):
                cal_params = f"&cal_synced=1&cal_count={int(cal_res.get('synced_count', 0))}"
            elif cal_res.get("error"):
                cal_params = f"&cal_warning={urllib.parse.quote(str(cal_res['error']))}"
        except Exception as cal_exc:
            cal_params = f"&cal_warning={urllib.parse.quote(str(cal_exc))}"

        return RedirectResponse(
            url=f"/?google_auth=success&email={urllib.parse.quote(email_address)}{cal_params}#email",
            status_code=302,
        )
    except Exception as exc:
        err_msg = urllib.parse.quote(str(exc))
        return RedirectResponse(url=f"/?google_error={err_msg}#email", status_code=302)


@server_app.post("/api/email/sync")
def api_email_sync(next_page: bool = False) -> Dict[str, Any]:
    return email_sync(next_page=next_page)


@server_app.post("/api/email/sync/all")
def api_email_sync_all() -> Dict[str, Any]:
    """Start fast full-mailbox background sync from Gmail."""
    return email_sync_all_start()


@server_app.get("/api/email/sync/all/status")
def api_email_sync_all_status() -> Dict[str, Any]:
    """Return live progress of full-mailbox Gmail sync."""
    return email_sync_all_status()


@server_app.post("/api/email/sync/range")
def api_email_sync_range(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Fast-fetch any missing emails from Gmail within a specific From/To date range (even 10-15+ years ago)."""
    return email_sync_date_range(
        date_from=str(payload.get("date_from") or ""),
        date_to=str(payload.get("date_to") or ""),
        query=str(payload.get("query") or ""),
    )


@server_app.post("/api/email/mark_all_read")
def api_email_mark_all_read() -> Dict[str, Any]:
    return email_mark_all_read()


@server_app.post("/api/email/draft")
def api_email_draft(req: EmailDraftRequest) -> Dict[str, Any]:
    return email_draft(req.to, req.subject, req.body)


@server_app.post("/api/email/send")
def api_email_send(req: EmailSendRequest) -> Dict[str, Any]:
    return email_send(req.to, req.subject, req.body, req.draft_id)


@server_app.get("/api/email/intelligence/stats")
def api_email_intelligence_stats() -> Dict[str, Any]:
    """Retrieve aggregate counts across all 6 core categories and review_required."""
    return email_get_intelligence_stats()


@server_app.post("/api/email/classify")
def api_email_classify(req: EmailClassifyRequest) -> Dict[str, Any]:
    """Trigger AI classification for a single email or batch-classify the whole inbox."""
    if req.message_id:
        return email_classify_message(message_id=req.message_id, force=req.force)
    return email_classify_all(force=req.force)


@server_app.post("/api/email/category/update")
def api_email_category_update(req: EmailCategoryUpdateRequest) -> Dict[str, Any]:
    """Manually correct or change an email's intelligence category."""
    return email_update_category(message_id=req.message_id, category=req.category)


@server_app.post("/api/email/sender/reputation")
def api_email_sender_reputation(req: EmailSenderReputationRequest) -> Dict[str, Any]:
    """Mark a sender as trusted, blocked, or neutral."""
    return email_update_sender_reputation(
        sender_email=req.sender_email,
        reputation=req.reputation,
        display_name=req.display_name or "",
    )


@server_app.get("/api/email/senders")
def api_email_senders() -> Dict[str, Any]:
    """List senders and their reputation settings."""
    return {"success": True, "senders": email_list_senders()}


@server_app.get("/api/email/cleanup/candidates")
def api_email_cleanup_candidates() -> Dict[str, Any]:
    """List emails eligible for bulk cleanup (unnecessary, promotions)."""
    return email_get_cleanup_candidates()


@server_app.post("/api/email/cleanup/execute")
def api_email_cleanup_execute(req: EmailBulkCleanupRequest) -> Dict[str, Any]:
    """Execute safe bulk cleanup moving selected messages to Trash with audit logging."""
    return email_bulk_cleanup(message_ids=req.message_ids, confirm=req.confirm)


@server_app.get("/api/email/storage/summary")
def api_email_storage_summary(
    sort_by: str = "oldest",
    filter_mode: str = "all",
    min_age_days: int = 0,
    limit: int = 150,
    offset: int = 0,
    query: str = "",
    date_from: str = "",
    date_to: str = "",
) -> Dict[str, Any]:
    """Analyze inbox storage consumption, age distribution, and unused emails."""
    return email_storage_summary(
        sort_by=sort_by,
        filter_mode=filter_mode,
        min_age_days=min_age_days,
        limit=limit,
        offset=offset,
        query=query,
        date_from=date_from,
        date_to=date_to,
    )


@server_app.post("/api/email/storage/delete")
def api_email_storage_delete(req: EmailBulkCleanupRequest) -> Dict[str, Any]:
    """Move selected old/unused emails to Trash and return freed storage."""
    return email_storage_delete(message_ids=req.message_ids, confirm=req.confirm)


@server_app.post("/api/email/storage/delete_filtered")
def api_email_storage_delete_filtered(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Bulk-delete all emails matching the active Storage & Cleanup filter/search."""
    return email_storage_delete_filtered(
        filter_mode=str(payload.get("filter_mode") or "all"),
        min_age_days=int(payload.get("min_age_days") or 0),
        query=str(payload.get("query") or ""),
        confirm=bool(payload.get("confirm", False)),
        date_from=str(payload.get("date_from") or ""),
        date_to=str(payload.get("date_to") or ""),
    )


@server_app.get("/api/email/context")
def api_email_context(id: str) -> Dict[str, Any]:
    """Retrieve complete thread history, sender interaction context, and commitments."""
    return email_retrieve_context(id)


@server_app.post("/api/email/context_reply")
def api_email_context_reply(req: EmailContextReplyRequest) -> Dict[str, Any]:
    """Draft context-aware AI reply across 6 specialized modes without auto-sending."""
    return email_generate_context_aware_reply(
        message_id=req.message_id,
        reply_type=req.reply_type or "professional",
        user_guidance=req.user_guidance or "",
    )


@server_app.get("/api/email/privacy_settings")
def api_email_get_privacy_settings() -> Dict[str, Any]:
    """Retrieve current cloud LLM processing consent and active provider status."""
    return email_get_privacy_settings()


@server_app.post("/api/email/privacy_settings")
def api_email_set_privacy_settings(req: EmailPrivacySettingsRequest) -> Dict[str, Any]:
    """Update cloud LLM processing consent (Groq vs Ollama local)."""
    return email_set_privacy_settings(req.allow_cloud_processing)


@server_app.get("/api/email/memory")
def api_email_get_memory(sender_email: Optional[str] = None, message_id: Optional[str] = None) -> Dict[str, Any]:
    """Retrieve active commitments, deadlines, decisions, and tasks stored in persistent memory."""
    memories = email_get_memories(sender_email=sender_email, message_id=message_id)
    return {"success": True, "memories": memories, "count": len(memories)}


@server_app.post("/api/email/memory/status")
def api_email_update_memory_status(req: EmailMemoryUpdateRequest) -> Dict[str, Any]:
    """Mark an extracted commitment as completed or expired."""
    return email_update_memory_status(
        memory_id=req.memory_id,
        is_completed=req.is_completed,
        is_expired=req.is_expired,
    )


@server_app.post("/api/email/star")
def api_email_star(req: EmailToggleStarRequest) -> Dict[str, Any]:
    """Toggle starred status for an email to protect it from bulk cleanup."""
    return email_toggle_star(message_id=req.message_id, is_starred=req.is_starred)


@server_app.get("/api/calendar/events")
def api_calendar_events() -> Dict[str, Any]:
    return calendar_list_events()


@server_app.post("/api/calendar/create")
def api_calendar_create(req: CalendarEventRequest) -> Dict[str, Any]:
    rule = (req.recurrence or "none").strip().lower()
    if rule not in ("", "none", "once"):
        return calendar_create_recurring_events(
            title=req.title,
            start_time=req.start_time,
            end_time=req.end_time,
            description=req.description,
            recurrence=rule,
            custom_days=req.custom_days,
            sync_to_google=req.sync_to_google,
            calendar_id=req.calendar_id or "primary",
            access_token=req.access_token,
        )
    if req.sync_to_google:
        from app.tools.calendar_tools import calendar_create_google_event
        return calendar_create_google_event(
            req.title,
            req.start_time,
            req.end_time,
            req.description,
            calendar_id=req.calendar_id or "primary",
            access_token=req.access_token,
        )
    return calendar_create_event(
        req.title,
        req.start_time,
        req.end_time,
        req.description,
        frequency=req.frequency,
        weekdays=req.weekdays,
        repeat_until=req.repeat_until,
    )


@server_app.delete("/api/calendar/events/{event_id}")
def api_calendar_delete(event_id: int, delete_series: bool = False) -> Dict[str, Any]:
    return calendar_delete_event(event_id, delete_series=delete_series)


@server_app.delete("/api/calendar/series/{series_id}")
def api_calendar_delete_series(series_id: str) -> Dict[str, Any]:
    return calendar_delete_series(series_id)


@server_app.post("/api/calendar/google/sync")
def api_calendar_google_sync(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Sync events from Google Calendar (REST API or iCal feed)."""
    from app.tools.calendar_tools import calendar_sync_google
    cal_id = payload.get("calendar_id_or_url") or payload.get("calendar_id") or "primary"
    api_key = payload.get("api_key")
    token = payload.get("access_token")
    return calendar_sync_google(cal_id, api_key=api_key, access_token=token)


@server_app.get("/api/github/issues")
def api_github_issues(
    repo: str = "TejasRK007/local-system-cli", state: str = "open"
) -> Dict[str, Any]:
    return github_list_issues(repo, state=state)


# -----------------------------------------------------------------------------
# GitHub OAuth & Repository Management Endpoints (Milestone 9)
# -----------------------------------------------------------------------------
_GITHUB_OAUTH_STATES: set = set()


def _get_github_redirect_uri(request: Optional[Request] = None) -> str:
    env_uri = os.getenv("GITHUB_REDIRECT_URI", "").strip()
    if env_uri:
        return env_uri
    if request:
        base = str(request.base_url).rstrip("/")
        return f"{base}/api/github/auth/callback"
    return "http://localhost:8000/api/github/auth/callback"


@server_app.get("/api/github/auth/status")
def api_github_auth_status() -> Dict[str, Any]:
    """Return GitHub account connection status, stats, and recently accessed repos."""
    return github_connection_status()


@server_app.get("/api/github/auth/login")
def api_github_auth_login(request: Request) -> RedirectResponse:
    """Redirect to GitHub OAuth authorization screen."""
    import urllib.parse
    client_id = os.getenv("GITHUB_CLIENT_ID", "").strip()
    redirect_uri = _get_github_redirect_uri(request)

    if not client_id:
        raise HTTPException(
            status_code=400,
            detail="GITHUB_CLIENT_ID is not configured in .env. Please set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
        )

    state = secrets.token_urlsafe(16)
    _GITHUB_OAUTH_STATES.add(state)

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "read:user,repo",
        "state": state,
    }
    auth_url = "https://github.com/login/oauth/authorize?" + urllib.parse.urlencode(params)
    return RedirectResponse(url=auth_url, status_code=302)


@server_app.get("/api/github/auth/callback")
def api_github_auth_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    error_description: Optional[str] = None,
    request: Request = None,  # type: ignore[assignment]
) -> RedirectResponse:
    """Handle OAuth redirect callback from GitHub."""
    import json
    import urllib.error
    import urllib.parse
    import urllib.request

    if error:
        err_msg = error_description or error
        return RedirectResponse(
            url=f"/?github_error={urllib.parse.quote(err_msg)}#tab-github", status_code=302
        )

    if not code:
        return RedirectResponse(url="/?github_error=missing_code#tab-github", status_code=302)

    if state and state not in _GITHUB_OAUTH_STATES:
        return RedirectResponse(url="/?github_error=invalid_state#tab-github", status_code=302)
    if state in _GITHUB_OAUTH_STATES:
        _GITHUB_OAUTH_STATES.discard(state)

    client_id = os.getenv("GITHUB_CLIENT_ID", "").strip()
    client_secret = os.getenv("GITHUB_CLIENT_SECRET", "").strip()
    redirect_uri = _get_github_redirect_uri(request)

    try:
        token_payload = json.dumps({
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
            "redirect_uri": redirect_uri,
        }).encode("utf-8")

        token_req = urllib.request.Request(
            "https://github.com/login/oauth/access_token",
            data=token_payload,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "LocalAgenticAutomation/1.0",
            },
            method="POST",
        )
        with urllib.request.urlopen(token_req, timeout=15) as resp:
            token_json = json.loads(resp.read().decode("utf-8"))

        access_token = token_json.get("access_token")
        if not access_token:
            err_desc = token_json.get("error_description", token_json.get("error", "token_exchange_failed"))
            return RedirectResponse(
                url=f"/?github_error={urllib.parse.quote(err_desc)}#tab-github", status_code=302
            )

        scope = token_json.get("scope", "")

        user_req = urllib.request.Request(
            "https://api.github.com/user",
            headers={
                "Authorization": f"token {access_token}",
                "Accept": "application/vnd.github.v3+json",
                "User-Agent": "LocalAgenticAutomation/1.0",
            },
        )
        with urllib.request.urlopen(user_req, timeout=15) as u_resp:
            user_data = json.loads(u_resp.read().decode("utf-8"))

        github_store_account(
            login=user_data.get("login", ""),
            name=user_data.get("name") or user_data.get("login", ""),
            email=user_data.get("email") or "",
            avatar_url=user_data.get("avatar_url") or "",
            public_repos=int(user_data.get("public_repos", 0)),
            total_private_repos=int(user_data.get("total_private_repos", 0)),
            access_token=access_token,
            scope=scope,
        )

        return RedirectResponse(
            url=f"/?github_auth=success&login={urllib.parse.quote(user_data.get('login', ''))}#tab-github",
            status_code=302,
        )
    except Exception as exc:
        err_msg = urllib.parse.quote(str(exc))
        return RedirectResponse(url=f"/?github_error={err_msg}#tab-github", status_code=302)


@server_app.post("/api/github/auth/disconnect")
def api_github_auth_disconnect() -> Dict[str, Any]:
    """Disconnect currently authenticated GitHub account."""
    return github_disconnect_account()


@server_app.get("/api/github/repos/user")
def api_github_repos_user(page: int = 1, per_page: int = 30) -> Dict[str, Any]:
    """List authenticated user's remote repositories from GitHub."""
    return github_list_user_repos(page=page, per_page=per_page)


@server_app.get("/api/github/repos/connected")
def api_github_repos_connected(
    search: str = "", filter: str = "all", sort: str = "updated"
) -> Dict[str, Any]:
    """List connected/tracked repositories from local SQLite database."""
    return github_list_connected_repos(search=search, filter_visibility=filter, sort=sort)


@server_app.post("/api/github/repos/add")
def api_github_repos_add(req: GitHubAddRepoRequest) -> Dict[str, Any]:
    """Add and track a repository by URL or owner/repo identifier."""
    return github_add_repository(req.repo)


@server_app.delete("/api/github/repos/{repo_id}")
def api_github_repos_remove(repo_id: int) -> Dict[str, Any]:
    """Remove a repository from the dashboard (does NOT delete from GitHub)."""
    return github_remove_repository(repo_id)


@server_app.get("/api/github/repos/{full_name:path}/metadata")
def api_github_repos_metadata(full_name: str) -> Dict[str, Any]:
    """Fetch live metadata for a repository."""
    return github_get_repo_metadata(full_name)


# -----------------------------------------------------------------------------
# GitHub AI Repository Intelligence Endpoints (Milestone 9 - Prompt 2)
# -----------------------------------------------------------------------------


def _is_cloud_llm_allowed() -> bool:
    """Check user consent for cloud LLM processing."""
    try:
        from app.tools.email_tools import email_get_privacy_settings
        settings = email_get_privacy_settings()
        return bool(settings.get("allow_cloud_processing", False))
    except Exception:
        return False


@server_app.post("/api/github/repos/{repo_id}/analyze")
def api_github_repos_analyze(
    repo_id: int, req: Optional[GitHubAnalyzeRepoRequest] = None
) -> Dict[str, Any]:
    """
    Trigger static evidence-grounded AI analysis of a connected GitHub repository.
    Strictly zero code execution. Respects cloud LLM privacy consent.
    """
    force = req.force_refresh if req else False
    allow_cloud = _is_cloud_llm_allowed()
    return github_analyze_connected_repo(
        repo_id=repo_id, force_refresh=force, allow_cloud=allow_cloud
    )


@server_app.get("/api/github/repos/{repo_id}/analysis")
def api_github_repos_get_analysis(repo_id: int) -> Dict[str, Any]:
    """Get the latest analysis report for a connected repository."""
    analysis = github_get_latest_analysis(repo_id)
    if not analysis:
        return {"success": False, "status": "NO_ANALYSIS", "message": "Repository has not been analyzed yet."}
    return analysis


@server_app.post("/api/github/repos/upload-zip")
async def api_github_repos_upload_zip(
    request: Request, filename: Optional[str] = None
) -> Dict[str, Any]:
    """
    Upload and analyze a repository snapshot ZIP archive.
    Accepts multipart/form-data or application/zip stream.
    Enforces upload limits, traversal guards, symlink checks, and zero code execution.
    """
    content_type = request.headers.get("content-type", "")
    body = await request.body()

    if not body:
        raise HTTPException(status_code=400, detail="Empty upload body.")

    resolved_filename = filename or request.headers.get("x-filename", "")
    contents = body

    if "multipart/form-data" in content_type and "boundary=" in content_type:
        boundary = content_type.split("boundary=")[-1].strip().split(";")[0].strip('"').encode()
        parts = body.split(b"--" + boundary)
        extracted = False
        for part in parts:
            if b'filename="' in part:
                header_end = part.find(b"\r\n\r\n")
                if header_end != -1:
                    header = part[:header_end].decode("utf-8", errors="ignore")
                    m = re.search(r'filename="([^"]+)"', header)
                    if m:
                        resolved_filename = m.group(1)
                    contents = part[header_end + 4:]
                    if contents.endswith(b"\r\n"):
                        contents = contents[:-2]
                    extracted = True
                    break
        if not extracted:
            raise HTTPException(status_code=400, detail="No file entry found in multipart upload.")

    if not resolved_filename:
        resolved_filename = "archive.zip"

    if not resolved_filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a .zip archive.")

    allow_cloud = _is_cloud_llm_allowed()
    result = github_analyze_zip_upload(
        zip_bytes=contents,
        filename=resolved_filename,
        allow_cloud=allow_cloud,
    )
    if not result.get("success"):
        status_code = 400
        if result.get("status") in ("SECURITY_VIOLATION", "SUSPICIOUS_ENTRY"):
            status_code = 403
        elif result.get("status") == "LIMIT_EXCEEDED":
            status_code = 413
        raise HTTPException(status_code=status_code, detail=result.get("error", "ZIP analysis failed."))
    return result


@server_app.get("/api/github/analysis/{analysis_id}")
def api_github_get_analysis_by_id(analysis_id: int) -> Dict[str, Any]:
    """Get a stored repository analysis report by analysis ID."""
    analysis = github_get_analysis_by_id(analysis_id)
    if not analysis:
        raise HTTPException(status_code=404, detail=f"Analysis id={analysis_id} not found.")
    return analysis


# -----------------------------------------------------------------------------
# GitHub AI Repository Chat Endpoints (Milestone 9 - Prompt 3)
# -----------------------------------------------------------------------------


@server_app.get("/api/github/chat/repos")
def api_github_chat_repos() -> Dict[str, Any]:
    """List all analyzed and indexed repositories available for chat."""
    return list_analyzed_repos_for_chat()


@server_app.post("/api/github/chat/query")
def api_github_chat_query(req: GitHubChatQueryRequest) -> Dict[str, Any]:
    """
    Execute a grounded repository code question answering query.
    Retrieves relevant code chunks from SQLite FTS5 index and invokes model.
    """
    msg = req.message.strip()
    if not msg:
        raise HTTPException(status_code=400, detail="Question message cannot be empty.")

    # Determine commit_sha if not provided
    commit_sha = req.commit_sha
    if not commit_sha:
        from app.tools.github_tools import github_get_latest_analysis
        latest = github_get_latest_analysis(req.repo_id) if req.repo_id else None
        if latest:
            commit_sha = latest.get("commit_sha", "snapshot")
        else:
            # Look up from analyses table by repo_name
            conn = db.get_connection()
            try:
                cur = conn.execute(
                    "SELECT commit_sha FROM github_repo_analyses WHERE repo_name = ? ORDER BY id DESC LIMIT 1",
                    (req.repo_name,),
                )
                r = cur.fetchone()
                commit_sha = r["commit_sha"] if r else "snapshot"
            finally:
                conn.close()

    allow_cloud = _is_cloud_llm_allowed()
    return execute_repository_chat(
        repo_name=req.repo_name,
        commit_sha=commit_sha,
        question=msg,
        session_id=req.session_id,
        repo_id=req.repo_id,
        allow_cloud=allow_cloud,
    )


@server_app.get("/api/github/chat/history")
def api_github_chat_history(
    repo_name: str, session_id: Optional[int] = None
) -> Dict[str, Any]:
    """Retrieve chat history messages for a specific repository."""
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name query parameter is required.")
    return get_chat_history(repo_name=repo_name, session_id=session_id)


@server_app.post("/api/github/chat/clear")
def api_github_chat_clear(req: GitHubChatClearRequest) -> Dict[str, Any]:
    """Clear chat history for a specific repository or session."""
    return clear_chat_history(repo_name=req.repo_name, session_id=req.session_id)


@server_app.post("/api/github/chat/new")
def api_github_chat_new_session(req: GitHubChatNewSessionRequest) -> Dict[str, Any]:
    """Start a new scoped chat session for a repository."""
    commit_sha = req.commit_sha or "snapshot"
    return create_chat_session(
        repo_name=req.repo_name,
        commit_sha=commit_sha,
        title=req.title or "New Chat",
        repo_id=req.repo_id,
    )


# -----------------------------------------------------------------------------
# Milestone 9 - Prompt 4: Developer Workbench REST Endpoints
# -----------------------------------------------------------------------------

@server_app.get("/api/github/workbench/overview")
def api_github_workbench_overview(repo_name: str) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_get_repo_overview(repo_name)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except GitHubAuthError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except GitHubNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/issues")
def api_github_workbench_issues(
    repo_name: str,
    state: str = "open",
    labels: Optional[str] = None,
    assignee: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 30,
) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_list_repo_issues(
            repo_name=repo_name,
            state=state,
            labels=labels,
            assignee=assignee,
            search=search,
            page=page,
            per_page=per_page,
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except GitHubAuthError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/issues/{issue_number}")
def api_github_workbench_issue_detail(repo_name: str, issue_number: int) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_get_issue_detail(repo_name, issue_number)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except GitHubNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/issues/{issue_number}/summarize")
def api_github_workbench_issue_summarize(
    issue_number: int, req: GitHubIssueSummarizeRequest
) -> Dict[str, Any]:
    allow_cloud = _is_cloud_llm_allowed()
    try:
        return github_summarize_issue(req.repo_name, issue_number, allow_cloud=allow_cloud)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/issues/create")
def api_github_workbench_issue_create(req: GitHubIssueCreateRequest) -> Dict[str, Any]:
    try:
        return github_create_issue_safe(
            repo_name=req.repo_name,
            title=req.title,
            body=req.body,
            labels=req.labels,
            assignees=req.assignees,
            approved=req.approved,
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/issues/{issue_number}/update")
def api_github_workbench_issue_update(
    issue_number: int, req: GitHubIssueUpdateRequest
) -> Dict[str, Any]:
    try:
        return github_update_issue_safe(
            repo_name=req.repo_name,
            issue_number=issue_number,
            state=req.state,
            title=req.title,
            body=req.body,
            labels=req.labels,
            approved=req.approved,
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/issues/{issue_number}/comment")
def api_github_workbench_issue_comment(
    issue_number: int, req: GitHubIssueCommentRequest
) -> Dict[str, Any]:
    try:
        return github_add_issue_comment_safe(
            repo_name=req.repo_name,
            issue_number=issue_number,
            body=req.body,
            approved=req.approved,
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/prs")
def api_github_workbench_prs(
    repo_name: str, state: str = "open", page: int = 1, per_page: int = 30
) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_list_repo_prs(repo_name=repo_name, state=state, page=page, per_page=per_page)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/prs/{pr_number}")
def api_github_workbench_pr_detail(repo_name: str, pr_number: int) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_get_pr_detail(repo_name, pr_number)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except GitHubNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/prs/{pr_number}/diff")
def api_github_workbench_pr_diff(repo_name: str, pr_number: int) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_get_pr_diff(repo_name, pr_number)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/prs/{pr_number}/review")
def api_github_workbench_pr_review(
    pr_number: int, req: GitHubPRReviewRequest
) -> Dict[str, Any]:
    allow_cloud = _is_cloud_llm_allowed()
    try:
        return github_review_pr(req.repo_name, pr_number, allow_cloud=allow_cloud)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/prs/{pr_number}/comment")
def api_github_workbench_pr_comment(
    pr_number: int, req: GitHubPRCommentRequest
) -> Dict[str, Any]:
    try:
        return github_create_pr_comment_safe(
            repo_name=req.repo_name,
            pr_number=pr_number,
            body=req.body,
            approved=req.approved,
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/commits")
def api_github_workbench_commits(
    repo_name: str, branch: Optional[str] = None, page: int = 1, per_page: int = 30
) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_list_repo_commits(repo_name=repo_name, branch=branch, page=page, per_page=per_page)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/compare")
def api_github_workbench_compare(
    repo_name: str, base: str, head: str
) -> Dict[str, Any]:
    if not repo_name or not base or not head:
        raise HTTPException(status_code=400, detail="repo_name, base, and head are required.")
    try:
        return github_compare_commits(repo_name, base, head)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/branches")
def api_github_workbench_branches(repo_name: str) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_list_repo_branches(repo_name)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/actions/runs")
def api_github_workbench_workflow_runs(
    repo_name: str,
    status: Optional[str] = None,
    branch: Optional[str] = None,
    page: int = 1,
    per_page: int = 20,
) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_list_workflow_runs(
            repo_name=repo_name, status=status, branch=branch, page=page, per_page=per_page
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.get("/api/github/workbench/actions/runs/{run_id}")
def api_github_workbench_workflow_run_details(repo_name: str, run_id: int) -> Dict[str, Any]:
    if not repo_name:
        raise HTTPException(status_code=400, detail="repo_name is required.")
    try:
        return github_get_workflow_run_details(repo_name, run_id)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except GitHubNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/actions/runs/{run_id}/analyze")
def api_github_workbench_workflow_analyze(
    run_id: int, req: GitHubWorkflowAnalyzeRequest
) -> Dict[str, Any]:
    allow_cloud = _is_cloud_llm_allowed()
    try:
        return github_analyze_workflow_failure(req.repo_name, run_id, allow_cloud=allow_cloud)
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/github/workbench/actions/runs/{run_id}/rerun")
def api_github_workbench_workflow_rerun(
    run_id: int, req: GitHubWorkflowRerunRequest
) -> Dict[str, Any]:
    try:
        return github_rerun_workflow_safe(
            repo_name=req.repo_name, run_id=run_id, approved=req.approved
        )
    except GitHubRateLimitError as e:
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@server_app.post("/api/browser/fetch")
def api_browser_fetch(req: BrowserFetchRequest) -> Dict[str, Any]:
    return browser_fetch_page(req.url, max_chars=req.max_chars)


# -----------------------------------------------------------------------------
# Live Class Dynamic Attendance Endpoints
# -----------------------------------------------------------------------------
@server_app.post("/api/attendance/session/start")
def api_attendance_start(req: AttendanceSessionStartRequest, request: Request) -> Dict[str, Any]:
    c_name = req.course_name or req.course or "Live Classroom"
    rot_val = req.rotation_interval_seconds if req.rotation_interval_seconds is not None else (req.rotation_interval if req.rotation_interval is not None else 1)
    rot = max(1, int(rot_val))
    host = req.host_url or _extract_request_host(request)
    use_tun = req.use_tunnel if req.use_tunnel is not None else True
    return attendance_start_session(
        course_name=c_name,
        section=req.section,
        rotation_interval_seconds=rot,
        host_url=host,
        use_tunnel=use_tun,
    )


@server_app.get("/api/attendance/session/active")
def api_attendance_get_active(request: Request) -> Dict[str, Any]:
    host = _extract_request_host(request)
    return attendance_get_active_session(host_url=host)


@server_app.post("/api/attendance/session/rotate")
def api_attendance_rotate(req: AttendanceRotateRequest, request: Request) -> Dict[str, Any]:
    host = req.host_url or _extract_request_host(request)
    return attendance_rotate_token(req.session_id, host_url=host)


@server_app.post("/api/attendance/session/end")
def api_attendance_end(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    sess_id = (payload or {}).get("session_id")
    stop_tun = (payload or {}).get("stop_tunnel", True)
    return attendance_end_session(sess_id, stop_tunnel=stop_tun)


# -----------------------------------------------------------------------------
# Cloudflare Public Tunnel Control Endpoints
# -----------------------------------------------------------------------------
@server_app.get("/api/tunnel/status")
def api_tunnel_status() -> Dict[str, Any]:
    from app.tunnel import get_tunnel_status
    return get_tunnel_status()


@server_app.post("/api/tunnel/start")
def api_tunnel_start(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    from app.tunnel import get_tunnel_status, start_cloudflare_tunnel
    timeout = float((payload or {}).get("timeout", 14.0))
    url = start_cloudflare_tunnel(port=8000, timeout=timeout)
    return {"success": url is not None, "url": url, "status": get_tunnel_status()}


@server_app.post("/api/tunnel/stop")
def api_tunnel_stop() -> Dict[str, Any]:
    from app.tunnel import get_tunnel_status, stop_cloudflare_tunnel
    stopped = stop_cloudflare_tunnel()
    return {"success": True, "stopped": stopped, "status": get_tunnel_status()}


@server_app.post("/api/attendance/checkin")
def api_attendance_checkin(req: AttendanceCheckinRequest, request: Request) -> Dict[str, Any]:
    dev_id = req.device_id or request.headers.get("x-device-id") or request.cookies.get("device_id")
    return attendance_checkin(
        session_id=req.session_id,
        token=req.token,
        student_id=req.student_id,
        student_name=req.student_name,
        device_info=req.device_info or "Mobile Client",
        device_id=dev_id,
    )


@server_app.get("/api/attendance/export")
def api_attendance_export(session_id: str) -> Response:
    csv_data = attendance_export_csv(session_id)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_{session_id}.csv"},
    )


@server_app.post("/api/attendance/student/update-name")
def api_attendance_update_name(req: StudentNameUpdateRequest) -> Dict[str, Any]:
    """Allows lecturer to edit/correct a student's name in master roster and past records."""
    return attendance_update_student_name(
        course_name=req.course_name,
        section=req.section or "Section A",
        student_id=req.student_id,
        new_name=req.new_name,
    )


@server_app.get("/api/attendance/export/matrix")
def api_attendance_export_matrix(course_name: str, section: str = "Section A") -> Response:
    """Exports multi-session attendance matrix for a course/subject as an Excel-compatible CSV."""
    csv_data = attendance_export_matrix_csv(course_name=course_name, section=section)
    clean_course = re.sub(r"[^a-zA-Z0-9_-]", "_", course_name)
    clean_section = re.sub(r"[^a-zA-Z0-9_-]", "_", section)
    filename = f"attendance_matrix_{clean_course}_{clean_section}.csv"
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@server_app.post("/api/attendance/simulate_scan")
def api_attendance_simulate_scan(payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Helper for instructor testing: simulates an instant student scan with the active token."""
    active = attendance_get_active_session()
    if not active.get("active") or not active.get("current_token"):
        raise HTTPException(status_code=400, detail="No active attendance session.")

    sample_names = [
        "Alex Rivera",
        "Priya Sharma",
        "Jordan Lee",
        "Taylor Swift",
        "David Chen",
        "Marcus Vance",
        "Elena Rostova",
        "Liam O'Connor",
    ]
    chosen_name = sample_names[secrets.randbelow(len(sample_names))]
    s_id = f"STU-{secrets.randbelow(8999) + 1000}"

    if payload:
        if payload.get("student_name"):
            chosen_name = payload["student_name"]
        if payload.get("student_id"):
            s_id = payload["student_id"]

    return attendance_checkin(
        session_id=active["session_id"],
        token=active["current_token"],
        student_id=s_id,
        student_name=chosen_name,
        device_info="Classroom Simulator",
    )


@server_app.get("/attendance/checkin", response_class=HTMLResponse)
def serve_student_checkin():
    checkin_file = UI_DIR / "student_checkin.html"
    if checkin_file.exists():
        return FileResponse(str(checkin_file))
    return HTMLResponse("<h3>Student check-in portal under construction.</h3>")


@server_app.get("/attendance/student", response_class=HTMLResponse)
@server_app.get("/attendance/scan", response_class=HTMLResponse)
def serve_student_scanner():
    scanner_file = UI_DIR / "student_scanner.html"
    if scanner_file.exists():
        return FileResponse(str(scanner_file))
    return HTMLResponse("<h3>Student scanner portal under construction.</h3>")


# -----------------------------------------------------------------------------
# Static UI Serving
# -----------------------------------------------------------------------------
if UI_DIR.exists():
    server_app.mount("/static", StaticFiles(directory=str(UI_DIR)), name="static")
    # Serve ui/assets (PWA icons, etc.) at /ui/assets/
    assets_dir = UI_DIR / "assets"
    if assets_dir.exists():
        server_app.mount("/ui/assets", StaticFiles(directory=str(assets_dir)), name="ui-assets")


# -----------------------------------------------------------------------------
# PWA Manifest and Service Worker
# Must be served from root paths so the Service Worker scope covers /attendance/
# -----------------------------------------------------------------------------

@server_app.get("/manifest.json")
def serve_pwa_manifest(request: Request) -> Response:
    """Serve the PWA web manifest for the attendance check-in app."""
    manifest_file = UI_DIR / "manifest.json"
    if manifest_file.exists():
        return FileResponse(
            str(manifest_file),
            media_type="application/manifest+json",
            headers={"Cache-Control": "public, max-age=86400"},
        )
    return JSONResponse(
        status_code=404,
        content={"detail": "PWA manifest not found."},
    )


@server_app.get("/sw.js")
def serve_service_worker(request: Request) -> Response:
    """
    Serve the PWA Service Worker from the root path.
    Service Workers must be served from the root (or a parent path) of the pages
    they control. Serving from /ui/sw.js would not grant scope over /attendance/.
    """
    sw_file = UI_DIR / "sw.js"
    if sw_file.exists():
        return FileResponse(
            str(sw_file),
            media_type="application/javascript",
            headers={
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Service-Worker-Allowed": "/attendance/",
            },
        )
    return Response(
        content="// Service worker not found",
        media_type="application/javascript",
        status_code=404,
    )


@server_app.get("/", response_class=HTMLResponse)
def serve_ui():
    index_file = UI_DIR / "index.html"
    if index_file.exists():
        # The shell HTML references versioned assets (e.g. app.js?v=N). Serve it
        # un-cached so browsers always revalidate and pick up new asset versions
        # instead of running a stale cached bundle.
        return FileResponse(
            str(index_file),
            headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
        )
    return HTMLResponse("<h1>UI files under construction. Please check back in a moment.</h1>")
