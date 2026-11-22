-- Cloudflare D1 Attendance Schema

CREATE TABLE IF NOT EXISTS attendance_sessions (
    id TEXT PRIMARY KEY,
    course_name TEXT NOT NULL,
    section TEXT NOT NULL,
    rotation_interval INTEGER NOT NULL DEFAULT 5,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    token TEXT NOT NULL,
    expires_at REAL NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES attendance_sessions(id)
);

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
);

CREATE TABLE IF NOT EXISTS course_students (
    course_name TEXT NOT NULL,
    section TEXT NOT NULL,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(course_name, section, student_id)
);

CREATE TABLE IF NOT EXISTS registered_classes (
    id TEXT PRIMARY KEY,
    course_name TEXT NOT NULL,
    section_name TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(course_name, section_name)
);

CREATE TABLE IF NOT EXISTS lecturer_auth (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lecturer_sessions (
    token TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tokens_session ON attendance_tokens(session_id, token);
CREATE INDEX IF NOT EXISTS idx_records_session ON attendance_records(session_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_records_session_device ON attendance_records(session_id, device_id);
CREATE INDEX IF NOT EXISTS idx_course_students ON course_students(course_name, section, student_id);
CREATE INDEX IF NOT EXISTS idx_registered_classes ON registered_classes(course_name, section_name);

CREATE TABLE IF NOT EXISTS student_credentials (
    student_id TEXT PRIMARY KEY,
    credential_id TEXT NOT NULL,
    public_key TEXT NOT NULL,
    algorithm INTEGER NOT NULL DEFAULT -7,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_student_credentials_cred ON student_credentials(credential_id);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
