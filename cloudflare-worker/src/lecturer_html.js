/**
 * Lecturer Dashboard & Login HTML Template.
 */

export function getLecturerHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lecturer Live Attendance Console</title>

  <link rel="icon" type="image/svg+xml" href="/ui/assets/icon-192.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

  <style>
    :root {
      --bg-page: #f8fafc;
      --card-bg: #ffffff;
      --border-subtle: #e2e8f0;
      --text-main: #0f172a;
      --text-muted: #64748b;
      --brand-blue: #2563eb;
      --brand-hover: #1d4ed8;
      --success-green: #059669;
      --success-bg: #ecfdf5;
      --error-red: #dc2626;
      --error-bg: #fef2f2;
      --font-heading: 'Plus Jakarta Sans', -apple-system, sans-serif;
      --font-body: 'Inter', -apple-system, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: var(--font-body);
      background-color: var(--bg-page);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      -webkit-font-smoothing: antialiased;
    }

    /* Top Navigation Bar */
    .top-nav {
      background: #ffffff;
      border-bottom: 1px solid var(--border-subtle);
      padding: 0 24px;
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 50;
    }

    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-icon {
      width: 36px;
      height: 36px;
      background: #eff6ff;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--brand-blue);
    }

    .brand-title {
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 800;
      color: var(--text-main);
      letter-spacing: -0.2px;
    }

    .brand-sub {
      font-size: 12px;
      color: var(--text-muted);
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    /* Login Screen Container */
    .login-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .login-card {
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 20px;
      padding: 36px 32px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
      text-align: center;
    }

    .login-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #eff6ff;
      color: var(--brand-blue);
      font-size: 12px;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 9999px;
      margin-bottom: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .login-title {
      font-family: var(--font-heading);
      font-size: 23px;
      font-weight: 800;
      color: var(--text-main);
      margin-bottom: 6px;
    }

    .login-desc {
      font-size: 13.5px;
      color: var(--text-muted);
      margin-bottom: 24px;
    }

    /* Form controls */
    .form-group {
      text-align: left;
      margin-bottom: 16px;
    }

    .form-label {
      display: block;
      font-size: 12.5px;
      font-weight: 600;
      color: #334155;
      margin-bottom: 6px;
    }

    .form-input {
      width: 100%;
      height: 44px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background: #f8fafc;
      font-size: 14.5px;
      color: var(--text-main);
      outline: none;
      transition: all 0.2s ease;
    }

    .form-input:focus {
      background: #ffffff;
      border-color: var(--brand-blue);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }

    .btn-submit {
      width: 100%;
      height: 46px;
      background: var(--brand-blue);
      color: #ffffff;
      border: none;
      border-radius: 10px;
      font-family: var(--font-heading);
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background 0.15s ease;
    }

    .btn-submit:hover {
      background: var(--brand-hover);
    }

    .login-hint {
      margin-top: 18px;
      font-size: 12px;
      color: #94a3b8;
    }

    /* Dashboard Layout */
    .dashboard-wrap {
      flex: 1;
      padding: 24px;
      max-width: 1360px;
      width: 100%;
      margin: 0 auto;
    }

    .att-header-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 16px;
      padding: 18px 22px;
      margin-bottom: 24px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.02);
    }

    .att-header-title-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 4px;
    }

    .att-title {
      font-family: var(--font-heading);
      font-size: 20px;
      font-weight: 800;
      color: var(--text-main);
    }

    .att-desc {
      font-size: 13px;
      color: var(--text-muted);
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 700;
    }

    .status-badge.active {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
    }

    .status-badge.inactive {
      background: #f1f5f9;
      color: #64748b;
      border: 1px solid #e2e8f0;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }

    .status-badge.active .status-dot {
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(1.2); }
      100% { opacity: 1; transform: scale(1); }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .pill-btn {
      height: 38px;
      padding: 0 16px;
      border-radius: 9999px;
      font-family: var(--font-heading);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
      text-decoration: none;
    }

    .pill-btn-outline {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #334155;
    }

    .pill-btn-outline:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #94a3b8;
    }

    .pill-btn-outline:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .pill-btn-dark {
      background: #0f172a;
      border: 1px solid #0f172a;
      color: #ffffff;
    }

    .pill-btn-dark:hover {
      background: #1e293b;
    }

    .pill-btn-danger {
      background: #dc2626;
      border: 1px solid #dc2626;
      color: #ffffff;
    }

    .pill-btn-danger:hover {
      background: #b91c1c;
    }

    /* Two-column layout */
    .attendance-layout-grid {
      display: grid;
      grid-template-columns: 460px 1fr;
      gap: 24px;
    }

    @media (max-width: 1024px) {
      .attendance-layout-grid {
        grid-template-columns: 1fr;
      }
    }

    /* Left Card: QR & Controls */
    .att-qr-card {
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.02);
      display: flex;
      flex-direction: column;
    }

    .att-course-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 14px;
    }

    .att-course-name {
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 800;
      color: var(--text-main);
    }

    .att-course-sub {
      font-size: 12.5px;
      color: var(--text-muted);
    }

    .session-config-box {
      background: #f8fafc;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 16px;
    }

    .config-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }

    .att-qr-box {
      background: #f8fafc;
      border: 2px dashed #cbd5e1;
      border-radius: 16px;
      width: 100%;
      aspect-ratio: 1 / 1;
      max-width: 380px;
      margin: 0 auto 16px auto;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 16px;
    }

    .att-qr-box svg {
      width: 100%;
      height: 100%;
      max-width: 320px;
      max-height: 320px;
      border-radius: 8px;
    }

    .att-qr-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      color: #94a3b8;
      font-size: 13.5px;
      text-align: center;
      padding: 20px;
    }

    /* Countdown bar */
    .att-rotation-bar-wrap {
      margin-bottom: 16px;
    }

    .att-rotation-label-row {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      color: var(--text-muted);
      margin-bottom: 6px;
    }

    .att-countdown-num {
      font-weight: 700;
      color: var(--brand-blue);
      font-family: monospace;
    }

    .att-progress-track {
      height: 6px;
      background: #e2e8f0;
      border-radius: 9999px;
      overflow: hidden;
    }

    .att-progress-fill {
      height: 100%;
      background: var(--brand-blue);
      width: 100%;
      transition: width 1s linear;
    }

    .att-security-note {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 12px;
      color: #1e40af;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
    }

    .portal-link-box {
      background: #f8fafc;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      padding: 10px 12px;
      margin-top: 10px;
    }

    .portal-link-header {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      font-weight: 700;
      color: #475569;
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .portal-input-row {
      display: flex;
      gap: 8px;
    }

    /* Right Card: Roster */
    .att-roster-card {
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.02);
      display: flex;
      flex-direction: column;
    }

    .att-roster-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }

    .att-roster-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .roster-title {
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 800;
    }

    .present-counter {
      background: #eff6ff;
      color: var(--brand-blue);
      font-weight: 700;
      font-size: 12px;
      padding: 3px 10px;
      border-radius: 9999px;
    }

    .search-input-wrap {
      position: relative;
      width: 240px;
    }

    .search-input {
      width: 100%;
      height: 36px;
      padding: 0 12px 0 32px;
      border-radius: 8px;
      border: 1px solid var(--border-subtle);
      font-size: 13px;
      outline: none;
    }

    .search-icon {
      position: absolute;
      left: 10px;
      top: 10px;
      color: #94a3b8;
    }

    /* Table styling */
    .table-wrap {
      overflow-x: auto;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 13.5px;
    }

    th {
      background: #f8fafc;
      color: #475569;
      font-weight: 600;
      font-size: 12px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--border-subtle);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    td {
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
      color: var(--text-main);
    }

    tr:last-child td {
      border-bottom: none;
    }

    .usn-cell {
      font-family: monospace;
      font-weight: 700;
      color: #0f172a;
    }

    .name-cell {
      font-weight: 600;
    }

    .btn-edit-sm {
      background: none;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--brand-blue);
      cursor: pointer;
    }

    .btn-edit-sm:hover {
      background: #eff6ff;
      border-color: #93c5fd;
    }

    /* Projector Fullscreen Overlay */
    .projector-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: #0f172a;
      z-index: 1000;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 30px;
      color: #ffffff;
    }

    .projector-close-btn {
      position: absolute;
      top: 24px;
      right: 24px;
      background: rgba(255,255,255,0.15);
      border: none;
      color: #ffffff;
      padding: 8px 16px;
      border-radius: 9999px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .projector-qr-wrap {
      background: #ffffff;
      padding: 24px;
      border-radius: 24px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      margin: 20px 0;
      width: 480px;
      height: 480px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .projector-qr-wrap svg {
      width: 100%;
      height: 100%;
    }

    /* Edit Student Name Modal */
    .modal-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      z-index: 500;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal-box {
      background: #ffffff;
      border-radius: 18px;
      width: 100%;
      max-width: 440px;
      padding: 24px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.15);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .modal-title {
      font-family: var(--font-heading);
      font-size: 17px;
      font-weight: 800;
    }

    .modal-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      margin-top: 20px;
    }
  </style>
</head>
<body>
  <!-- Navigation Header -->
  <nav class="top-nav">
    <div class="brand-wrap">
      <div class="brand-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
          <path d="M2 17l10 5 10-5"></path>
          <path d="M2 12l10 5 10-5"></path>
        </svg>
      </div>
      <div>
        <h1 class="brand-title">Classroom Live Attendance</h1>
        <p class="brand-sub">Cloudflare D1 Persistent Edge Edition</p>
      </div>
    </div>
    <div class="nav-actions" id="top-nav-actions" style="display: none;">
      <a href="/student" target="_blank" class="pill-btn pill-btn-outline" title="Open student scanner page">
        <span>Student Portal &rarr;</span>
      </a>
      <button class="pill-btn pill-btn-outline" id="btn-logout" title="Sign out of lecturer console">Sign Out</button>
    </div>
  </nav>

  <!-- Login Section (shown when unauthenticated) -->
  <div class="login-container" id="login-container">
    <div class="login-card">
      <div class="login-badge">Faculty Access</div>
      <h2 class="login-title">Lecturer Sign-In</h2>
      <p class="login-desc">Enter your lecturer PIN to manage class attendance sessions and export reports.</p>

      <form id="form-login">
        <div class="form-group">
          <label class="form-label" for="input-pin">Lecturer Security PIN</label>
          <input type="password" class="form-input" id="input-pin" placeholder="Enter PIN (Default: 123456)" required autocomplete="current-password">
        </div>

        <button type="submit" class="btn-submit" id="btn-submit-login">
          <span>Unlock Attendance Dashboard</span>
        </button>
      </form>

      <div class="login-hint" id="login-hint">
        Default Lecturer PIN: <strong>123456</strong>
      </div>
      <div id="login-error" style="display: none; color: #dc2626; font-size: 13px; font-weight: 600; margin-top: 12px;"></div>
    </div>
  </div>

  <!-- Dashboard Section (shown when authenticated) -->
  <div class="dashboard-wrap" id="dashboard-container" style="display: none;">
    <!-- Header Control Bar -->
    <div class="att-header-bar">
      <div>
        <div class="att-header-title-row">
          <h2 class="att-title">Live Class Attendance</h2>
          <span class="status-badge inactive" id="att-status-badge">
            <span class="status-dot"></span>
            <span id="att-status-text">No Active Session</span>
          </span>
        </div>
        <p class="att-desc">Dynamic rotating QR code prevents proxy attendance and invalidates forwarded screenshots</p>
      </div>

      <div class="header-actions">
        <button class="pill-btn pill-btn-outline" id="btn-export-matrix" title="Export cumulative semester matrix (Students vs Dates) as CSV">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="9" x2="21" y2="9"></line>
            <line x1="3" y1="15" x2="21" y2="15"></line>
            <line x1="9" y1="3" x2="9" y2="21"></line>
            <line x1="15" y1="3" x2="15" y2="21"></line>
          </svg>
          <span>Subject Matrix (Excel)</span>
        </button>

        <button class="pill-btn pill-btn-outline" id="btn-export-session" disabled title="Export current session attendance as CSV">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span>Export Session CSV</span>
        </button>

        <button class="pill-btn pill-btn-outline" id="btn-projector-toggle" disabled title="Open classroom projector view">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
          </svg>
          <span>Projector Mode</span>
        </button>

        <button class="pill-btn pill-btn-dark" id="btn-session-toggle">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="10 8 16 12 10 16 10 8"></polygon>
          </svg>
          <span id="btn-session-label">Start Session</span>
        </button>
      </div>
    </div>

    <!-- Main Grid -->
    <div class="attendance-layout-grid">
      <!-- Left Card: Dynamic Rotating QR Code -->
      <div class="att-qr-card">
        <div class="att-course-info">
          <span class="att-course-name" id="display-course-name">Course Name</span>
          <span class="att-course-sub" id="display-section-name">Section &bull; Rotating OTP Security</span>
        </div>

        <!-- Session Config Inputs (shown when idle) -->
        <div class="session-config-box" id="session-config-box">
          <div class="config-row">
            <div>
              <label class="form-label" for="select-course">Course / Subject</label>
              <input type="text" class="form-input" id="input-course" value="CS401: Distributed Systems" placeholder="e.g. CS401: Distributed Systems">
            </div>
            <div>
              <label class="form-label" for="select-section">Section</label>
              <input type="text" class="form-input" id="input-section" value="Section A" placeholder="e.g. Section A">
            </div>
          </div>
          <div>
            <label class="form-label" for="select-rotation">Rotation Interval</label>
            <select class="form-input" id="select-rotation">
              <option value="15" selected>15 seconds (Recommended Anti-Proxy)</option>
              <option value="20">20 seconds</option>
              <option value="30">30 seconds</option>
            </select>
          </div>
        </div>

        <!-- Main QR Display -->
        <div class="att-qr-box" id="att-qr-container">
          <div class="att-qr-placeholder" id="att-placeholder">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            <span>Click "Start Session" to project the live rotating QR code</span>
          </div>
        </div>

        <!-- Rotation Countdown -->
        <div class="att-rotation-bar-wrap">
          <div class="att-rotation-label-row">
            <span>Code rotates automatically in:</span>
            <span class="att-countdown-num" id="countdown-display">--s</span>
          </div>
          <div class="att-progress-track">
            <div class="att-progress-fill" id="countdown-progress"></div>
          </div>
        </div>

        <div class="att-security-note">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span>Anti-Proxy Security: Token rotates every 15s. Forwarded photos or screenshots will fail.</span>
        </div>

        <!-- Student Portal Link Box -->
        <div class="portal-link-box">
          <div class="portal-link-header">
            <span>Student Portal URL</span>
            <a href="/student" target="_blank" style="color: var(--brand-blue); text-decoration: none;">Open Tab &rarr;</a>
          </div>
          <div class="portal-input-row">
            <input type="text" class="form-input" id="input-student-url" readonly value="" style="font-size: 13px;">
            <button class="pill-btn pill-btn-outline" id="btn-copy-student-url">Copy</button>
          </div>
        </div>
      </div>

      <!-- Right Card: Real-time Roster -->
      <div class="att-roster-card">
        <div class="att-roster-header">
          <div class="att-roster-title-row">
            <h3 class="roster-title">Live Verified Attendance</h3>
            <span class="present-counter" id="roster-counter">0 Present</span>
          </div>
          <div class="search-input-wrap">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" class="search-input" id="input-search-roster" placeholder="Filter USN or Name...">
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width: 40px;">#</th>
                <th>Student ID (USN)</th>
                <th>Student Name</th>
                <th>Time (IST)</th>
                <th>Status</th>
                <th style="width: 70px;">Action</th>
              </tr>
            </thead>
            <tbody id="roster-tbody">
              <tr>
                <td colspan="6" style="text-align: center; color: #94a3b8; padding: 30px;">
                  No students checked in yet. Start a session and display the QR code.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <!-- Fullscreen Projector Modal -->
  <div class="projector-modal" id="projector-modal">
    <button class="projector-close-btn" id="btn-close-projector">Close Projector &times;</button>
    <div style="text-align: center;">
      <h2 style="font-size: 28px; font-weight: 800;" id="proj-course">Course Name</h2>
      <p style="font-size: 16px; color: #94a3b8; margin-top: 4px;" id="proj-section">Section A &bull; Scan using Student Portal</p>
    </div>
    <div class="projector-qr-wrap" id="projector-qr-box">
      <!-- SVG inserted here -->
    </div>
    <div style="font-size: 20px; font-weight: 700; color: #60a5fa; font-family: monospace;" id="proj-countdown">
      Rotating in 15s...
    </div>
  </div>

  <!-- Edit Student Name Modal -->
  <div class="modal-backdrop" id="modal-edit-name">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Edit Student Name</h3>
        <button id="btn-close-edit-modal" style="background:none;border:none;font-size:18px;cursor:pointer;">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 14px;">
        Correct typos made on Day 1 registration. This updates both master roster and past attendance records.
      </p>
      <div class="form-group">
        <label class="form-label">Student ID (USN)</label>
        <input type="text" class="form-input" id="edit-modal-usn" readonly style="font-family: monospace; font-weight: 700;">
      </div>
      <div class="form-group">
        <label class="form-label">Student Full Name</label>
        <input type="text" class="form-input" id="edit-modal-name">
      </div>
      <div class="modal-actions">
        <button class="pill-btn pill-btn-outline" id="btn-cancel-edit-name">Cancel</button>
        <button class="pill-btn pill-btn-dark" id="btn-save-edit-name">Save Name</button>
      </div>
    </div>
  </div>

  <script>
    // State
    let activeSession = null;
    let rotationTimer = null;
    let currentRoster = [];

    // Elements
    const loginContainer = document.getElementById('login-container');
    const dashboardContainer = document.getElementById('dashboard-container');
    const topNavActions = document.getElementById('top-nav-actions');
    const formLogin = document.getElementById('form-login');
    const inputPin = document.getElementById('input-pin');
    const loginError = document.getElementById('login-error');
    const btnLogout = document.getElementById('btn-logout');

    const statusBadge = document.getElementById('att-status-badge');
    const statusText = document.getElementById('att-status-text');
    const btnSessionToggle = document.getElementById('btn-session-toggle');
    const btnSessionLabel = document.getElementById('btn-session-label');
    const btnExportSession = document.getElementById('btn-export-session');
    const btnExportMatrix = document.getElementById('btn-export-matrix');
    const btnProjectorToggle = document.getElementById('btn-projector-toggle');

    const displayCourse = document.getElementById('display-course-name');
    const displaySection = document.getElementById('display-section-name');
    const inputCourse = document.getElementById('input-course');
    const inputSection = document.getElementById('input-section');
    const selectRotation = document.getElementById('select-rotation');
    const sessionConfigBox = document.getElementById('session-config-box');

    const qrContainer = document.getElementById('att-qr-container');
    const countdownDisplay = document.getElementById('countdown-display');
    const countdownProgress = document.getElementById('countdown-progress');
    const rosterCounter = document.getElementById('roster-counter');
    const rosterTbody = document.getElementById('roster-tbody');
    const inputSearchRoster = document.getElementById('input-search-roster');
    const inputStudentUrl = document.getElementById('input-student-url');
    const btnCopyStudentUrl = document.getElementById('btn-copy-student-url');

    const projectorModal = document.getElementById('projector-modal');
    const projectorQrBox = document.getElementById('projector-qr-box');
    const btnCloseProjector = document.getElementById('btn-close-projector');
    const projCourse = document.getElementById('proj-course');
    const projSection = document.getElementById('proj-section');
    const projCountdown = document.getElementById('proj-countdown');

    const modalEditName = document.getElementById('modal-edit-name');
    const editModalUsn = document.getElementById('edit-modal-usn');
    const editModalName = document.getElementById('edit-modal-name');
    const btnCloseEditModal = document.getElementById('btn-close-edit-modal');
    const btnCancelEditName = document.getElementById('btn-cancel-edit-name');
    const btnSaveEditName = document.getElementById('btn-save-edit-name');

    // Populate Student URL
    inputStudentUrl.value = window.location.origin + '/student';

    btnCopyStudentUrl.addEventListener('click', () => {
      navigator.clipboard.writeText(inputStudentUrl.value);
      btnCopyStudentUrl.textContent = 'Copied!';
      setTimeout(() => { btnCopyStudentUrl.textContent = 'Copy'; }, 1800);
    });

    // Authentication
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/check');
        const data = await res.json();
        if (data.authenticated) {
          showDashboard();
          fetchActiveSession();
        } else {
          showLogin();
        }
      } catch (e) {
        showLogin();
      }
    }

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.style.display = 'none';
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: inputPin.value.trim() })
        });
        const data = await res.json();
        if (data.success) {
          showDashboard();
          fetchActiveSession();
        } else {
          loginError.textContent = data.error || 'Incorrect Lecturer PIN.';
          loginError.style.display = 'block';
        }
      } catch (err) {
        loginError.textContent = 'Connection error. Please try again.';
        loginError.style.display = 'block';
      }
    });

    btnLogout.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      showLogin();
    });

    function showLogin() {
      loginContainer.style.display = 'flex';
      dashboardContainer.style.display = 'none';
      topNavActions.style.display = 'none';
      stopTimer();
    }

    function showDashboard() {
      loginContainer.style.display = 'none';
      dashboardContainer.style.display = 'block';
      topNavActions.style.display = 'flex';
    }

    // Session Management
    async function fetchActiveSession() {
      try {
        const res = await fetch('/api/attendance/session/active');
        const data = await res.json();
        if (data.active) {
          activeSession = data;
          renderActiveSession();
        } else {
          activeSession = null;
          renderIdleSession();
        }
      } catch (e) {
        console.error('Error fetching session:', e);
      }
    }

    function renderActiveSession() {
      statusBadge.className = 'status-badge active';
      statusText.textContent = 'Live Session Active';
      btnSessionLabel.textContent = 'End Session';
      btnSessionToggle.className = 'pill-btn pill-btn-danger';
      btnExportSession.disabled = false;
      btnProjectorToggle.disabled = false;
      sessionConfigBox.style.display = 'none';

      displayCourse.textContent = activeSession.course_name;
      displaySection.textContent = \`\${activeSession.section} • Rotating OTP Security\`;

      inputCourse.value = activeSession.course_name;
      inputSection.value = activeSession.section;

      updateQr(activeSession.qr_svg);
      startCountdown(activeSession.expires_at, activeSession.rotation_interval);
      updateRoster(activeSession.roster || []);
    }

    function renderIdleSession() {
      statusBadge.className = 'status-badge inactive';
      statusText.textContent = 'No Active Session';
      btnSessionLabel.textContent = 'Start Session';
      btnSessionToggle.className = 'pill-btn pill-btn-dark';
      btnExportSession.disabled = true;
      btnProjectorToggle.disabled = true;
      sessionConfigBox.style.display = 'block';

      displayCourse.textContent = inputCourse.value.trim() || 'Course Name';
      displaySection.textContent = \`\${inputSection.value.trim() || 'Section A'} • Rotating OTP Security\`;

      qrContainer.innerHTML = \`<div class="att-qr-placeholder">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5">
          <rect x="3" y="3" width="7" height="7"></rect>
          <rect x="14" y="3" width="7" height="7"></rect>
          <rect x="14" y="14" width="7" height="7"></rect>
          <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
        <span>Click "Start Session" to project the live rotating QR code</span>
      </div>\`;

      stopTimer();
      countdownDisplay.textContent = '--s';
      countdownProgress.style.width = '100%';
    }

    btnSessionToggle.addEventListener('click', async () => {
      if (activeSession) {
        // End Session
        if (!confirm('End current attendance session and lock submissions?')) return;
        const res = await fetch('/api/attendance/session/end', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: activeSession.session_id })
        });
        const data = await res.json();
        if (data.export_url) {
          window.location.href = data.export_url;
        }
        activeSession = null;
        renderIdleSession();
      } else {
        // Start Session
        const course = inputCourse.value.trim() || 'CS401: Distributed Systems';
        const section = inputSection.value.trim() || 'Section A';
        const interval = parseInt(selectRotation.value) || 15;

        const res = await fetch('/api/attendance/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ course_name: course, section: section, rotation_interval: interval })
        });
        const data = await res.json();
        if (data.success) {
          activeSession = data;
          renderActiveSession();
        }
      }
    });

    function updateQr(svgString) {
      if (!svgString) return;
      qrContainer.innerHTML = svgString;
      projectorQrBox.innerHTML = svgString;
    }

    function startCountdown(expiresAtEpoch, intervalSec) {
      stopTimer();
      const intervalMs = (intervalSec || 15) * 1000;

      function tick() {
        const nowSec = Date.now() / 1000;
        const remaining = Math.max(0, Math.ceil(expiresAtEpoch - nowSec));
        countdownDisplay.textContent = remaining + 's';
        projCountdown.textContent = \`Rotating in \${remaining}s...\`;

        const pct = Math.min(100, Math.max(0, (remaining / (intervalSec || 15)) * 100));
        countdownProgress.style.width = pct + '%';

        if (remaining <= 0) {
          // Auto-rotate on server
          autoRotate();
        }
      }

      tick();
      rotationTimer = setInterval(tick, 1000);
    }

    function stopTimer() {
      if (rotationTimer) {
        clearInterval(rotationTimer);
        rotationTimer = null;
      }
    }

    async function autoRotate() {
      if (!activeSession) return;
      try {
        const res = await fetch('/api/attendance/session/rotate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: activeSession.session_id })
        });
        const data = await res.json();
        if (data.success) {
          activeSession.expires_at = data.expires_at;
          activeSession.qr_svg = data.qr_svg;
          updateQr(data.qr_svg);
          startCountdown(data.expires_at, activeSession.rotation_interval);
          // Also refresh roster
          fetchActiveSession();
        }
      } catch (e) {
        console.error('Error auto-rotating:', e);
      }
    }

    // Roster Management & Filtering
    function updateRoster(records) {
      currentRoster = records || [];
      rosterCounter.textContent = \`\${currentRoster.length} Present\`;
      renderRosterTable(currentRoster);
    }

    function renderRosterTable(records) {
      const q = inputSearchRoster.value.trim().toLowerCase();
      const filtered = q
        ? records.filter(r => (r.student_id && r.student_id.toLowerCase().includes(q)) || (r.student_name && r.student_name.toLowerCase().includes(q)))
        : records;

      if (filtered.length === 0) {
        rosterTbody.innerHTML = \`<tr>
          <td colspan="6" style="text-align: center; color: #94a3b8; padding: 24px;">
            \${records.length === 0 ? 'No students checked in yet. Display the live QR code.' : 'No students match your search filter.'}
          </td>
        </tr>\`;
        return;
      }

      let html = '';
      filtered.forEach((r, idx) => {
        html += \`<tr>
          <td>\${idx + 1}</td>
          <td class="usn-cell">\${r.student_id}</td>
          <td class="name-cell">\${r.student_name}</td>
          <td style="color: #64748b; font-size: 12.5px;">\${r.checked_in_at || ''}</td>
          <td>
            <span style="background: #ecfdf5; color: #059669; font-weight: 700; font-size: 11px; padding: 2px 8px; border-radius: 9999px;">
              Present
            </span>
          </td>
          <td>
            <button class="btn-edit-sm" onclick="openEditName('\${r.student_id}', '\${encodeURIComponent(r.student_name)}')">
              Edit
            </button>
          </td>
        </tr>\`;
      });
      rosterTbody.innerHTML = html;
    }

    inputSearchRoster.addEventListener('input', () => {
      renderRosterTable(currentRoster);
    });

    // Edit Student Name Modal
    window.openEditName = function(usn, nameEncoded) {
      editModalUsn.value = usn;
      editModalName.value = decodeURIComponent(nameEncoded);
      modalEditName.style.display = 'flex';
      editModalName.focus();
    };

    function closeEditModal() {
      modalEditName.style.display = 'none';
    }

    btnCloseEditModal.addEventListener('click', closeEditModal);
    btnCancelEditName.addEventListener('click', closeEditModal);

    btnSaveEditName.addEventListener('click', async () => {
      const usn = editModalUsn.value.trim();
      const newName = editModalName.value.trim();
      if (!newName) {
        alert('Please enter a valid student name.');
        return;
      }

      const course = activeSession ? activeSession.course_name : inputCourse.value.trim();
      const section = activeSession ? activeSession.section : inputSection.value.trim();

      try {
        const res = await fetch('/api/attendance/student/update-name', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            course_name: course,
            section: section,
            student_id: usn,
            new_name: newName
          })
        });
        const data = await res.json();
        if (data.success) {
          closeEditModal();
          // Update local roster
          currentRoster.forEach(r => {
            if (r.student_id === usn) r.student_name = newName;
          });
          renderRosterTable(currentRoster);
        } else {
          alert(data.error || 'Failed to update student name.');
        }
      } catch (err) {
        alert('Network error while updating name.');
      }
    });

    // Exports
    btnExportSession.addEventListener('click', () => {
      if (!activeSession) return;
      window.location.href = \`/api/attendance/export?session_id=\${activeSession.session_id}\`;
    });

    btnExportMatrix.addEventListener('click', () => {
      const course = activeSession ? activeSession.course_name : inputCourse.value.trim();
      const section = activeSession ? activeSession.section : inputSection.value.trim();
      window.location.href = \`/api/attendance/export/matrix?course_name=\${encodeURIComponent(course)}&section=\${encodeURIComponent(section)}\`;
    });

    // Projector Mode
    btnProjectorToggle.addEventListener('click', () => {
      if (!activeSession) return;
      projCourse.textContent = activeSession.course_name;
      projSection.textContent = \`\${activeSession.section} • Scan using Student Portal\`;
      projectorModal.style.display = 'flex';
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });

    btnCloseProjector.addEventListener('click', () => {
      projectorModal.style.display = 'none';
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    // Periodic roster poll when active
    setInterval(() => {
      if (activeSession) {
        fetchActiveSession();
      }
    }, 5000);

    // Initial check
    checkAuth();
  </script>
</body>
</html>`;
}

