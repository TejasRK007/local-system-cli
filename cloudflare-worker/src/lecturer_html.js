/**
 * Enhanced Lecturer Dashboard & Management Portal HTML Template.
 * Features:
 * - Removed student portal button from lecturer nav bar
 * - Reset User ID & Password / Credentials Modal
 * - Registered Classes Dropdown with Class Registration Modal
 * - Default 5-second dynamic rotation interval, editable down to 2 seconds
 * - Option to edit BOTH Student USN and Student Name
 * - In-Website Interactive Attendance Sheet (Matrix View) with 1-click toggle and sticky columns
 * - Real-time verified roster kept visible for instant cross-checking
 */

export function getLecturerHtml(isAuthenticated = false, sitekey = '0x4AAAAAAGL70rSE2dTFUbdD') {
  if (!isAuthenticated) {
    return getLecturerLoginHtml(sitekey);
  }
  return getLecturerDashboardHtml();
}

function getLecturerLoginHtml(sitekey = '0x4AAAAAAGL70rSE2dTFUbdD') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lecturer Sign-In • Live Classroom Attendance</title>

  <link rel="icon" type="image/svg+xml" href="/ui/assets/icon-192.svg">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/ui/assets/icon-192.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoaded&render=explicit" async defer></script>

  <style>
    :root {
      --bg-page: #f8fafc;
      --card-bg: #ffffff;
      --border-color: #e2e8f0;
      --text-main: #0f172a;
      --text-sub: #64748b;
      --brand-blue: #2563eb;
      --brand-blue-hover: #1d4ed8;
      --font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg-page);
      color: var(--text-main);
      font-family: var(--font-family);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .top-nav {
      background: #ffffff;
      border-bottom: 1px solid var(--border-color);
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
    }
    .brand-wrap { display: flex; align-items: center; gap: 12px; }
    .brand-title { font-size: 16px; font-weight: 800; color: #0f172a; }
    .brand-sub { font-size: 11px; color: var(--text-sub); }

    .login-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .login-card {
      background: #ffffff;
      border: 1px solid var(--border-color);
      border-radius: 16px;
      padding: 36px 32px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.02);
      text-align: center;
    }
    .login-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 9999px;
      background: #eff6ff;
      color: var(--brand-blue);
      font-size: 11.5px;
      font-weight: 700;
      margin-bottom: 12px;
      border: 1px solid #bfdbfe;
    }
    .login-title { font-size: 22px; font-weight: 800; color: #0f172a; margin-bottom: 6px; }
    .login-desc { font-size: 13px; color: var(--text-sub); margin-bottom: 24px; }
    .form-group { text-align: left; margin-bottom: 16px; }
    .form-label { display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 6px; }
    .form-input {
      width: 100%;
      height: 42px;
      padding: 0 14px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      font-size: 14px;
      font-family: inherit;
      color: #0f172a;
      background: #ffffff;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .form-input:focus {
      border-color: var(--brand-blue);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
    }
    .btn-submit {
      width: 100%;
      height: 44px;
      border-radius: 8px;
      background: #0f172a;
      color: #ffffff;
      border: none;
      font-size: 14px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background 0.15s ease;
      margin-top: 8px;
    }
    .btn-submit:hover { background: #1e293b; }
    .btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }
  </style>
</head>
<body>
  <nav class="top-nav">
    <div class="brand-wrap">
      <div class="brand-icon">
        <svg width="36" height="36" viewBox="0 0 100 100">
          <rect width="100" height="100" rx="22" fill="#2563eb" />
          <circle cx="50" cy="50" r="36" fill="#1d4ed8" />
          <path d="M30 52 L43 65 L70 38" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="50" cy="22" r="4" fill="#60a5fa" />
        </svg>
      </div>
      <div>
        <h1 class="brand-title">Classroom Live Attendance</h1>
        <p class="brand-sub">Cloudflare D1 Persistent Edge Edition</p>
      </div>
    </div>
  </nav>

  <div class="login-container">
    <div class="login-card">
      <div class="login-badge">Faculty Access</div>
      <p class="login-desc" style="margin-top: 14px;">Enter your credentials to manage class attendance sessions.</p>

      <form id="form-login">
        <div class="form-group">
          <label class="form-label" for="login-username">User ID</label>
          <input type="text" class="form-input" id="login-username" placeholder="Enter User ID" required autocomplete="username">
        </div>

        <div class="form-group">
          <label class="form-label" for="login-password">Password</label>
          <input type="password" class="form-input" id="login-password" placeholder="Enter Password" required autocomplete="current-password">
        </div>

        <div id="login-turnstile" style="margin-bottom: 14px; min-height: 0px; display: flex; justify-content: center;"></div>

        <button type="submit" class="btn-submit" id="btn-submit-login">
          <span>Sign In to Dashboard</span>
        </button>
      </form>
      <div id="login-error" style="display: none; color: #dc2626; font-size: 13px; font-weight: 600; margin-top: 12px;"></div>
    </div>
  </div>

  <script>
    const formLogin = document.getElementById('form-login');
    const loginError = document.getElementById('login-error');
    const btnSubmitLogin = document.getElementById('btn-submit-login');
    const loginUsername = document.getElementById('login-username');
    const loginPassword = document.getElementById('login-password');

    let turnstileWidgetId = null;
    let turnstileToken = '';

    window.onTurnstileLoaded = function() {
      if (!window.turnstile) return;
      try {
        turnstileWidgetId = window.turnstile.render('#login-turnstile', {
          sitekey: '` + sitekey + `',
          action: 'login',
          theme: 'light',
          callback: function(token) {
            turnstileToken = token;
          },
          'expired-callback': function() {
            turnstileToken = '';
          },
          'error-callback': function() {
            turnstileToken = '';
          }
        });
      } catch (err) {
        console.warn('Turnstile render error:', err);
      }
    };

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginError.style.display = 'none';
      const u = loginUsername.value.trim();
      const p = loginPassword.value.trim();
      if (!u || !p) {
        loginError.textContent = 'Please enter both User ID and Password.';
        loginError.style.display = 'block';
        return;
      }
      btnSubmitLogin.disabled = true;
      btnSubmitLogin.innerHTML = '<span>Verifying & Signing In...</span>';

      let token = turnstileToken || (document.querySelector('[name="cf-turnstile-response"]')?.value || '');
      if (!token && window.turnstile && turnstileWidgetId !== null) {
        try {
          token = await new Promise((resolve) => {
            const timer = setTimeout(() => resolve(''), 3000);
            window.turnstile.execute(turnstileWidgetId, {
              callback: (t) => { clearTimeout(timer); resolve(t); }
            });
          });
        } catch (e) {}
      }

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: u,
            password: p,
            'cf-turnstile-response': token
          })
        });
        const data = await res.json();
        if (data.success) {
          window.location.reload();
        } else {
          loginError.textContent = data.error || 'Incorrect User ID or Password.';
          loginError.style.display = 'block';
          if (window.turnstile && turnstileWidgetId !== null) {
            window.turnstile.reset(turnstileWidgetId);
            turnstileToken = '';
          }
        }
      } catch (err) {
        loginError.textContent = 'Connection error. Please try again.';
        loginError.style.display = 'block';
        if (window.turnstile && turnstileWidgetId !== null) {
          window.turnstile.reset(turnstileWidgetId);
          turnstileToken = '';
        }
      } finally {
        btnSubmitLogin.disabled = false;
        btnSubmitLogin.innerHTML = '<span>Sign In to Dashboard</span>';
      }
    });
  </script>
</body>
</html>`;
}

function getLecturerDashboardHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lecturer Live Attendance Console</title>

  <link rel="icon" type="image/svg+xml" href="/ui/assets/icon-192.svg">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/ui/assets/icon-192.svg">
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
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 10px;
      overflow: hidden;
      flex-shrink: 0;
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
      gap: 10px;
    }

    /* Top Right Profile Avatar & Dropdown Menu */
    .profile-menu-container {
      position: relative;
    }

    .profile-avatar-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #f1f5f9;
      border: 1.5px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #334155;
      cursor: pointer;
      transition: all 0.15s ease;
      outline: none;
    }

    .profile-avatar-btn:hover {
      background: #e2e8f0;
      color: #0f172a;
      border-color: #cbd5e1;
    }

    .profile-dropdown-menu {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 220px;
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1);
      z-index: 2000;
      padding: 6px;
      display: none;
    }

    .profile-dropdown-menu.show {
      display: block;
    }

    .profile-menu-header {
      padding: 8px 12px 6px;
    }

    .profile-menu-user {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--text-main);
    }

    .profile-menu-role {
      font-size: 11px;
      color: var(--text-muted);
    }

    .profile-menu-divider {
      height: 1px;
      background: #f1f5f9;
      margin: 6px 0;
    }

    .profile-menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 9px 12px;
      border: none;
      background: transparent;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      color: #334155;
      cursor: pointer;
      text-align: left;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .profile-menu-item:hover {
      background: #f8fafc;
      color: #0f172a;
    }

    .profile-menu-danger {
      color: var(--error-red);
    }

    .profile-menu-danger:hover {
      background: var(--error-bg);
      color: #b91c1c;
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
      max-width: 1400px;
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

    .pill-btn-primary {
      background: var(--brand-blue);
      border: 1px solid var(--brand-blue);
      color: #ffffff;
    }

    .pill-btn-primary:hover {
      background: var(--brand-hover);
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

    /* Start & Stop Attendance Buttons */
    .btn-session-main {
      width: 100%;
      height: 48px;
      padding: 0 20px;
      background: #0f172a;
      color: #ffffff;
      border: 1px solid #0f172a;
      border-radius: 12px;
      font-family: var(--font-heading);
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      transition: all 0.2s ease;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
      outline: none;
    }

    .btn-session-main:hover {
      background: #1e293b;
      border-color: #1e293b;
      transform: translateY(-1px);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.22);
    }

    .btn-session-main:active {
      transform: translateY(0);
    }

    .btn-session-main.btn-stop-session, .btn-session-main.active {
      background: #dc2626;
      border-color: #dc2626;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(220, 38, 38, 0.25);
    }

    .btn-session-main.btn-stop-session:hover, .btn-session-main.active:hover {
      background: #b91c1c;
      border-color: #b91c1c;
      box-shadow: 0 4px 14px rgba(220, 38, 38, 0.35);
    }

    .btn-session-abort {
      height: 48px;
      padding: 0 16px;
      background: #fef2f2;
      color: #b91c1c;
      border: 1.5px solid #fca5a5;
      border-radius: 12px;
      font-family: var(--font-heading);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      transition: all 0.2s ease;
      white-space: nowrap;
      outline: none;
    }

    .btn-session-abort:hover {
      background: #fee2e2;
      border-color: #f87171;
      color: #991b1b;
      transform: translateY(-1px);
      box-shadow: 0 3px 10px rgba(239, 68, 68, 0.18);
    }

    .btn-session-abort:active {
      transform: translateY(0);
    }

    /* Two-column layout */
    .attendance-layout-grid {
      display: grid;
      grid-template-columns: 460px 1fr;
      gap: 24px;
      align-items: start;
    }

    @media (max-width: 1024px) {
      .attendance-layout-grid {
        grid-template-columns: 1fr;
      }
    }

    /* Left Card: QR & Controls - Sticky & Independent */
    .att-qr-card {
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.02);
      display: flex;
      flex-direction: column;
      position: sticky;
      top: 20px;
      max-height: calc(100vh - 40px);
      overflow-y: auto;
      scrollbar-width: thin;
    }

    @media (max-width: 1024px) {
      .att-qr-card {
        position: static;
        max-height: none;
        overflow-y: visible;
      }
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

    .class-select-row {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }

    .rotation-control-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .rotation-num-input {
      width: 70px;
      height: 38px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--border-subtle);
      font-weight: 700;
      text-align: center;
    }

    .preset-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .preset-pill, .grace-preset-pill {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 11px;
      font-weight: 600;
      color: #475569;
      cursor: pointer;
    }

    .preset-pill.active, .grace-preset-pill.active {
      background: #eff6ff;
      border-color: var(--brand-blue);
      color: var(--brand-blue);
    }

    .att-qr-box {
      background: #ffffff;
      border: 2px solid #e2e8f0;
      border-radius: 16px;
      width: 100%;
      aspect-ratio: 1 / 1;
      max-width: 414px;
      margin: 0 auto 10px auto;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 12px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }

    .att-qr-box:hover {
      transform: scale(1.015);
      border-color: var(--brand-blue);
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.12);
    }

    .att-qr-box > svg {
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      display: block;
      border-radius: 6px;
    }

    .att-qr-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      color: #94a3b8;
      font-size: 13px;
      text-align: center;
      padding: 20px 16px;
      width: 100%;
      height: 100%;
      box-sizing: border-box;
    }

    .att-qr-placeholder svg {
      width: 68px !important;
      height: 68px !important;
      max-width: 68px !important;
      max-height: 68px !important;
      margin: 0 auto 6px auto;
      display: block;
      flex-shrink: 0;
      stroke: #94a3b8;
    }

    /* Small Arrow Back Button (replaces big wide Back to Console buttons) */
    .icon-back-btn {
      width: 36px;
      height: 36px;
      min-width: 36px;
      border-radius: 50%;
      border: 1px solid var(--border-subtle);
      background: #ffffff;
      color: #334155;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      box-shadow: 0 1px 3px rgba(0,0,0,0.04);
      flex-shrink: 0;
      padding: 0;
      outline: none;
    }

    .icon-back-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
      border-color: #cbd5e1;
      transform: translateX(-1px);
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
      transition: width 0.25s linear;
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

    /* Right Card: Real-time Roster */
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

    /* Table styling - Independently Scrollable with Sticky Header */
    .table-wrap {
      overflow-x: auto;
      overflow-y: auto;
      max-height: calc(100vh - 210px);
      min-height: 380px;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      scrollbar-width: thin;
    }

    @media (max-width: 1024px) {
      .table-wrap {
        max-height: 520px;
      }
    }

    .table-wrap::-webkit-scrollbar, .att-qr-card::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .table-wrap::-webkit-scrollbar-track, .att-qr-card::-webkit-scrollbar-track {
      background: #f8fafc;
      border-radius: 4px;
    }
    .table-wrap::-webkit-scrollbar-thumb, .att-qr-card::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }
    .table-wrap::-webkit-scrollbar-thumb:hover, .att-qr-card::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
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
      position: sticky;
      top: 0;
      z-index: 5;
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

    /* Modals & Overlays */
    .modal-backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      z-index: 50000;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal-box {
      background: #ffffff;
      border-radius: 18px;
      width: 100%;
      max-width: 480px;
      padding: 26px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.15);
      position: relative;
    }

    .modal-box.large {
      max-width: 980px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .modal-title {
      font-family: var(--font-heading);
      font-size: 18px;
      font-weight: 800;
    }

    .modal-close-icon {
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      color: #94a3b8;
    }

    .modal-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      margin-top: 20px;
    }

    /* Full Screen Attendance Ledger Page - Optimized for Maximum Screen Usage */
    .top-nav {
      transition: max-height 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                  opacity 0.22s ease,
                  padding 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      overflow: visible !important;
      max-height: 70px;
      position: sticky;
      top: 0;
      z-index: 100;
    }

    body.projector-open .top-nav {
      display: none !important;
    }

    body.ledger-compact-mode .top-nav {
      max-height: 0 !important;
      height: 0 !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      border-bottom: none !important;
      opacity: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    .attendance-records-page {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 10px 16px 14px 16px;
      max-width: 100%;
      width: 100%;
      height: calc(100vh - 64px);
      max-height: calc(100vh - 64px);
      margin: 0;
      box-sizing: border-box;
      overflow: hidden;
      transition: height 0.28s ease, max-height 0.28s ease, padding 0.28s ease;
    }

    body.ledger-compact-mode .attendance-records-page {
      height: 100vh !important;
      max-height: 100vh !important;
      padding: 6px 14px 10px 14px !important;
    }

    .attendance-records-page:fullscreen {
      padding: 10px 16px;
      background: #f8fafc;
      height: 100vh;
      max-height: 100vh;
    }

    /* Collapsible Top Header Section (moves up and hides when user scrolls downwards) */
    .matrix-collapsible-header {
      transition: max-height 0.28s cubic-bezier(0.4, 0, 0.2, 1),
                  opacity 0.2s ease,
                  margin-bottom 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      max-height: 320px;
      opacity: 1;
      overflow: hidden;
      flex-shrink: 0;
    }

    .attendance-records-page.ledger-compact-mode .matrix-collapsible-header {
      max-height: 0 !important;
      opacity: 0 !important;
      margin-bottom: 0 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    .records-header-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
      flex-wrap: wrap;
      gap: 10px;
      flex-shrink: 0;
    }

    .records-toolbar {
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      padding: 8px 14px;
      margin-bottom: 8px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      flex-shrink: 0;
    }

    .stat-pill {
      font-size: 12px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 9999px;
    }

    .stat-pill-blue { background: #eff6ff; color: #1e40af; }
    .stat-pill-green { background: #ecfdf5; color: #065f46; }
    .stat-pill-purple { background: #f5f3ff; color: #6d28d9; }

    /* Sticky Search & Quick Filter Controls */
    .records-controls-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }

    .attendance-records-page.ledger-compact-mode .compact-back-btn {
      display: inline-flex !important;
    }

    .attendance-records-page.ledger-compact-mode #matrix-context-tip {
      display: none !important;
    }

    /* In-Website Matrix Sheet Styling - Expands to 100% of available screen size */
    .matrix-sheet-wrap {
      flex: 1;
      min-height: 0;
      height: 100%;
      max-height: none;
      overflow: auto;
      background: #ffffff;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.03);
      scrollbar-width: thin;
    }

    .matrix-table-wrap {
      min-height: 100%;
    }

    .matrix-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 12.5px;
    }

    .matrix-table th, .matrix-table td {
      padding: 6px 10px;
      border-bottom: 1px solid var(--border-subtle);
      border-right: 1px solid var(--border-subtle);
      white-space: nowrap;
      line-height: 1.35;
    }

    .matrix-table th {
      padding: 8px 10px;
      background: #f8fafc;
      position: sticky;
      top: 0;
      z-index: 10;
      font-size: 12px;
    }

    .sticky-col-0 {
      position: sticky;
      left: 0;
      background: #ffffff;
      z-index: 5;
      min-width: 44px;
      max-width: 44px;
      width: 44px;
      box-sizing: border-box;
      text-align: center;
      color: #64748b;
      font-weight: 600;
      font-size: 11.5px;
    }

    .sticky-col-1 {
      position: sticky;
      left: 44px;
      background: #ffffff;
      z-index: 5;
      min-width: 125px;
      max-width: 125px;
      width: 125px;
      box-sizing: border-box;
    }

    .sticky-col-2 {
      position: sticky;
      left: 169px;
      background: #ffffff;
      z-index: 5;
      min-width: 180px;
      max-width: 200px;
      width: 180px;
      box-sizing: border-box;
      border-right: 2px solid #cbd5e1 !important;
      box-shadow: 4px 0 8px -2px rgba(0, 0, 0, 0.08);
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .matrix-table th.sticky-col-0,
    .matrix-table th.sticky-col-1,
    .matrix-table th.sticky-col-2 {
      background: #f1f5f9;
      position: sticky;
      top: 0;
      z-index: 20;
    }

    .matrix-student-row:hover td.sticky-col-0,
    .matrix-student-row:hover td.sticky-col-1,
    .matrix-student-row:hover td.sticky-col-2 {
      background: #f8fafc;
    }

    .status-badge-view {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 24px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 12px;
      user-select: none;
    }

    .status-badge-view.p-mark {
      background: #ecfdf5;
      color: #059669;
      border: 1px solid #a7f3d0;
    }

    .status-badge-view.a-mark {
      background: #fef2f2;
      color: #dc2626;
      border: 1px solid #fecaca;
    }

    .bulk-tab-btn {
      padding: 10px 18px;
      font-weight: 600;
      font-size: 13.5px;
      border: none;
      background: transparent;
      cursor: pointer;
      color: #64748b;
      border-bottom: 2px solid transparent;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .bulk-tab-btn.active {
      color: #2563eb;
      font-weight: 700;
      border-bottom: 2px solid #2563eb;
    }
    .bulk-preview-cell-input {
      width: 100%;
      border: 1px solid transparent;
      background: transparent;
      padding: 4px 6px;
      font-size: 12.5px;
      border-radius: 4px;
      transition: all 0.15s;
    }
    .bulk-preview-cell-input:focus {
      background: #ffffff;
      border-color: #3b82f6;
      outline: none;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.15);
    }
    .bulk-preview-cell-input.usn-input {
      font-family: monospace;
      font-weight: 700;
      text-transform: uppercase;
    }

    .status-pill-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 24px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
    }

    .status-pill-toggle.p-mark {
      background: #ecfdf5;
      color: #059669;
      border-color: #a7f3d0;
    }

    .status-pill-toggle.a-mark {
      background: #fef2f2;
      color: #dc2626;
      border-color: #fecaca;
    }

    .status-pill-toggle:hover {
      transform: scale(1.1);
    }

    .shortage-badge {
      background: #fffbeb;
      color: #b45309;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 11px;
    }

    /* Floating Context Menu for Matrix Sheet */
    .matrix-context-menu {
      position: fixed;
      z-index: 100000;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.14), 0 8px 10px -6px rgba(0, 0, 0, 0.08);
      min-width: 220px;
      padding: 6px 0;
      font-size: 13px;
      user-select: none;
      animation: ctxFadeIn 0.12s ease-out;
    }
    @keyframes ctxFadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }
    .matrix-menu-header {
      padding: 6px 14px 4px 14px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 260px;
    }
    .matrix-menu-divider {
      height: 1px;
      background: #f1f5f9;
      margin: 4px 0;
    }
    .matrix-menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 14px;
      color: #1e293b;
      cursor: pointer;
      font-weight: 500;
      transition: background 0.1s ease, color 0.1s ease;
    }
    .matrix-menu-item:hover {
      background: #f8fafc;
    }
    .matrix-menu-item.danger {
      color: #dc2626;
    }
    .matrix-menu-item.danger:hover {
      background: #fef2f2;
      color: #b91c1c;
    }
    .matrix-session-th {
      user-select: none;
      transition: background 0.15s ease;
    }
    .matrix-session-th:hover {
      background: #f1f5f9;
    }
    .matrix-student-row {
      transition: background 0.15s ease;
    }
    .matrix-student-row:hover td.matrix-student-cell {
      background: #f8fafc;
    }

    /* Projector Fullscreen Overlay */
    .projector-modal {
      display: none;
      position: fixed;
      inset: 0;
      background: #0f172a;
      z-index: 60000 !important;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 30px;
      color: #ffffff;
      transition: background 0.2s ease;
    }

    .projector-modal.high-contrast {
      background: #000000 !important;
    }

    .projector-modal.high-contrast .projector-qr-wrap {
      background: #ffffff !important;
      box-shadow: 0 0 0 8px #ffffff, 0 15px 40px rgba(255,255,255,0.2) !important;
    }

    .projector-modal.high-contrast #proj-countdown {
      color: #38bdf8 !important;
      font-size: 24px !important;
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
      padding: clamp(16px, 3vmin, 36px);
      border-radius: 28px;
      box-shadow: 0 25px 70px rgba(0,0,0,0.6);
      margin: 18px 0;
      width: min(74vh, 88vw);
      height: min(74vh, 88vw);
      max-width: 820px;
      max-height: 820px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .projector-qr-wrap svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    /* Toast Notification System (replaces native blocking browser alerts) */
    .toast-container {
      position: fixed;
      top: 24px;
      right: 24px;
      z-index: 100000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
      max-width: 420px;
      width: calc(100% - 48px);
    }

    .toast-item {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 13px 18px;
      border-radius: 12px;
      background: #ffffff;
      box-shadow: 0 12px 28px -4px rgba(15, 23, 42, 0.16), 0 6px 12px -3px rgba(15, 23, 42, 0.08);
      border: 1px solid #e2e8f0;
      font-size: 13.5px;
      color: #0f172a;
      font-weight: 500;
      line-height: 1.4;
      transform: translateX(110%);
      opacity: 0;
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
      cursor: pointer;
    }

    .toast-item.show {
      transform: translateX(0);
      opacity: 1;
    }

    .toast-item.hide {
      transform: translateX(110%);
      opacity: 0;
    }

    .toast-icon {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .toast-text {
      flex-grow: 1;
      font-size: 13px;
    }

    .toast-close {
      flex-shrink: 0;
      background: none;
      border: none;
      color: #94a3b8;
      font-size: 18px;
      cursor: pointer;
      padding: 0 4px;
      line-height: 1;
      transition: color 0.15s ease;
    }
    .toast-close:hover {
      color: #334155;
    }

    .toast-success {
      border-left: 4px solid #16a34a;
    }
    .toast-success .toast-icon {
      color: #16a34a;
    }

    .toast-error {
      border-left: 4px solid #dc2626;
    }
    .toast-error .toast-icon {
      color: #dc2626;
    }

    .toast-warning {
      border-left: 4px solid #f59e0b;
    }
    .toast-warning .toast-icon {
      color: #f59e0b;
    }

    .toast-info {
      border-left: 4px solid #2563eb;
    }
    .toast-info .toast-icon {
      color: #2563eb;
    }
  </style>
</head>
<body>
  <!-- Navigation Header (Student Portal link intentionally removed from lecturer bar) -->
  <nav class="top-nav">
    <div class="brand-wrap">
      <div class="brand-icon">
        <svg width="36" height="36" viewBox="0 0 100 100">
          <rect width="100" height="100" rx="22" fill="#2563eb" />
          <circle cx="50" cy="50" r="36" fill="#1d4ed8" />
          <path d="M30 52 L43 65 L70 38" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="50" cy="22" r="4" fill="#60a5fa" />
        </svg>
      </div>
      <div>
        <h1 class="brand-title">Classroom Live Attendance</h1>
        <p class="brand-sub">Cloudflare D1 Persistent Edge Edition</p>
      </div>
    </div>
    <div class="nav-actions" id="top-nav-actions">
      <button class="pill-btn pill-btn-outline" id="btn-top-view-records" title="View stored attendance for all classes">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="3" y1="9" x2="21" y2="9"></line>
          <line x1="3" y1="15" x2="21" y2="15"></line>
          <line x1="9" y1="3" x2="9" y2="21"></line>
          <line x1="15" y1="3" x2="15" y2="21"></line>
        </svg>
        <span>View Attendance</span>
      </button>

      <div class="profile-menu-container" id="profile-menu-container">
        <button class="profile-avatar-btn" id="btn-profile-avatar" title="Account profile and settings" aria-label="Lecturer profile menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </button>
        <div class="profile-dropdown-menu" id="profile-dropdown-menu">
          <div class="profile-menu-header">
            <div class="profile-menu-user" id="profile-username-display">Lecturer</div>
            <div class="profile-menu-role">Faculty Administrator</div>
          </div>
          <div class="profile-menu-divider"></div>
          <button class="profile-menu-item" id="btn-menu-manage-classes">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
            <span>Register & Manage Classes</span>
          </button>
          <button class="profile-menu-item" id="btn-menu-reset-student-device">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
              <line x1="12" y1="18" x2="12.01" y2="18"></line>
              <line x1="2" y1="2" x2="22" y2="22"></line>
            </svg>
            <span>Reset Student Device Binding</span>
          </button>
          <button class="profile-menu-item" id="btn-menu-view-records">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="3" y1="9" x2="21" y2="9"></line>
              <line x1="3" y1="15" x2="21" y2="15"></line>
              <line x1="9" y1="3" x2="9" y2="21"></line>
              <line x1="15" y1="3" x2="15" y2="21"></line>
            </svg>
            <span>View Attendance Records</span>
          </button>
          <button class="profile-menu-item" id="btn-menu-reset-creds">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            <span>Reset ID & Password</span>
          </button>
          <button class="profile-menu-item" id="btn-menu-qr-grace">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>QR Validity Buffer (Grace)</span>
          </button>
          <button class="profile-menu-item profile-menu-danger" id="btn-menu-logout">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  </nav>

  <!-- Dashboard Section (shown when authenticated) -->
  <div class="dashboard-wrap" id="dashboard-container">


    <!-- Main Grid -->
    <div class="attendance-layout-grid">
      <!-- Left Card: Dynamic Rotating QR Code -->
      <div class="att-qr-card">
        <div class="att-course-info">
          <span class="att-course-name" id="display-course-name">No Class Selected</span>
          <span class="att-course-sub" id="display-section-name">Select a registered class below &bull; Rotating OTP Security</span>
        </div>

        <!-- Session Config Inputs (shown when idle) -->
        <div class="session-config-box" id="session-config-box">
          <label class="form-label" for="select-class-dropdown">Select Registered Class & Section</label>
          <div class="class-select-row">
            <select class="form-input" id="select-class-dropdown" style="width: 100%;">
              <!-- Populated dynamically from D1 registered_classes -->
            </select>
          </div>

          <div style="margin-top: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <label class="form-label" style="margin-bottom: 0;">Rotation Interval (Seconds)</label>
              <span style="font-size: 11.5px; color: #64748b;">Min: 2s &bull; Default: 5s</span>
            </div>
            <div class="rotation-control-row">
              <input type="number" class="rotation-num-input" id="input-rotation-seconds" min="2" max="120" value="5">
              <div class="preset-pills">
                <button class="preset-pill" data-sec="2">2s (Ultra)</button>
                <button class="preset-pill active" data-sec="5">5s (Default)</button>
                <button class="preset-pill" data-sec="10">10s</button>
                <button class="preset-pill" data-sec="15">15s</button>
              </div>
            </div>
          </div>

          <!-- Start Session Button placed below class & rotation -->
          <div style="margin-top: 16px;">
            <button type="button" class="btn-session-main" id="btn-session-toggle">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <span id="btn-session-label">Start Attendance Session</span>
            </button>
          </div>
        </div>

        <!-- Stop & Abort Session Buttons (shown when active) -->
        <div id="active-session-actions" style="display: none; margin-bottom: 14px;">
          <div style="display: flex; gap: 10px; align-items: stretch;">
            <button type="button" class="btn-session-main btn-stop-session" id="btn-session-end" style="flex: 1;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 6h12v12H6z"/>
              </svg>
              <span>Stop Attendance Session</span>
            </button>
            <button type="button" class="btn-session-abort" id="btn-session-abort" title="Discard accidental session without saving records">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
              <span>Abort Session</span>
            </button>
          </div>
        </div>

        <!-- Main QR Display -->
        <div class="att-qr-box" id="att-qr-container" title="Click QR to enter fullscreen projector view">
          <div class="att-qr-placeholder" id="att-placeholder">
            <svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              <circle cx="6.5" cy="6.5" r="1.5" fill="#94a3b8"></circle>
              <circle cx="17.5" cy="6.5" r="1.5" fill="#94a3b8"></circle>
              <circle cx="6.5" cy="17.5" r="1.5" fill="#94a3b8"></circle>
              <line x1="10" y1="14" x2="10" y2="17"></line>
              <line x1="14" y1="10" x2="17" y2="10"></line>
            </svg>
            <span>Click "Start Attendance Session" to project the live rotating QR code</span>
          </div>
        </div>
        <div class="qr-click-hint" style="font-size: 11.5px; color: #64748b; text-align: center; margin-bottom: 12px; display: flex; align-items: center; justify-content: center; gap: 5px;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>
          </svg>
          <span>Click QR code to enter fullscreen projector view</span>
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



        <!-- Student Portal Link Box (For students to scan or visit) -->
        <div class="portal-link-box">
          <div class="portal-link-header">
            <span>Student Portal Link</span>
            <span style="color: #64748b; font-size: 11px;">Share with students</span>
          </div>
          <div class="portal-input-row">
            <input type="text" class="form-input" id="input-student-url" readonly value="" style="font-size: 13px;">
            <button class="pill-btn pill-btn-outline" id="btn-copy-student-url">Copy Link</button>
          </div>
        </div>
      </div>

      <!-- Right Card: Real-time Roster (Kept visible so lecturer can cross check live and after session) -->
      <div class="att-roster-card">
        <div class="att-roster-header">
          <div class="att-roster-title-row" style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <h3 class="roster-title" style="margin: 0;">Live Attendance</h3>
              <span class="present-counter" id="roster-counter">0 Present</span>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              <button type="button" class="pill-btn pill-btn-outline" id="btn-manual-entry" title="Manually record attendance if student could not scan">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                <span>Manual Entry</span>
              </button>
              <button class="pill-btn pill-btn-outline" id="btn-export-session" disabled title="Export current session attendance as CSV">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <span>Export CSV</span>
              </button>
            </div>
          </div>
          <div class="search-input-wrap" style="margin-top: 10px;">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" class="search-input" id="input-search-roster" placeholder="Cross-check USN or Name...">
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width: 40px;">#</th>
                <th>Student ID (USN)</th>
                <th>Student Name</th>
                <th>Status / Time</th>
                <th style="min-width: 140px;">Action</th>
              </tr>
            </thead>
            <tbody id="roster-tbody">
              <tr>
                <td colspan="5" style="text-align: center; color: #94a3b8; padding: 30px;">
                  No students checked in yet. Start a session to record attendance.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <!-- Register Classes Modal -->
  <div class="modal-backdrop" id="modal-classes">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Register Class & Section</h3>
        <button class="modal-close-icon" id="btn-close-classes-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 14px;">
        Register your courses and define class sections for attendance tracking.
      </p>

      <form id="form-add-class" style="margin-bottom: 20px;">
        <div class="form-group">
          <label class="form-label" for="new-class-name">Course / Subject Name</label>
          <input type="text" class="form-input" id="new-class-name" placeholder="Course or Subject name" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="new-section-name">Section Name</label>
          <input type="text" class="form-input" id="new-section-name" placeholder="Section name" required>
        </div>
        <button type="submit" class="btn-submit" style="height: 40px;">Save & Register Class</button>
      </form>

      <h4 style="font-size: 13px; font-weight: 700; color: #334155; margin-bottom: 8px;">Existing Registered Classes</h4>
      <div id="classes-list-container" style="max-height: 200px; overflow-y: auto; border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px;">
        <!-- Populated via JS -->
      </div>
    </div>
  </div>

  <!-- Reset User ID & Password Modal -->
  <div class="modal-backdrop" id="modal-creds">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Reset User ID & Password</h3>
        <button class="modal-close-icon" id="btn-close-creds-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
        Update your lecturer login credentials. Changes take effect immediately.
      </p>

      <form id="form-reset-creds">
        <div class="form-group">
          <label class="form-label" for="creds-current-pass">Current Password / PIN</label>
          <input type="password" class="form-input" id="creds-current-pass" required placeholder="Enter current password (default: 123456)">
        </div>

        <div class="form-group">
          <label class="form-label" for="creds-new-username">New User ID (Username)</label>
          <input type="text" class="form-input" id="creds-new-username" required placeholder="Enter new User ID">
        </div>

        <div class="form-group">
          <label class="form-label" for="creds-new-pass">New Password / PIN</label>
          <input type="password" class="form-input" id="creds-new-pass" required placeholder="Enter new strong password">
        </div>

        <div class="form-group">
          <label class="form-label" for="creds-confirm-pass">Confirm New Password</label>
          <input type="password" class="form-input" id="creds-confirm-pass" required placeholder="Re-enter new password">
        </div>

        <div id="creds-error" style="display: none; color: #dc2626; font-size: 12.5px; font-weight: 600; margin-bottom: 12px;"></div>

        <div class="modal-actions">
          <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-creds">Cancel</button>
          <button type="submit" class="pill-btn pill-btn-dark">Update Credentials</button>
        </div>
      </form>
    </div>
  </div>

  <!-- QR Grace Period Buffer Modal -->
  <div class="modal-backdrop" id="modal-qr-grace" style="display: none;">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">QR Validity Grace Buffer</h3>
        <button type="button" class="modal-close-icon" id="btn-close-grace-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
        Configure extra server-side seconds accepted after a QR code rotates. Accommodates student camera scan lag and campus Wi-Fi / 4G latency. Set to 0 for strict zero-grace expiry.
      </p>

      <div class="form-group">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <label class="form-label" for="input-grace-seconds" style="margin-bottom: 0;">Grace Buffer (Seconds)</label>
          <span style="font-size: 11.5px; color: #64748b;">Min: 0s &bull; Default: 2s</span>
        </div>
        <div class="rotation-control-row">
          <input type="number" class="rotation-num-input" id="input-grace-seconds" min="0" max="60" step="0.5" value="2">
          <div class="preset-pills" id="grace-preset-pills">
            <button type="button" class="grace-preset-pill" data-sec="0">0s (Strict)</button>
            <button type="button" class="grace-preset-pill" data-sec="1">1s</button>
            <button type="button" class="grace-preset-pill active" data-sec="2">2s (Default)</button>
            <button type="button" class="grace-preset-pill" data-sec="3">3s</button>
            <button type="button" class="grace-preset-pill" data-sec="5">5s</button>
          </div>
        </div>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
        <div style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Validation Window Preview:</div>
        <div style="font-size: 13px; color: #0f172a; font-weight: 500;" id="grace-preview-text">
          With 5s rotation + 2s buffer = <strong>7.0s</strong> total server validity per QR.
        </div>
      </div>

      <div id="grace-save-status" style="display: none; font-size: 12.5px; font-weight: 600; margin-bottom: 12px;"></div>

      <div class="modal-actions">
        <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-grace">Cancel</button>
        <button type="button" class="pill-btn pill-btn-dark" id="btn-save-grace">Save Grace Buffer</button>
      </div>
    </div>
  </div>

  <!-- Edit Student USN & Name Modal (Allows editing both USN and Name) -->
  <div class="modal-backdrop" id="modal-edit-student">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Edit Student Details</h3>
        <button class="modal-close-icon" id="btn-close-edit-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 14px;">
        Fix typos in USN or Name. Updates both master course roster and past class attendance records.
      </p>

      <input type="hidden" id="edit-old-usn">

      <div class="form-group">
        <label class="form-label" for="edit-student-usn">Student ID / USN</label>
        <input type="text" class="form-input" id="edit-student-usn" required maxlength="10" placeholder="e.g. 1BY24CS001" style="font-family: monospace; font-weight: 700; text-transform: uppercase;">
        <span style="font-size: 11px; color: #64748b;">Must be exact 10 characters (letters &amp; numbers)</span>
      </div>

      <div class="form-group">
        <label class="form-label" for="edit-student-name">Student Full Name</label>
        <input type="text" class="form-input" id="edit-student-name" required placeholder="Enter Student Name">
      </div>

      <div style="margin-top: 16px; padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <span style="font-size: 12px; font-weight: 600; color: #1e293b;">Biometric / Device Hardware Binding</span>
          <span style="font-size: 11px; padding: 2px 8px; border-radius: 9999px; background: #e0f2fe; color: #0369a1; font-weight: 600;">Active</span>
        </div>
        <p style="font-size: 11.5px; color: #64748b; line-height: 1.4; margin-bottom: 8px;">
          If this student legitimately switched to a new phone, reset their hardware biometric binding so they can register their new device.
        </p>
        <button type="button" class="pill-btn" id="btn-reset-student-device" style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; font-size: 12px; padding: 6px 12px; width: 100%; font-weight: 600;">
          Reset Device Hardware Binding
        </button>
      </div>

      <div class="modal-actions">
        <button class="pill-btn pill-btn-outline" id="btn-cancel-edit-student">Cancel</button>
        <button class="pill-btn pill-btn-dark" id="btn-save-edit-student">Save Changes</button>
      </div>
    </div>
  </div>


  <!-- Manual Student Check-in Modal (Live Session) -->
  <div class="modal-backdrop" id="modal-manual-entry" style="display: none;">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Manual Student Entry</h3>
        <button type="button" class="modal-close-icon" id="btn-close-manual-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 14px;">
        Manually record attendance for a student present in class who could not scan the live QR code.
      </p>
      <form id="form-manual-entry">
        <div class="form-group">
          <label class="form-label" for="manual-student-usn">Student ID / USN</label>
          <input type="text" class="form-input" id="manual-student-usn" required placeholder="e.g. 1BY24CS001 (10 chars)" maxlength="10" style="font-family: monospace; font-weight: 700; text-transform: uppercase;">
        </div>
        <div class="form-group">
          <label class="form-label" for="manual-student-name">Full Student Name</label>
          <input type="text" class="form-input" id="manual-student-name" required placeholder="Enter Student Name">
        </div>
        <div id="manual-entry-error" style="display: none; color: #dc2626; font-size: 13px; font-weight: 600; margin-bottom: 12px;"></div>
        <div class="modal-actions">
          <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-manual-entry">Cancel</button>
          <button type="submit" class="pill-btn pill-btn-dark" id="btn-submit-manual-entry">Mark Present</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Add Student to Roster Modal (Attendance Storage) -->
  <div class="modal-backdrop" id="modal-matrix-add-student" style="display: none;">
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">Add Student to Class Roster</h3>
        <button type="button" class="modal-close-icon" id="btn-close-matrix-student-modal">&times;</button>
      </div>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 14px;" id="matrix-add-student-desc">
        Add a student to the master roster for this class even if they have not scanned yet.
      </p>
      <form id="form-matrix-add-student">
        <div class="form-group">
          <label class="form-label" for="matrix-new-student-usn">Student ID / USN</label>
          <input type="text" class="form-input" id="matrix-new-student-usn" required placeholder="e.g. 1BY24CS001 (10 chars)" maxlength="10" style="font-family: monospace; font-weight: 700; text-transform: uppercase;">
        </div>
        <div class="form-group">
          <label class="form-label" for="matrix-new-student-name">Full Student Name</label>
          <input type="text" class="form-input" id="matrix-new-student-name" required placeholder="Enter Student Name">
        </div>
        <div id="matrix-student-error" style="display: none; color: #dc2626; font-size: 13px; font-weight: 600; margin-bottom: 12px;"></div>
        <div class="modal-actions">
          <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-matrix-student">Cancel</button>
          <button type="submit" class="pill-btn pill-btn-dark" id="btn-submit-matrix-student">Add to Roster</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Bulk Import Students to Class Roster Modal -->
  <div class="modal-backdrop" id="modal-matrix-bulk-import" style="display: none;">
    <div class="modal-box" style="max-width: 740px; width: 95%; max-height: 90vh; overflow-y: auto;">
      <div class="modal-header">
        <div>
          <h3 class="modal-title" style="margin-bottom: 4px;">Bulk Import Class Roster</h3>
          <p style="font-size: 13px; color: #64748b; margin: 0;" id="bulk-import-class-label">
            Importing students into: <strong id="bulk-import-target-class" style="color: #0f172a;">AI</strong>
          </p>
        </div>
        <button type="button" class="modal-close-icon" id="btn-close-bulk-import-modal">&times;</button>
      </div>

      <!-- Section Target Configuration -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin: 12px 0 16px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
        <label style="font-size: 12.5px; font-weight: 700; color: #334155; margin: 0;">Target Section:</label>
        <input type="text" id="bulk-target-section-input" class="form-input" style="flex: 1; min-width: 160px; padding: 6px 10px; font-size: 13px; height: 34px;" placeholder="e.g. CSE 1 2 3 or Section 1">
        <span style="font-size: 11.5px; color: #64748b;">(Pre-enrolled into this section)</span>
      </div>

      <!-- Mode Tabs -->
      <div style="display: flex; gap: 8px; border-bottom: 2px solid #e2e8f0; margin-bottom: 16px;">
        <button type="button" id="tab-btn-bulk-paste" class="bulk-tab-btn active">
          📋 Paste from Excel / CSV
        </button>
        <button type="button" id="tab-btn-bulk-crop" class="bulk-tab-btn">
          📄 / 📷 Upload PDF or Photo (100% Private)
        </button>
      </div>

      <!-- Tab 1: Paste from Excel / CSV -->
      <div id="bulk-tab-content-paste" style="display: block;">
        <p style="font-size: 12.5px; color: #64748b; margin-bottom: 8px;">
          Copy 2 columns from Excel, Google Sheets, or PDF (<strong>USN</strong> and <strong>Student Name</strong>) and paste below. Tabs, commas, and spaces are automatically recognized.
        </p>
        <textarea id="bulk-paste-textarea" rows="6" class="form-input" style="width: 100%; font-family: monospace; font-size: 12.5px; padding: 10px; resize: vertical;" placeholder="Paste columns here...&#10;e.g.&#10;1TD24CS001	Aarav Nair&#10;1TD24CS002	Rahul Sharma&#10;1TD24CS003, Ananya Rao"></textarea>
      </div>

      <!-- Tab 2: Crop & Scan Photo -->
      <div id="bulk-tab-content-crop" style="display: none;">
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 16px;">🔒</span>
          <span style="font-size: 12.5px; color: #1e40af; font-weight: 500;">
            <strong>Privacy Guaranteed:</strong> PDF extraction and image scanning run 100% inside your local browser memory. No photo, PDF, or student data ever leaves your computer without your explicit command.
          </span>
        </div>

        <div id="bulk-crop-dropzone" style="border: 2px dashed #cbd5e1; border-radius: 12px; padding: 24px 16px; text-align: center; background: #fafafa; cursor: pointer; transition: all 0.2s;">
          <input type="file" id="bulk-crop-file" accept="image/*,.pdf,application/pdf" style="display: none;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="1.8" style="margin-bottom: 8px;">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <p style="font-weight: 600; font-size: 13.5px; color: #334155; margin: 0 0 4px;">Click or Drag &amp; Drop photo or PDF attendance roster</p>
          <p style="font-size: 12px; color: #94a3b8; margin: 0;">Supports PDF (digital text or scans), PNG, JPG, JPEG, WEBP</p>
        </div>

        <!-- PDF Multi-Page Controls -->
        <div id="bulk-pdf-controls" style="display: none; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; margin-top: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 14px;">📑</span>
            <span id="bulk-pdf-page-indicator" style="font-size: 12px; font-weight: 700; color: #334155;">Page 1 of 1</span>
            <span id="bulk-pdf-type-badge" style="background: #e0f2fe; color: #0369a1; font-size: 11px; font-weight: 600; padding: 2px 6px; border-radius: 4px;">PDF Loaded</span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <button type="button" class="pill-btn pill-btn-outline" id="btn-pdf-prev-page" style="padding: 4px 8px; font-size: 11.5px;" disabled>&larr; Prev Page</button>
            <button type="button" class="pill-btn pill-btn-outline" id="btn-pdf-next-page" style="padding: 4px 8px; font-size: 11.5px;" disabled>Next Page &rarr;</button>
            <button type="button" class="pill-btn pill-btn-primary" id="btn-pdf-ai-scan-all" style="padding: 4px 10px; font-size: 11.5px; background: #2563eb; color: #fff; font-weight: 600;" title="Scan all pages with AI Vision">⚡ AI Scan All Pages</button>
            <button type="button" class="pill-btn pill-btn-outline" id="btn-pdf-extract-all" style="padding: 4px 10px; font-size: 11.5px; background: #f0fdf4; border-color: #86efac; color: #166534; font-weight: 600;" title="Instantly extract digital text from all pages in this PDF">📝 Extract Digital Text</button>
          </div>
        </div>

        <!-- Canvas Cropper Workspace -->
        <div id="bulk-cropper-workspace" style="display: none; margin-top: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 12.5px; font-weight: 700; color: #1e293b;">
              ✂️ Drag crop box around ONLY the USN &amp; Name columns:
            </span>
            <button type="button" class="pill-btn pill-btn-outline" id="btn-reset-crop" style="padding: 4px 10px; font-size: 11.5px;">Reset Crop Box</button>
          </div>
          <div style="position: relative; max-height: 320px; overflow: auto; border: 1px solid #cbd5e1; border-radius: 8px; background: #1e293b; text-align: center;">
            <canvas id="crop-canvas" style="display: inline-block; cursor: crosshair; max-width: 100%;"></canvas>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px; flex-wrap: wrap; gap: 8px;">
            <div id="crop-ocr-status" style="font-size: 12.5px; color: #64748b; font-weight: 600;"></div>
            <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
              <button type="button" class="pill-btn pill-btn-primary" id="btn-run-ai-vision" style="padding: 8px 16px; font-size: 13px; background: #2563eb; color: #ffffff; border: none; font-weight: 700; box-shadow: 0 2px 6px rgba(37,99,235,0.25);" title="High-accuracy Cloudflare AI vision running inside your private account">
                ⚡ AI Vision Scan (Private)
              </button>
              <button type="button" class="pill-btn pill-btn-outline" id="btn-run-full-ocr" style="padding: 8px 12px; font-size: 12px;" title="Basic offline browser scan">
                📄 Basic Offline Scan
              </button>
              <button type="button" class="pill-btn pill-btn-outline" id="btn-run-ocr" style="padding: 8px 12px; font-size: 12px;" title="Scan within the blue crop box">
                ✂️ Crop Box Scan
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Live Preview Grid -->
      <div id="bulk-preview-container" style="margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <div style="display: flex; gap: 8px; align-items: center;">
            <span style="font-size: 13px; font-weight: 700; color: #0f172a;">Parsed Preview:</span>
            <span id="bulk-preview-valid-badge" style="background: #ecfdf5; color: #059669; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border: 1px solid #a7f3d0;">0 Valid</span>
            <span id="bulk-preview-invalid-badge" style="display: none; background: #fef2f2; color: #dc2626; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border: 1px solid #fecaca;">0 Errors</span>
          </div>
          <button type="button" id="btn-bulk-clear" style="background: none; border: none; font-size: 12px; color: #dc2626; cursor: pointer; text-decoration: underline;">Clear</button>
        </div>

        <div style="max-height: 220px; overflow-y: auto; border: 1px solid #cbd5e1; border-radius: 8px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
            <thead style="position: sticky; top: 0; background: #f8fafc; border-bottom: 1px solid #cbd5e1; z-index: 2;">
              <tr>
                <th style="padding: 6px 10px; text-align: left; width: 40px;">#</th>
                <th style="padding: 6px 10px; text-align: left; width: 140px;">USN</th>
                <th style="padding: 6px 10px; text-align: left;">Student Name</th>
                <th style="padding: 6px 10px; text-align: center; width: 90px;">Status</th>
                <th style="padding: 6px 10px; text-align: center; width: 85px;" title="Shift or remove">Actions</th>
              </tr>
            </thead>
            <tbody id="bulk-preview-tbody">
              <tr>
                <td colspan="5" style="text-align: center; padding: 24px; color: #94a3b8;">
                  Paste text or scan an image above to preview parsed students.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div id="bulk-import-error" style="display: none; color: #dc2626; font-size: 13px; font-weight: 600; margin-top: 12px;"></div>

      <div class="modal-actions" style="margin-top: 16px;">
        <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-bulk-import">Cancel</button>
        <button type="button" class="pill-btn pill-btn-primary" id="btn-submit-bulk-import" disabled style="background: #2563eb; color: #fff; border: none;">
          Import 0 Students
        </button>
      </div>
    </div>
  </div>

  <!-- Abort Session Confirmation Modal -->
  <div class="modal-backdrop" id="modal-abort-session" style="display: none;">
    <div class="modal-box" style="max-width: 460px; text-align: center;">
      <div style="width: 56px; height: 56px; border-radius: 50%; background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </div>

      <h3 style="font-family: var(--font-heading); font-size: 19px; font-weight: 800; color: #0f172a; margin-bottom: 8px;">
        Abort Attendance Session?
      </h3>

      <p style="font-size: 13.5px; color: #64748b; line-height: 1.5; margin-bottom: 18px;">
        This session was started by mistake. Aborting will <strong style="color: #b91c1c;">permanently discard</strong> this session without recording attendance or affecting student statistics.
      </p>

      <!-- Confirmation Tick Mark Checkbox -->
      <div style="background: #fff1f2; border: 1.5px dashed #fca5a5; border-radius: 12px; padding: 14px 16px; margin-bottom: 22px; text-align: left;">
        <label for="chk-confirm-abort" style="display: flex; align-items: flex-start; gap: 12px; cursor: pointer; user-select: none;">
          <input type="checkbox" id="chk-confirm-abort" style="width: 20px; height: 20px; min-width: 20px; margin-top: 1px; accent-color: #dc2626; cursor: pointer;" />
          <span style="font-size: 13.5px; font-weight: 600; color: #991b1b; line-height: 1.4;">
            I confirm this session was started by mistake and should be discarded.
          </span>
        </label>
      </div>

      <!-- Action Buttons -->
      <div style="display: flex; gap: 10px;">
        <button type="button" class="pill-btn pill-btn-outline" id="btn-cancel-abort" style="flex: 1; height: 44px; justify-content: center; font-size: 14px; font-weight: 600;">
          Keep Session
        </button>
        <button type="button" class="pill-btn" id="btn-confirm-abort" disabled style="flex: 1; height: 44px; justify-content: center; font-size: 14px; font-weight: 700; background: #dc2626; color: #ffffff; border: 1px solid #dc2626; opacity: 0.45; cursor: not-allowed; transition: all 0.2s;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          <span>Abort &amp; Discard</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Attendance Session Summary & Report Modal -->
  <div class="modal-backdrop" id="modal-session-summary" style="display: none;">
    <div class="modal-box" style="max-width: 520px; text-align: center;">
      <div style="width: 60px; height: 60px; border-radius: 50%; background: #ecfdf5; color: #059669; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
      </div>

      <h3 style="font-family: var(--font-heading); font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
        Attendance Session Concluded
      </h3>
      <p style="font-size: 13.5px; color: #64748b; margin-bottom: 20px;" id="summary-modal-subtitle">
        Course Name &bull; Section
      </p>

      <!-- Stats Grid -->
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 22px;">
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 8px;">
          <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Total Roster</div>
          <div style="font-size: 24px; font-weight: 800; color: #0f172a;" id="summary-total-enrolled">0</div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">Enrolled</div>
        </div>

        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 14px; padding: 14px 8px;">
          <div style="font-size: 11px; font-weight: 700; color: #065f46; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Present</div>
          <div style="font-size: 24px; font-weight: 800; color: #059669;" id="summary-total-present">0</div>
          <div style="font-size: 11px; color: #047857; margin-top: 2px; font-weight: 700;" id="summary-present-pct">0%</div>
        </div>

        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 14px; padding: 14px 8px;">
          <div style="font-size: 11px; font-weight: 700; color: #991b1b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Absent</div>
          <div style="font-size: 24px; font-weight: 800; color: #dc2626;" id="summary-total-absent">0</div>
          <div style="font-size: 11px; color: #b91c1c; margin-top: 2px; font-weight: 700;" id="summary-absent-pct">0%</div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <button type="button" class="pill-btn pill-btn-dark" id="btn-summary-download-csv" style="width: 100%; height: 46px; font-size: 14px; justify-content: center; gap: 8px;">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span>Download Attendance Report (CSV)</span>
        </button>

        <button type="button" class="pill-btn pill-btn-outline" id="btn-summary-close" style="width: 100%; height: 44px; font-size: 13.5px; justify-content: center;">
          Close &amp; Return to Dashboard
        </button>
      </div>
    </div>
  </div>

  <!-- Full Screen Attendance Ledger Page (Not a popup) -->
  <div class="attendance-records-page" id="attendance-records-page" style="display: none;">
    <!-- Collapsible Top Header Section (moves up and hides when scrolling downwards) -->
    <div class="matrix-collapsible-header" id="matrix-collapsible-header">
      <!-- Top Action / Header Bar -->
      <div class="records-header-bar">
        <div style="display: flex; align-items: center; gap: 12px;">
          <button type="button" class="icon-back-btn" id="btn-back-to-dashboard" title="Back to Live Console" aria-label="Back to Live Console">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
          <div>
            <h2 class="att-title" id="matrix-page-title">Attendance Records Ledger</h2>
            <p class="att-desc" id="matrix-page-subtitle">Historical records across all sessions for the selected class.</p>
          </div>
        </div>

        <div style="display: flex; gap: 8px; align-items: center;">
          <button class="pill-btn pill-btn-outline" id="btn-matrix-download-csv" title="Download CSV for this class">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <!-- Class Selector Bar & Actions -->
      <div class="records-toolbar">
        <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 280px;">
          <label for="matrix-class-picker" style="font-weight: 700; font-size: 13.5px; color: #1e293b; white-space: nowrap;">
            Select Class:
          </label>
          <select class="form-input" id="matrix-class-picker" style="max-width: 440px; height: 40px; font-weight: 600; background: #ffffff;">
            <!-- Populated with all classes that have attendance or are registered -->
          </select>
        </div>

        <div style="display: flex; gap: 8px; align-items: center;">
          <button type="button" class="pill-btn pill-btn-outline" id="btn-matrix-add-student" title="Add single student to class roster">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <line x1="20" y1="8" x2="20" y2="14"></line>
              <line x1="23" y1="11" x2="17" y2="11"></line>
            </svg>
            <span>Add Student</span>
          </button>
          <button type="button" class="pill-btn pill-btn-outline" id="btn-matrix-bulk-import" title="Bulk import students from Excel, CSV, or sheet photo" style="font-weight: 600;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="12" y1="18" x2="12" y2="12"></line>
              <line x1="9" y1="15" x2="15" y2="15"></line>
            </svg>
            <span>Bulk Import</span>
          </button>
          <button class="pill-btn pill-btn-primary" id="btn-edit-attendance" style="background: #2563eb; color: #ffffff; border: none; font-weight: 600;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            <span>Edit Attendance</span>
          </button>

          <div id="matrix-edit-actions" style="display: none; align-items: center; gap: 8px;">
            <button class="pill-btn" id="btn-save-attendance" style="background: #059669; color: #ffffff; border: none; font-weight: 600;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                <polyline points="17 21 17 13 7 13 7 21"></polyline>
                <line x1="7 3 7 8 15 8"></line>
              </svg>
              <span>Save Changes</span>
            </button>
            <button class="pill-btn pill-btn-outline" id="btn-cancel-edit-attendance">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Sticky Search Bar & Quick Controls (Stays pinned when scrolling downwards) -->
    <div class="records-controls-row" id="matrix-sticky-controls">
      <div style="display: flex; align-items: center; gap: 8px; flex: 1; max-width: 440px;">
        <button type="button" class="icon-back-btn compact-back-btn" id="btn-compact-back" title="Back to Live Console" aria-label="Back to Live Console" style="display: none;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </button>

        <input type="text" class="form-input" id="matrix-search-input" placeholder="Filter USN or Student Name..." style="height: 36px; font-size: 13px; flex: 1;">
        <select class="form-input" id="matrix-session-filter" style="height: 36px; font-size: 12px; width: auto; max-width: 140px; background: #ffffff; padding: 0 8px;" title="Filter class session columns">
          <option value="all">All Sessions</option>
          <option value="recent-5">Last 5 Classes</option>
          <option value="recent-10">Last 10 Classes</option>
          <option value="today">Today Only</option>
        </select>
      </div>

      <div style="display: flex; align-items: center; gap: 8px;">
        <div id="matrix-context-tip" style="font-size: 12px; color: #64748b; display: flex; align-items: center; gap: 6px;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          <span>Right-click or tap &amp; hold USN to edit</span>
        </div>

        <button type="button" class="pill-btn pill-btn-outline" id="btn-toggle-matrix-header" style="height: 34px; font-size: 12px; padding: 4px 10px; white-space: nowrap;" title="Toggle header &amp; actions toolbar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="icon-toggle-matrix-header">
            <polyline points="18 15 12 9 6 15"></polyline>
          </svg>
          <span id="txt-toggle-matrix-header">Collapse</span>
        </button>
      </div>

      <div id="edit-mode-indicator" style="display: none; font-size: 12.5px; font-weight: 600; color: #2563eb; background: #eff6ff; padding: 6px 12px; border-radius: 8px; border: 1px solid #bfdbfe; width: 100%;">
        ✏️ Edit Mode Active: Click any P or A cell to toggle status, then click "Save Changes".
      </div>
    </div>

    <!-- Full-Width Matrix Table Container -->
    <div class="matrix-sheet-wrap" id="matrix-sheet-container">
      <!-- Populated via JS -->
    </div>
  </div>

  <!-- Floating Context Menu for Matrix Sheet -->
  <div id="matrix-context-menu" class="matrix-context-menu" style="display: none;">
    <div class="matrix-menu-header" id="matrix-menu-header">Quick Actions</div>
    <div class="matrix-menu-divider"></div>
    <div id="matrix-menu-items"></div>
  </div>

  <!-- Full Screen Student Device Bindings Directory Page (Not a popup) -->
  <div class="attendance-records-page" id="student-devices-page" style="display: none;">
    <!-- Top Action / Header Bar -->
    <div class="records-header-bar">
      <div style="display: flex; align-items: center; gap: 12px;">
        <button type="button" class="icon-back-btn" id="btn-back-from-devices" title="Back to Live Console" aria-label="Back to Live Console">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </button>
        <div>
          <h2 class="att-title">Student Device Bindings Directory</h2>
          <p class="att-desc">Full directory of enrolled students and their hardware phone locks. Reset device lock to allow student to register a replacement phone.</p>
        </div>
      </div>

      <div style="display: flex; gap: 10px; align-items: center;">
        <span id="devices-summary-badge" style="font-size: 13px; font-weight: 700; color: #475569; background: #f8fafc; padding: 6px 14px; border-radius: 9999px; border: 1px solid #cbd5e1;">
          Loading directory...
        </span>
        <button class="pill-btn pill-btn-outline" id="btn-refresh-devices" title="Reload student list">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          <span>Refresh</span>
        </button>
      </div>
    </div>

    <!-- Search & Filter Toolbar -->
    <div class="records-toolbar" style="gap: 12px; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 280px; position: relative;">
        <input type="text" class="form-input matrix-search-input" id="input-devices-search" placeholder="Search by USN, Student Name, or Device Key..." style="height: 42px; background: #ffffff; padding-left: 38px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" style="position: absolute; left: 14px; top: 13px; pointer-events: none;">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
      </div>

      <div style="display: flex; align-items: center; gap: 8px;">
        <label for="select-devices-filter" style="font-size: 13px; font-weight: 700; color: #475569;">Status Filter:</label>
        <select class="form-input" id="select-devices-filter" style="width: 175px; height: 42px; background: #ffffff; font-weight: 600;">
          <option value="all">All Students</option>
          <option value="locked">🔒 Locked Only</option>
          <option value="unbound">🔓 Unbound Only</option>
        </select>
      </div>
    </div>

    <!-- Full Directory Table Container -->
    <div class="matrix-sheet-card" style="padding: 0; overflow: hidden; margin-top: 14px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
      <div style="overflow-x: auto; max-height: calc(100vh - 280px);">
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13.5px;" id="table-student-devices">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0; position: sticky; top: 0; z-index: 5;">
              <th style="padding: 12px 18px; font-weight: 700; color: #475569; width: 170px;">USN / STUDENT ID</th>
              <th style="padding: 12px 18px; font-weight: 700; color: #475569;">STUDENT NAME</th>
              <th style="padding: 12px 18px; font-weight: 700; color: #475569;">DEVICE KEY</th>
              <th style="padding: 12px 18px; font-weight: 700; color: #475569; width: 220px;">DEVICE LOCK STATUS</th>
              <th style="padding: 12px 18px; font-weight: 700; color: #475569; width: 180px; text-align: right;">ACTION</th>
            </tr>
          </thead>
          <tbody id="tbody-student-devices">
            <!-- Populated via JS -->
          </tbody>
        </table>
      </div>
      <div id="devices-empty-state" style="display: none; padding: 48px 20px; text-align: center; color: #64748b;">
        <div style="font-size: 32px; margin-bottom: 8px;">📱</div>
        <div style="font-weight: 700; font-size: 15px; color: #334155;">No matching students found</div>
        <div style="font-size: 13px; color: #94a3b8; margin-top: 4px;">Try refining your search term or status filter.</div>
      </div>
    </div>
  </div>

  <!-- Network Connection Status Banner -->
  <div id="connection-status-banner" style="display: none; position: fixed; top: 0; left: 0; right: 0; background: #d97706; color: #ffffff; font-weight: 700; font-size: 13px; text-align: center; padding: 7px 16px; z-index: 99999; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
    ⚠️ Network Disconnected: Waiting for campus Wi-Fi / Edge reconnection...
  </div>

  <!-- Full-Screen Projector Modal -->
  <div class="projector-modal" id="projector-modal">
    <div style="position: absolute; top: 20px; right: 24px; display: flex; gap: 10px; align-items: center; z-index: 10;">
      <button type="button" class="pill-btn pill-btn-outline" id="btn-toggle-projector-contrast" style="color: #ffffff; border-color: rgba(255,255,255,0.4); background: rgba(0,0,0,0.3); font-size: 12.5px; height: 36px; padding: 0 12px;" title="Toggle High Contrast for Classroom Projectors">
        <span id="txt-projector-contrast">🌓 High Contrast</span>
      </button>
      <button class="projector-close-btn" id="btn-close-projector" style="position: static;">Close Projector &times;</button>
    </div>
    <div style="text-align: center;">
      <h2 style="font-size: 28px; font-weight: 800;" id="proj-course">Course Name</h2>
      <p style="font-size: 16px; color: #94a3b8; margin-top: 4px;" id="proj-section">Section &bull; Scan using Student Portal</p>
    </div>
    <div class="projector-qr-wrap" id="projector-qr-box"></div>
    <div style="font-size: 20px; font-weight: 700; color: #60a5fa; font-family: monospace;" id="proj-countdown">
      Rotating in 5s...
    </div>
  </div>

  <script>
    // State
    let activeSession = null;
    let lastCompletedSession = null;
    let lastCompletedSessionId = null;
    try {
      lastCompletedSessionId = localStorage.getItem('last_attendance_session_id') || null;
    } catch (e) {}

    function getTargetSessionId() {
      return (activeSession && activeSession.session_id) || lastCompletedSessionId || (lastCompletedSession && lastCompletedSession.session_id) || null;
    }
    let rotationTimer = null;
    let currentRoster = [];
    let registeredClasses = [];
    let matrixDataCache = null;

    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    // Non-blocking Toast Notification System (replaces native browser alert)
    function showToast(message, type, duration) {
      if (!type) type = 'info';
      if (!duration) duration = 3800;
      const container = document.getElementById('toast-container');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = 'toast-item toast-' + type;

      let iconSvg = '';
      if (type === 'success') {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      } else if (type === 'error') {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
      } else if (type === 'warning') {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
      } else {
        iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
      }

      toast.innerHTML = '<span class="toast-icon">' + iconSvg + '</span>' +
                        '<span class="toast-text">' + escapeHtml(message) + '</span>' +
                        '<button type="button" class="toast-close" title="Dismiss">&times;</button>';

      container.appendChild(toast);

      requestAnimationFrame(() => {
        toast.classList.add('show');
      });

      let timeoutId = setTimeout(dismiss, duration);

      function dismiss() {
        clearTimeout(timeoutId);
        toast.classList.remove('show');
        toast.classList.add('hide');
        setTimeout(() => {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 320);
      }

      toast.addEventListener('click', dismiss);
    }

    // Override browser window.alert completely so NO native dialogs ever appear!
    window.alert = function(msg) {
      const str = String(msg || '');
      const lower = str.toLowerCase();
      let type = 'info';
      if (lower.includes('success') || lower.includes('successfully') || lower.includes('reset for') || lower.includes('saved')) {
        type = 'success';
      } else if (lower.includes('error') || lower.includes('failed') || lower.includes('required')) {
        type = 'error';
      } else if (lower.includes('please') || lower.includes('first') || lower.includes('no class') || lower.includes('start an attendance session')) {
        type = 'warning';
      }
      showToast(str, type);
    };

    // Elements
    const dashboardContainer = document.getElementById('dashboard-container');
    const topNavActions = document.getElementById('top-nav-actions');

    // Top Row Navigation & Profile Menu
    const btnTopViewRecords = document.getElementById('btn-top-view-records');
    const profileMenuContainer = document.getElementById('profile-menu-container');
    const btnProfileAvatar = document.getElementById('btn-profile-avatar');
    const profileDropdownMenu = document.getElementById('profile-dropdown-menu');
    const profileUsernameDisplay = document.getElementById('profile-username-display');
    const btnMenuResetCreds = document.getElementById('btn-menu-reset-creds');
    const btnMenuLogout = document.getElementById('btn-menu-logout');

    const statusBadge = document.getElementById('att-status-badge');
    const statusText = document.getElementById('att-status-text');
    const btnSessionToggle = document.getElementById('btn-session-toggle');
    const btnSessionLabel = document.getElementById('btn-session-label');
    const btnExportSession = document.getElementById('btn-export-session');

    const displayCourse = document.getElementById('display-course-name');
    const displaySection = document.getElementById('display-section-name');
    const selectClassDropdown = document.getElementById('select-class-dropdown');
    const btnQuickAddClass = document.getElementById('btn-quick-add-class');
    const inputRotationSeconds = document.getElementById('input-rotation-seconds');
    const sessionConfigBox = document.getElementById('session-config-box');

    const qrContainer = document.getElementById('att-qr-container');
    const countdownDisplay = document.getElementById('countdown-display');
    const countdownProgress = document.getElementById('countdown-progress');
    const rosterCounter = document.getElementById('roster-counter');
    const rosterTbody = document.getElementById('roster-tbody');
    const inputSearchRoster = document.getElementById('input-search-roster');
    const inputStudentUrl = document.getElementById('input-student-url');
    const btnCopyStudentUrl = document.getElementById('btn-copy-student-url');

    // Modals
    const modalClasses = document.getElementById('modal-classes');
    const btnOpenClassesModal = document.getElementById('btn-open-classes-modal');
    const btnCloseClassesModal = document.getElementById('btn-close-classes-modal');
    const formAddClass = document.getElementById('form-add-class');
    const newClassName = document.getElementById('new-class-name');
    const newSectionName = document.getElementById('new-section-name');
    const classesListContainer = document.getElementById('classes-list-container');

    const modalCreds = document.getElementById('modal-creds');
    const btnCloseCredsModal = document.getElementById('btn-close-creds-modal');
    const btnCancelCreds = document.getElementById('btn-cancel-creds');
    const formResetCreds = document.getElementById('form-reset-creds');
    const credsCurrentPass = document.getElementById('creds-current-pass');
    const credsNewUsername = document.getElementById('creds-new-username');
    const credsNewPass = document.getElementById('creds-new-pass');
    const credsConfirmPass = document.getElementById('creds-confirm-pass');
    const credsError = document.getElementById('creds-error');

    // QR Grace Period Modal Elements
    const modalQrGrace = document.getElementById('modal-qr-grace');
    const btnMenuQrGrace = document.getElementById('btn-menu-qr-grace');
    const btnCloseGraceModal = document.getElementById('btn-close-grace-modal');
    const btnCancelGrace = document.getElementById('btn-cancel-grace');
    const btnSaveGrace = document.getElementById('btn-save-grace');
    const inputGraceSeconds = document.getElementById('input-grace-seconds');
    const gracePresetPills = document.querySelectorAll('.grace-preset-pill');
    const gracePreviewText = document.getElementById('grace-preview-text');
    const graceSaveStatus = document.getElementById('grace-save-status');

    const modalEditStudent = document.getElementById('modal-edit-student');
    const editOldUsn = document.getElementById('edit-old-usn');
    const editStudentUsn = document.getElementById('edit-student-usn');
    const editStudentName = document.getElementById('edit-student-name');
    const btnCloseEditModal = document.getElementById('btn-close-edit-modal');
    const btnCancelEditStudent = document.getElementById('btn-cancel-edit-student');
    const btnSaveEditStudent = document.getElementById('btn-save-edit-student');
    const btnResetStudentDevice = document.getElementById('btn-reset-student-device');

    // Fullscreen Attendance Ledger Page Elements
    const attendanceRecordsPage = document.getElementById('attendance-records-page');
    const btnBackToDashboard = document.getElementById('btn-back-to-dashboard');
    const matrixClassPicker = document.getElementById('matrix-class-picker');
    const matrixPageTitle = document.getElementById('matrix-page-title');
    const matrixPageSubtitle = document.getElementById('matrix-page-subtitle');
    const matrixSearchInput = document.getElementById('matrix-search-input');
    const matrixSheetContainer = document.getElementById('matrix-sheet-container');
    const btnMatrixDownloadCsv = document.getElementById('btn-matrix-download-csv');

    // Fullscreen Student Devices Directory Page Elements
    const studentDevicesPage = document.getElementById('student-devices-page');
    const btnTopStudentDevices = document.getElementById('btn-top-student-devices');
    const btnBackFromDevices = document.getElementById('btn-back-from-devices');
    const btnRefreshDevices = document.getElementById('btn-refresh-devices');
    const inputDevicesSearch = document.getElementById('input-devices-search');
    const selectDevicesFilter = document.getElementById('select-devices-filter');
    const tbodyStudentDevices = document.getElementById('tbody-student-devices');
    const devicesSummaryBadge = document.getElementById('devices-summary-badge');
    const devicesEmptyState = document.getElementById('devices-empty-state');
    const btnEditAttendance = document.getElementById('btn-edit-attendance');
    const matrixEditActions = document.getElementById('matrix-edit-actions');
    const btnSaveAttendance = document.getElementById('btn-save-attendance');
    const btnCancelEditAttendance = document.getElementById('btn-cancel-edit-attendance');
    const editModeIndicator = document.getElementById('edit-mode-indicator');
    const btnMenuManageClasses = document.getElementById('btn-menu-manage-classes');
    const btnSessionEnd = document.getElementById('btn-session-end');
    const btnSessionAbort = document.getElementById('btn-session-abort');
    const modalAbortSession = document.getElementById('modal-abort-session');
    const chkConfirmAbort = document.getElementById('chk-confirm-abort');
    const btnCancelAbort = document.getElementById('btn-cancel-abort');
    const btnConfirmAbort = document.getElementById('btn-confirm-abort');
    const activeSessionActions = document.getElementById('active-session-actions');

    // Manual Entry during Live Session Elements
    const btnManualEntry = document.getElementById('btn-manual-entry');
    const modalManualEntry = document.getElementById('modal-manual-entry');
    const btnCloseManualModal = document.getElementById('btn-close-manual-modal');
    const btnCancelManualEntry = document.getElementById('btn-cancel-manual-entry');
    const formManualEntry = document.getElementById('form-manual-entry');
    const manualStudentUsn = document.getElementById('manual-student-usn');
    const manualStudentName = document.getElementById('manual-student-name');
    const manualEntryError = document.getElementById('manual-entry-error');
    const btnSubmitManualEntry = document.getElementById('btn-submit-manual-entry');

    // Add Student to Class Roster Elements
    const btnMatrixAddStudent = document.getElementById('btn-matrix-add-student');
    const modalMatrixAddStudent = document.getElementById('modal-matrix-add-student');
    const btnCloseMatrixStudentModal = document.getElementById('btn-close-matrix-student-modal');
    const btnCancelMatrixStudent = document.getElementById('btn-cancel-matrix-student');
    const formMatrixAddStudent = document.getElementById('form-matrix-add-student');
    const matrixNewStudentUsn = document.getElementById('matrix-new-student-usn');
    const matrixNewStudentName = document.getElementById('matrix-new-student-name');
    const matrixStudentError = document.getElementById('matrix-student-error');
    const btnSubmitMatrixStudent = document.getElementById('btn-submit-matrix-student');
    const matrixAddStudentDesc = document.getElementById('matrix-add-student-desc');

    let isAttendanceEditMode = false;
    let pendingMatrixChanges = new Map();

    const projectorModal = document.getElementById('projector-modal');
    const projectorQrBox = document.getElementById('projector-qr-box');
    const btnCloseProjector = document.getElementById('btn-close-projector');
    const projCourse = document.getElementById('proj-course');
    const projSection = document.getElementById('proj-section');
    const projCountdown = document.getElementById('proj-countdown');

    // Force uppercase USN in modals
    editStudentUsn.addEventListener('input', () => {
      editStudentUsn.value = editStudentUsn.value.toUpperCase();
    });
    if (manualStudentUsn) {
      manualStudentUsn.addEventListener('input', () => {
        manualStudentUsn.value = manualStudentUsn.value.toUpperCase();
      });
    }
    if (matrixNewStudentUsn) {
      matrixNewStudentUsn.addEventListener('input', () => {
        matrixNewStudentUsn.value = matrixNewStudentUsn.value.toUpperCase();
      });
    }

    // Manual Entry Modal Listeners (Works during active session OR after session stopped)
    if (btnManualEntry) {
      btnManualEntry.addEventListener('click', () => {
        const targetId = getTargetSessionId();
        if (!targetId) {
          showToast('No active or recent attendance session found.', 'warning');
          return;
        }
        manualEntryError.style.display = 'none';
        formManualEntry.reset();
        modalManualEntry.style.display = 'flex';
        manualStudentUsn.focus();
      });
    }

    if (btnCloseManualModal) btnCloseManualModal.addEventListener('click', () => { modalManualEntry.style.display = 'none'; });
    if (btnCancelManualEntry) btnCancelManualEntry.addEventListener('click', () => { modalManualEntry.style.display = 'none'; });

    if (formManualEntry) {
      formManualEntry.addEventListener('submit', async (e) => {
        e.preventDefault();
        const targetId = getTargetSessionId();
        if (!targetId) {
          showToast('No active or recent attendance session found.', 'warning');
          return;
        }
        manualEntryError.style.display = 'none';
        const usn = manualStudentUsn.value.trim().toUpperCase();
        const name = manualStudentName.value.trim();
        if (!usn || !name) {
          manualEntryError.textContent = 'Both USN and Student Name are required.';
          manualEntryError.style.display = 'block';
          return;
        }

        if (usn.length !== 10 || !/^[0-9A-Z]{10}$/.test(usn) || !/[0-9]/.test(usn) || !/[A-Z]/.test(usn)) {
          manualEntryError.textContent = 'Student USN must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).';
          manualEntryError.style.display = 'block';
          return;
        }

        const origBtnText = btnSubmitManualEntry.innerHTML;
        btnSubmitManualEntry.disabled = true;
        btnSubmitManualEntry.innerHTML = '<span>Marking...</span>';

        try {
          const res = await fetch('/api/attendance/manual-checkin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              session_id: targetId,
              student_id: usn,
              student_name: name
            })
          });
          const data = await res.json();
          if (data.success) {
            modalManualEntry.style.display = 'none';
            formManualEntry.reset();
            showToast('Student ' + usn + ' marked present manually.', 'success');

            // Update local roster record
            let existing = currentRoster.find(r => r.student_id === usn);
            if (existing) {
              existing.status = 'present';
              existing.student_name = name;
              existing.checked_in_at = 'Manual Entry';
            } else {
              currentRoster.push({
                student_id: usn,
                student_name: name,
                status: 'present',
                checked_in_at: 'Manual Entry'
              });
            }
            updateRoster(currentRoster);
            if (activeSession) {
              fetchActiveSession();
            }
          } else {
            manualEntryError.textContent = data.error || 'Failed to record manual attendance.';
            manualEntryError.style.display = 'block';
          }
        } catch (err) {
          manualEntryError.textContent = 'Network error while recording attendance.';
          manualEntryError.style.display = 'block';
        } finally {
          btnSubmitManualEntry.disabled = false;
          btnSubmitManualEntry.innerHTML = origBtnText;
        }
      });
    }

    // Add Student to Class Roster Listeners (Attendance Storage)
    if (btnMatrixAddStudent) {
      btnMatrixAddStudent.addEventListener('click', () => {
        const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
        if (!selectedVal) {
          showToast('Please register and select a class first.', 'warning');
          return;
        }
        const parts = selectedVal.split(':::');
        const course = parts[0] || '';
        const section = parts[1] || '';

        if (matrixAddStudentDesc) {
          matrixAddStudentDesc.textContent = 'Add student to ' + course + ' (' + section + ') master roster.';
        }
        matrixStudentError.style.display = 'none';
        formMatrixAddStudent.reset();
        modalMatrixAddStudent.style.display = 'flex';
        matrixNewStudentUsn.focus();
      });
    }

    if (btnCloseMatrixStudentModal) btnCloseMatrixStudentModal.addEventListener('click', () => { modalMatrixAddStudent.style.display = 'none'; });
    if (btnCancelMatrixStudent) btnCancelMatrixStudent.addEventListener('click', () => { modalMatrixAddStudent.style.display = 'none'; });

    if (formMatrixAddStudent) {
      formMatrixAddStudent.addEventListener('submit', async (e) => {
        e.preventDefault();
        const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
        if (!selectedVal) {
          matrixStudentError.textContent = 'No class selected. Please register a class first.';
          matrixStudentError.style.display = 'block';
          return;
        }
        const parts = selectedVal.split(':::');
        const course = parts[0] || '';
        const section = parts[1] || '';

        matrixStudentError.style.display = 'none';
        const usn = matrixNewStudentUsn.value.trim().toUpperCase();
        const name = matrixNewStudentName.value.trim();
        if (!usn || !name) {
          matrixStudentError.textContent = 'Both USN and Student Name are required.';
          matrixStudentError.style.display = 'block';
          return;
        }

        if (usn.length !== 10 || !/^[0-9A-Z]{10}$/.test(usn) || !/[0-9]/.test(usn) || !/[A-Z]/.test(usn)) {
          matrixStudentError.textContent = 'Student USN must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).';
          matrixStudentError.style.display = 'block';
          return;
        }

        const origBtnText = btnSubmitMatrixStudent.innerHTML;
        btnSubmitMatrixStudent.disabled = true;
        btnSubmitMatrixStudent.innerHTML = '<span>Adding...</span>';

        try {
          const res = await fetch('/api/classes/students/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              course_name: course,
              section: section,
              student_id: usn,
              student_name: name
            })
          });
          const data = await res.json();
          if (data.success) {
            modalMatrixAddStudent.style.display = 'none';
            formMatrixAddStudent.reset();
            await loadMatrixForCurrentPicker();
          } else {
            matrixStudentError.textContent = data.error || 'Failed to add student to roster.';
            matrixStudentError.style.display = 'block';
          }
        } catch (err) {
          matrixStudentError.textContent = 'Network error while adding student.';
          matrixStudentError.style.display = 'block';
        } finally {
          btnSubmitMatrixStudent.disabled = false;
          btnSubmitMatrixStudent.innerHTML = origBtnText;
        }
      });
    }

    // -------------------------------------------------------------------------
    // Bulk Import Class Roster Logic
    // -------------------------------------------------------------------------
    const btnMatrixBulkImport = document.getElementById('btn-matrix-bulk-import');
    const modalMatrixBulkImport = document.getElementById('modal-matrix-bulk-import');
    const btnCloseBulkImportModal = document.getElementById('btn-close-bulk-import-modal');
    const btnCancelBulkImport = document.getElementById('btn-cancel-bulk-import');
    const btnSubmitBulkImport = document.getElementById('btn-submit-bulk-import');
    const bulkImportTargetClass = document.getElementById('bulk-import-target-class');
    const bulkTargetSectionInput = document.getElementById('bulk-target-section-input');
    const bulkImportError = document.getElementById('bulk-import-error');

    const tabBtnBulkPaste = document.getElementById('tab-btn-bulk-paste');
    const tabBtnBulkCrop = document.getElementById('tab-btn-bulk-crop');
    const bulkTabContentPaste = document.getElementById('bulk-tab-content-paste');
    const bulkTabContentCrop = document.getElementById('bulk-tab-content-crop');

    const bulkPasteTextarea = document.getElementById('bulk-paste-textarea');
    const bulkPreviewValidBadge = document.getElementById('bulk-preview-valid-badge');
    const bulkPreviewInvalidBadge = document.getElementById('bulk-preview-invalid-badge');
    const bulkPreviewTbody = document.getElementById('bulk-preview-tbody');
    const btnBulkClear = document.getElementById('btn-bulk-clear');

    const bulkCropDropzone = document.getElementById('bulk-crop-dropzone');
    const bulkCropFile = document.getElementById('bulk-crop-file');
    const bulkCropperWorkspace = document.getElementById('bulk-cropper-workspace');
    const cropCanvas = document.getElementById('crop-canvas');
    const btnResetCrop = document.getElementById('btn-reset-crop');
    const btnRunOcr = document.getElementById('btn-run-ocr');
    const btnRunFullOcr = document.getElementById('btn-run-full-ocr');
    const btnRunAiVision = document.getElementById('btn-run-ai-vision');
    const cropOcrStatus = document.getElementById('crop-ocr-status');
    const bulkPdfControls = document.getElementById('bulk-pdf-controls');
    const bulkPdfPageIndicator = document.getElementById('bulk-pdf-page-indicator');
    const bulkPdfTypeBadge = document.getElementById('bulk-pdf-type-badge');
    const btnPdfPrevPage = document.getElementById('btn-pdf-prev-page');
    const btnPdfNextPage = document.getElementById('btn-pdf-next-page');
    const btnPdfExtractAll = document.getElementById('btn-pdf-extract-all');
    const btnPdfAiScanAll = document.getElementById('btn-pdf-ai-scan-all');

    let currentPdfDoc = null;
    let currentPdfPageNum = 1;
    let totalPdfPages = 1;

    let parsedBulkStudents = [];
    let currentBulkCourse = '';
    let cropImg = null;
    let cropScaleRatio = 1;
    let cropBox = { x: 20, y: 20, width: 200, height: 200 };
    let isDraggingCrop = false;
    let cropDragStart = { x: 0, y: 0 };
    let cropBoxStart = { x: 0, y: 0, width: 0, height: 0 };
    let cropDragMode = 'move'; // 'move' or 'new'

    function sanitizeUsn(token) {
      if (!token) return '';
      let clean = token.replace(/[^0-9A-Za-z]/g, '').toUpperCase();
      if (clean.length === 10) {
        // If OCR confused leading '1' with 'I', 'l', '|', or '!'
        if (clean.charAt(0) === 'I' || clean.charAt(0) === 'L' || token.charAt(0) === '|' || token.charAt(0) === '!') {
          clean = '1' + clean.slice(1);
        }
        // Must start with 1, have letters and digits
        if (clean.charAt(0) === '1' && /[A-Z]/.test(clean) && /[0-9]/.test(clean)) {
          return clean;
        }
      }
      return '';
    }

    function cleanStudentName(rawName) {
      if (!rawName) return '';
      // Only keep alphabetic characters and spaces (no digits, no symbols)
      let name = rawName.replace(/[^A-Za-z ]/g, ' ');

      const stopWords = new Set([
        'SL', 'NO', 'SNO', 'USN', 'NAME', 'STUDENT', 'SIGN', 'SIGNATURE',
        'REMARKS', 'PRESENT', 'ABSENT', 'TOTAL', 'ATT', 'PERCENTAGE', 'PCT',
        'CSE', 'ISE', 'AIML', 'AIDS', 'ECE', 'EEE', 'MECH', 'CIVIL',
        'SECTION', 'SEC', 'SEM', 'SEMESTER', 'DEPT', 'DEPARTMENT', 'BATCH'
      ]);

      const rawWords = name.split(' ').map(w => w.trim()).filter(Boolean);
      const filteredWords = [];

      for (let w = 0; w < rawWords.length; w++) {
        const word = rawWords[w];
        const upper = word.toUpperCase();
        if (stopWords.has(upper)) continue;
        // Skip single lowercase noise chars like 'x'
        if (word.length === 1 && !/[A-Z]/.test(word)) continue;
        filteredWords.push(word);
      }

      // Strip trailing single letters like 'P', 'A', 'X', 'O'
      while (filteredWords.length > 1) {
        const last = filteredWords[filteredWords.length - 1].toUpperCase();
        if (last === 'P' || last === 'A' || last === 'X' || last === 'O') {
          filteredWords.pop();
        } else {
          break;
        }
      }

      // Title case capitalization
      return filteredWords.map(w => {
        if (w.length === 1) return w.toUpperCase();
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      }).join(' ').trim();
    }

    function parseBulkStudentText(rawText) {
      if (!rawText) return [];
      const lines = rawText.split(String.fromCharCode(10));
      const results = [];
      const seenUsns = new Set();

      for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        if (!line) continue;

        const lower = line.toLowerCase();
        if (lower.includes('name') && (lower.includes('usn') || lower.includes('roll') || lower.includes('sl'))) {
          continue;
        }

        let usn = '';
        let name = '';

        // If line has tab or pipe, check column by column
        if (line.includes(String.fromCharCode(9)) || line.includes('|')) {
          const sep = line.includes(String.fromCharCode(9)) ? String.fromCharCode(9) : '|';
          const cols = line.split(sep).map(c => c.trim()).filter(Boolean);
          let usnColIdx = -1;
          for (let c = 0; c < cols.length; c++) {
            const u = sanitizeUsn(cols[c]);
            if (u) {
              usn = u;
              usnColIdx = c;
              break;
            }
          }
          if (usn && usnColIdx !== -1) {
            if (cols[usnColIdx + 1]) {
              name = cleanStudentName(cols[usnColIdx + 1]);
            }
            if (!name && cols[usnColIdx - 1]) {
              name = cleanStudentName(cols[usnColIdx - 1]);
            }
          }
        }

        // Tokenized fallback
        if (!usn || !name) {
          const tokens = line.split(/[ \t,;:|]+/).map(t => t.trim()).filter(Boolean);
          let usnIdx = -1;
          for (let j = 0; j < tokens.length; j++) {
            const candidate = sanitizeUsn(tokens[j]);
            if (candidate) {
              usn = candidate;
              usnIdx = j;
              break;
            }
          }

          if (usn && usnIdx !== -1) {
            const afterTokens = tokens.slice(usnIdx + 1);
            const beforeTokens = tokens.slice(0, usnIdx);

            const nameAfter = cleanStudentName(afterTokens.join(' '));
            const nameBefore = cleanStudentName(beforeTokens.join(' '));

            if (nameAfter && nameAfter.length >= 2) {
              name = nameAfter;
            } else if (nameBefore && nameBefore.length >= 2) {
              name = nameBefore;
            }
          }
        }

        if (usn && name && !seenUsns.has(usn)) {
          seenUsns.add(usn);
          const isValidUsn = Boolean(usn.length === 10 && usn.charAt(0) === '1' && /^[0-9A-Z]{10}$/.test(usn));
          const isValidName = Boolean(name && /^[A-Za-z ]+$/.test(name) && name.length >= 2);

          results.push({
            student_id: usn,
            student_name: name,
            is_valid: isValidUsn && isValidName,
            error_reason: !isValidUsn ? 'USN must start with 1 & be 10 chars' : (!isValidName ? 'Name must be alphabetic' : '')
          });
        }
      }

      return results;
    }

    function renderBulkPreviewTable() {
      if (!bulkPreviewTbody) return;
      if (parsedBulkStudents.length === 0) {
        bulkPreviewTbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 24px; color: #94a3b8;">Paste text or scan an image above to preview parsed students.</td></tr>';
        bulkPreviewValidBadge.textContent = '0 Valid';
        bulkPreviewInvalidBadge.style.display = 'none';
        btnSubmitBulkImport.disabled = true;
        btnSubmitBulkImport.textContent = 'Import 0 Students';
        return;
      }

      let validCount = 0;
      let invalidCount = 0;
      let html = '';

      parsedBulkStudents.forEach((st, idx) => {
        const isValid = st.is_valid;
        if (isValid) validCount++; else invalidCount++;

        html += '<tr style="border-bottom: 1px solid #f1f5f9; background: ' + (isValid ? '#ffffff' : '#fff5f5') + ';">';
        html += '<td style="padding: 6px 10px; color: #64748b; font-size: 11px;">' + (idx + 1) + '</td>';
        html += '<td style="padding: 4px 8px;">' +
                  '<input type="text" class="bulk-preview-cell-input usn-input" value="' + escapeHtml(st.student_id) + '" data-idx="' + idx + '" data-field="student_id" placeholder="1BY24CS001" style="' + (!st.is_valid && st.error_reason.includes('USN') ? 'border-color: #fca5a5; background: #fff1f2;' : '') + '">' +
                '</td>';
        html += '<td style="padding: 4px 8px;">' +
                  '<input type="text" class="bulk-preview-cell-input" value="' + escapeHtml(st.student_name) + '" data-idx="' + idx + '" data-field="student_name" placeholder="Student Name" style="' + (!st.is_valid && st.error_reason.includes('Name') ? 'border-color: #fca5a5; background: #fff1f2;' : '') + '">' +
                '</td>';
        html += '<td style="padding: 6px 10px; text-align: center;">' +
                  (isValid ? '<span style="background: #ecfdf5; color: #059669; font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">Valid</span>' : '<span style="background: #fef2f2; color: #dc2626; font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px;" title="' + escapeHtml(st.error_reason) + '">' + escapeHtml(st.error_reason) + '</span>') +
                '</td>';
        html += '<td style="padding: 4px 6px; text-align: center; white-space: nowrap;">' +
                  '<button type="button" class="btn-shift-usn-down" data-idx="' + idx + '" title="Insert empty USN &amp; shift lower USNs down by 1 row" style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; border-radius: 4px; padding: 2px 5px; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 4px;">⬇</button>' +
                  '<button type="button" class="btn-shift-usn-up" data-idx="' + idx + '" title="Delete this USN &amp; shift lower USNs up by 1 row" style="background: #fffbeb; border: 1px solid #fde68a; color: #b45309; border-radius: 4px; padding: 2px 5px; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 4px;">⬆</button>' +
                  '<button type="button" class="btn-remove-bulk-row" data-idx="' + idx + '" title="Remove this student row" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 14px; line-height: 1; padding: 2px;">&times;</button>' +
                '</td>';
        html += '</tr>';
      });

      bulkPreviewTbody.innerHTML = html;
      bulkPreviewValidBadge.textContent = validCount + ' Valid';
      if (invalidCount > 0) {
        bulkPreviewInvalidBadge.textContent = invalidCount + ' Warning' + (invalidCount > 1 ? 's' : '');
        bulkPreviewInvalidBadge.style.display = 'inline-block';
      } else {
        bulkPreviewInvalidBadge.style.display = 'none';
      }

      btnSubmitBulkImport.disabled = validCount === 0;
      btnSubmitBulkImport.textContent = 'Import ' + validCount + ' Student' + (validCount === 1 ? '' : 's');
    }

    if (bulkPreviewTbody) {
      bulkPreviewTbody.addEventListener('input', (e) => {
        const input = e.target.closest('.bulk-preview-cell-input');
        if (!input) return;
        const idx = parseInt(input.dataset.idx, 10);
        const field = input.dataset.field;
        if (isNaN(idx) || !parsedBulkStudents[idx]) return;

        parsedBulkStudents[idx][field] = input.value.trim();
        if (field === 'student_id') parsedBulkStudents[idx].student_id = input.value.trim().toUpperCase();

        const usn = parsedBulkStudents[idx].student_id;
        const name = parsedBulkStudents[idx].student_name;
        const isValidUsn = Boolean(usn.length === 10 && /^[0-9A-Z]{10}$/.test(usn) && /[0-9]/.test(usn) && /[A-Z]/.test(usn));
        const isValidName = Boolean(name && name.length >= 2);
        parsedBulkStudents[idx].is_valid = isValidUsn && isValidName;
        parsedBulkStudents[idx].error_reason = !isValidUsn ? 'USN must be 10 alphanumeric chars' : (!isValidName ? 'Name required' : '');

        // Recalculate counts without resetting focus
        let vCount = 0;
        let iCount = 0;
        parsedBulkStudents.forEach(st => { if (st.is_valid) vCount++; else iCount++; });
        bulkPreviewValidBadge.textContent = vCount + ' Valid';
        if (iCount > 0) {
          bulkPreviewInvalidBadge.textContent = iCount + ' Warning' + (iCount > 1 ? 's' : '');
          bulkPreviewInvalidBadge.style.display = 'inline-block';
        } else {
          bulkPreviewInvalidBadge.style.display = 'none';
        }
        btnSubmitBulkImport.disabled = vCount === 0;
        btnSubmitBulkImport.textContent = 'Import ' + vCount + ' Student' + (vCount === 1 ? '' : 's');
      });

      bulkPreviewTbody.addEventListener('click', (e) => {
        const btnRemove = e.target.closest('.btn-remove-bulk-row');
        if (btnRemove) {
          const idx = parseInt(btnRemove.dataset.idx, 10);
          if (!isNaN(idx)) {
            parsedBulkStudents.splice(idx, 1);
            renderBulkPreviewTable();
          }
          return;
        }

        const btnDown = e.target.closest('.btn-shift-usn-down');
        if (btnDown) {
          const idx = parseInt(btnDown.dataset.idx, 10);
          if (!isNaN(idx)) {
            let prevUsn = '';
            for (let k = idx; k < parsedBulkStudents.length; k++) {
              const current = parsedBulkStudents[k].student_id;
              parsedBulkStudents[k].student_id = prevUsn;
              prevUsn = current;
              const u = parsedBulkStudents[k].student_id;
              const n = parsedBulkStudents[k].student_name;
              parsedBulkStudents[k].is_valid = Boolean(u && u.length === 10 && u.charAt(0) === '1' && n && n.length >= 2);
              parsedBulkStudents[k].error_reason = !u ? 'Missing USN' : (!u.startsWith('1') ? 'USN must start with 1' : (!n ? 'Missing Name' : ''));
            }
            if (prevUsn) {
              parsedBulkStudents.push({
                student_id: prevUsn,
                student_name: '',
                is_valid: false,
                error_reason: 'Missing Name'
              });
            }
            renderBulkPreviewTable();
          }
          return;
        }

        const btnUp = e.target.closest('.btn-shift-usn-up');
        if (btnUp) {
          const idx = parseInt(btnUp.dataset.idx, 10);
          if (!isNaN(idx)) {
            for (let k = idx; k < parsedBulkStudents.length - 1; k++) {
              parsedBulkStudents[k].student_id = parsedBulkStudents[k + 1].student_id;
              const u = parsedBulkStudents[k].student_id;
              const n = parsedBulkStudents[k].student_name;
              parsedBulkStudents[k].is_valid = Boolean(u && u.length === 10 && u.charAt(0) === '1' && n && n.length >= 2);
              parsedBulkStudents[k].error_reason = !u ? 'Missing USN' : (!u.startsWith('1') ? 'USN must start with 1' : (!n ? 'Missing Name' : ''));
            }
            parsedBulkStudents[parsedBulkStudents.length - 1].student_id = '';
            parsedBulkStudents[parsedBulkStudents.length - 1].is_valid = false;
            parsedBulkStudents[parsedBulkStudents.length - 1].error_reason = 'Missing USN';
            renderBulkPreviewTable();
          }
          return;
        }
      });
    }

    if (bulkPasteTextarea) {
      bulkPasteTextarea.addEventListener('input', () => {
        parsedBulkStudents = parseBulkStudentText(bulkPasteTextarea.value);
        renderBulkPreviewTable();
      });
    }

    if (btnBulkClear) {
      btnBulkClear.addEventListener('click', () => {
        if (bulkPasteTextarea) bulkPasteTextarea.value = '';
        parsedBulkStudents = [];
        renderBulkPreviewTable();
      });
    }

    // Tab switching
    if (tabBtnBulkPaste && tabBtnBulkCrop) {
      tabBtnBulkPaste.addEventListener('click', () => {
        tabBtnBulkPaste.classList.add('active');
        tabBtnBulkCrop.classList.remove('active');
        bulkTabContentPaste.style.display = 'block';
        bulkTabContentCrop.style.display = 'none';
      });

      tabBtnBulkCrop.addEventListener('click', () => {
        tabBtnBulkCrop.classList.add('active');
        tabBtnBulkPaste.classList.remove('active');
        bulkTabContentCrop.style.display = 'block';
        bulkTabContentPaste.style.display = 'none';
      });
    }

    // Modal open
    if (btnMatrixBulkImport) {
      btnMatrixBulkImport.addEventListener('click', () => {
        const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
        if (!selectedVal) {
          showToast('Please register and select a class first.', 'warning');
          return;
        }
        const parts = selectedVal.split(':::');
        currentBulkCourse = parts[0] || '';
        const currentSection = parts[1] || '';

        if (bulkImportTargetClass) {
          bulkImportTargetClass.textContent = currentBulkCourse;
        }
        if (bulkTargetSectionInput) {
          bulkTargetSectionInput.value = currentSection;
        }

        bulkImportError.style.display = 'none';
        if (bulkPasteTextarea) bulkPasteTextarea.value = '';
        parsedBulkStudents = [];
        renderBulkPreviewTable();

        // Default to paste tab
        if (tabBtnBulkPaste) tabBtnBulkPaste.click();

        modalMatrixBulkImport.style.display = 'flex';
      });
    }

    if (btnCloseBulkImportModal) btnCloseBulkImportModal.addEventListener('click', () => { modalMatrixBulkImport.style.display = 'none'; });
    if (btnCancelBulkImport) btnCancelBulkImport.addEventListener('click', () => { modalMatrixBulkImport.style.display = 'none'; });

    // Submit bulk import
    if (btnSubmitBulkImport) {
      btnSubmitBulkImport.addEventListener('click', async () => {
        const section = bulkTargetSectionInput ? bulkTargetSectionInput.value.trim() : '';
        if (!currentBulkCourse || !section) {
          bulkImportError.textContent = 'Course name and target section are required.';
          bulkImportError.style.display = 'block';
          return;
        }

        const validStudents = parsedBulkStudents.filter(st => st.is_valid).map(st => ({
          student_id: st.student_id,
          student_name: st.student_name
        }));

        if (validStudents.length === 0) {
          bulkImportError.textContent = 'No valid students to import. Please check for errors.';
          bulkImportError.style.display = 'block';
          return;
        }

        bulkImportError.style.display = 'none';
        const origBtnText = btnSubmitBulkImport.innerHTML;
        btnSubmitBulkImport.disabled = true;
        btnSubmitBulkImport.innerHTML = '<span>Importing ' + validStudents.length + ' students...</span>';

        try {
          const res = await fetch('/api/classes/students/bulk-add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              course_name: currentBulkCourse,
              section: section,
              students: validStudents
            })
          });
          const data = await res.json();
          if (data.success) {
            modalMatrixBulkImport.style.display = 'none';
            showToast(data.message || 'Successfully imported ' + validStudents.length + ' students!', 'success');
            await loadMatrixForCurrentPicker();
          } else {
            bulkImportError.textContent = data.error || 'Failed to bulk import students.';
            bulkImportError.style.display = 'block';
          }
        } catch (err) {
          bulkImportError.textContent = 'Network error while importing students.';
          bulkImportError.style.display = 'block';
        } finally {
          btnSubmitBulkImport.disabled = false;
          btnSubmitBulkImport.innerHTML = origBtnText;
        }
      });
    }

    // -------------------------------------------------------------------------
    // In-Browser Cropper & Offline OCR
    // -------------------------------------------------------------------------
    function drawCropCanvas() {
      if (!cropCanvas || !cropImg) return;
      const ctx = cropCanvas.getContext('2d');
      ctx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);

      // 1. Draw base image
      ctx.drawImage(cropImg, 0, 0, cropCanvas.width, cropCanvas.height);

      // 2. Draw dim overlay outside cropBox
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      // Top
      ctx.fillRect(0, 0, cropCanvas.width, cropBox.y);
      // Bottom
      ctx.fillRect(0, cropBox.y + cropBox.height, cropCanvas.width, cropCanvas.height - (cropBox.y + cropBox.height));
      // Left
      ctx.fillRect(0, cropBox.y, cropBox.x, cropBox.height);
      // Right
      ctx.fillRect(cropBox.x + cropBox.width, cropBox.y, cropCanvas.width - (cropBox.x + cropBox.width), cropBox.height);

      // 3. Draw crop box border
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(cropBox.x, cropBox.y, cropBox.width, cropBox.height);
      ctx.setLineDash([]);

      // 4. Draw corner handles
      const handleSize = 8;
      ctx.fillStyle = '#60a5fa';
      // Corners
      ctx.fillRect(cropBox.x - handleSize/2, cropBox.y - handleSize/2, handleSize, handleSize);
      ctx.fillRect(cropBox.x + cropBox.width - handleSize/2, cropBox.y - handleSize/2, handleSize, handleSize);
      ctx.fillRect(cropBox.x - handleSize/2, cropBox.y + cropBox.height - handleSize/2, handleSize, handleSize);
      ctx.fillRect(cropBox.x + cropBox.width - handleSize/2, cropBox.y + cropBox.height - handleSize/2, handleSize, handleSize);
    }

    function initCropperWithImage(img) {
      cropImg = img;
      const maxW = 620;
      const maxH = 420;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;

      cropScaleRatio = Math.min(1, maxW / w, maxH / h);
      cropCanvas.width = Math.round(w * cropScaleRatio);
      cropCanvas.height = Math.round(h * cropScaleRatio);

      // Initial crop box: middle 80%
      cropBox = {
        x: Math.round(cropCanvas.width * 0.1),
        y: Math.round(cropCanvas.height * 0.1),
        width: Math.round(cropCanvas.width * 0.8),
        height: Math.round(cropCanvas.height * 0.8)
      };

      bulkCropperWorkspace.style.display = 'block';
      drawCropCanvas();
    }

    if (bulkCropDropzone && bulkCropFile) {
      bulkCropDropzone.addEventListener('click', () => bulkCropFile.click());
      bulkCropDropzone.addEventListener('dragover', (e) => { e.preventDefault(); bulkCropDropzone.style.borderColor = '#2563eb'; });
      bulkCropDropzone.addEventListener('dragleave', () => { bulkCropDropzone.style.borderColor = '#cbd5e1'; });
      bulkCropDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        bulkCropDropzone.style.borderColor = '#cbd5e1';
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          loadCropFile(e.dataTransfer.files[0]);
        }
      });
      bulkCropFile.addEventListener('change', () => {
        if (bulkCropFile.files && bulkCropFile.files[0]) {
          loadCropFile(bulkCropFile.files[0]);
        }
      });
    }

    async function loadPdfJsScript() {
      if (window.pdfjsLib) return window.pdfjsLib;
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        s.onload = () => {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            resolve(window.pdfjsLib);
          } else {
            reject(new Error('pdfjsLib not defined after load'));
          }
        };
        s.onerror = () => reject(new Error('Failed to load PDF library.'));
        document.head.appendChild(s);
      });
    }

    async function extractTextFromPdfPage(page) {
      const textContent = await page.getTextContent();
      const items = textContent.items || [];
      if (items.length === 0) return '';

      const lineMap = new Map();
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const str = (it.str || '').trim();
        if (!str) continue;
        const y = Math.round(it.transform[5] / 4) * 4;
        const x = it.transform[4];
        if (!lineMap.has(y)) {
          lineMap.set(y, []);
        }
        lineMap.get(y).push({ x: x, str: str });
      }

      const sortedY = Array.from(lineMap.keys()).sort((a, b) => b - a);
      const lines = [];
      for (let y of sortedY) {
        const lineItems = lineMap.get(y);
        lineItems.sort((a, b) => a.x - b.x);
        lines.push(lineItems.map(it => it.str).join(String.fromCharCode(9)));
      }
      return lines.join(String.fromCharCode(10));
    }

    async function renderPdfPageToCanvas(pageNum) {
      if (!currentPdfDoc) return;
      currentPdfPageNum = pageNum;
      if (bulkPdfPageIndicator) {
        bulkPdfPageIndicator.textContent = 'Page ' + currentPdfPageNum + ' of ' + totalPdfPages;
      }
      if (btnPdfPrevPage) btnPdfPrevPage.disabled = currentPdfPageNum <= 1;
      if (btnPdfNextPage) btnPdfNextPage.disabled = currentPdfPageNum >= totalPdfPages;

      cropOcrStatus.textContent = 'Rendering PDF page ' + currentPdfPageNum + '...';
      try {
        const page = await currentPdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 });

        const renderCanvas = document.createElement('canvas');
        renderCanvas.width = viewport.width;
        renderCanvas.height = viewport.height;
        const ctx = renderCanvas.getContext('2d');

        await page.render({ canvasContext: ctx, viewport: viewport }).promise;

        const img = new Image();
        img.onload = () => {
          initCropperWithImage(img);
          cropOcrStatus.textContent = 'PDF Page ' + currentPdfPageNum + ' loaded. Ready to scan.';
        };
        img.src = renderCanvas.toDataURL('image/jpeg', 0.92);
      } catch (err) {
        console.error('Failed to render PDF page:', err);
        cropOcrStatus.textContent = 'Failed to render PDF page: ' + (err.message || String(err));
        showToast('Error rendering PDF page.', 'warning');
      }
    }

    async function extractAllPdfText() {
      if (!currentPdfDoc) return false;
      cropOcrStatus.textContent = 'Extracting digital text from all PDF pages...';
      try {
        let fullText = '';
        for (let p = 1; p <= totalPdfPages; p++) {
          const page = await currentPdfDoc.getPage(p);
          const pageText = await extractTextFromPdfPage(page);
          if (pageText) {
            fullText += pageText + String.fromCharCode(10);
          }
        }

        if (fullText.trim()) {
          const parsed = parseBulkStudentText(fullText);
          if (parsed.length > 0) {
            parsedBulkStudents = parsed;
            if (bulkPasteTextarea) bulkPasteTextarea.value = fullText;
            renderBulkPreviewTable();
            if (tabBtnBulkPaste) tabBtnBulkPaste.click();
            const validCount = parsed.filter(s => s.is_valid).length;
            showToast('Extracted ' + validCount + ' student(s) directly from digital PDF!', 'success');
            cropOcrStatus.textContent = 'Extracted ' + validCount + ' student(s) from digital PDF text.';
            return true;
          }
        }
        return false;
      } catch (err) {
        console.error('PDF text extraction error:', err);
        cropOcrStatus.textContent = 'Could not extract text: ' + (err.message || String(err));
        return false;
      }
    }

    async function scanAllPdfPagesWithAi() {
      if (!currentPdfDoc || isOcrRunning) return;
      isOcrRunning = true;
      if (btnRunAiVision) {
        btnRunAiVision.disabled = true;
        btnRunAiVision.innerHTML = '<span>⚡ Scanning All ' + totalPdfPages + ' Pages...</span>';
      }
      if (btnPdfAiScanAll) btnPdfAiScanAll.disabled = true;
      if (btnRunOcr) btnRunOcr.disabled = true;
      if (btnRunFullOcr) btnRunFullOcr.disabled = true;

      const allFoundStudents = [];
      const seenUsns = new Set();

      try {
        for (let p = 1; p <= totalPdfPages; p++) {
          cropOcrStatus.textContent = 'Scanning PDF Page ' + p + ' of ' + totalPdfPages + ' with AI...';

          const page = await currentPdfDoc.getPage(p);
          const viewport = page.getViewport({ scale: 2.0 });
          const renderCanvas = document.createElement('canvas');
          renderCanvas.width = viewport.width;
          renderCanvas.height = viewport.height;
          const ctx = renderCanvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport: viewport }).promise;

          let w = renderCanvas.width;
          let h = renderCanvas.height;
          const maxDim = 1600;
          let scale = 1;
          if (w > maxDim || h > maxDim) {
            scale = Math.min(maxDim / w, maxDim / h);
          }
          const sendCanvas = document.createElement('canvas');
          sendCanvas.width = Math.round(w * scale);
          sendCanvas.height = Math.round(h * scale);
          const sCtx = sendCanvas.getContext('2d');
          sCtx.drawImage(renderCanvas, 0, 0, sendCanvas.width, sendCanvas.height);

          const base64Data = sendCanvas.toDataURL('image/jpeg', 0.88);

          cropOcrStatus.textContent = 'Analyzing Page ' + p + ' of ' + totalPdfPages + ' with Cloudflare AI Vision...';

          let res = await fetch('/api/attendance/ai-scan-sheet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Data })
          });
          let data = await res.json();

          if (data.error && (data.error.includes('5016') || data.error.toLowerCase().includes('agree'))) {
            try {
              await fetch('/api/attendance/ai-agree');
              res = await fetch('/api/attendance/ai-scan-sheet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image: base64Data })
              });
              data = await res.json();
            } catch (e) {}
          }

          if (data.success && Array.isArray(data.students)) {
            for (let s = 0; s < data.students.length; s++) {
              const item = data.students[s];
              const u = (item.student_id || item.studentId || item.usn || item.USN || '').toString().trim();
              const n = (item.student_name || item.studentName || item.name || item.Name || '').toString().trim();
              if (u && seenUsns.has(u)) continue;
              if (u) seenUsns.add(u);

              const isValid = Boolean(u && u.length === 10 && u.charAt(0) === '1' && n && n.length >= 2);
              allFoundStudents.push({
                student_id: u,
                student_name: n,
                is_valid: isValid,
                error_reason: !u ? 'Missing USN' : (!u.startsWith('1') ? 'USN must start with 1' : (!n ? 'Missing Name' : ''))
              });
            }
          }
          cropOcrStatus.textContent = 'Page ' + p + ' of ' + totalPdfPages + ' scanned: ' + allFoundStudents.length + ' student(s) found so far.';
        }

        if (allFoundStudents.length > 0) {
          parsedBulkStudents = allFoundStudents;
          if (bulkPasteTextarea) {
            bulkPasteTextarea.value = allFoundStudents.map(s => s.student_id + String.fromCharCode(9) + s.student_name).join(String.fromCharCode(10));
          }
          renderBulkPreviewTable();
          if (tabBtnBulkPaste) tabBtnBulkPaste.click();
          showToast('AI Vision scanned all ' + totalPdfPages + ' pages! Found ' + allFoundStudents.length + ' students.', 'success');
          cropOcrStatus.textContent = 'All ' + totalPdfPages + ' pages scanned: ' + allFoundStudents.length + ' students total.';
        } else {
          cropOcrStatus.textContent = 'No students detected across the PDF pages.';
          showToast('Could not detect students across PDF pages. You can paste the text directly or crop columns.', 'warning');
        }
      } catch (err) {
        console.error('Multi-page AI scan error:', err);
        cropOcrStatus.textContent = 'Scan error: ' + (err.message || String(err));
        showToast('Error during multi-page scan: ' + (err.message || String(err)), 'warning');
      } finally {
        isOcrRunning = false;
        if (btnRunAiVision) {
          btnRunAiVision.disabled = false;
          btnRunAiVision.innerHTML = (currentPdfDoc && totalPdfPages > 1) ? '<span>⚡ AI Vision Scan (All ' + totalPdfPages + ' Pages)</span>' : '<span>⚡ AI Vision Scan (Private)</span>';
        }
        if (btnPdfAiScanAll) btnPdfAiScanAll.disabled = false;
        if (btnRunOcr) btnRunOcr.disabled = false;
        if (btnRunFullOcr) btnRunFullOcr.disabled = false;
      }
    }

    async function handlePdfFile(file) {
      cropOcrStatus.textContent = 'Loading PDF in local browser...';
      try {
        await loadPdfJsScript();
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        currentPdfDoc = pdfDoc;
        totalPdfPages = pdfDoc.numPages;
        currentPdfPageNum = 1;

        if (bulkPdfControls) bulkPdfControls.style.display = 'flex';
        if (bulkPdfTypeBadge) {
          bulkPdfTypeBadge.textContent = totalPdfPages + ' Page' + (totalPdfPages > 1 ? 's' : '') + ' PDF';
          bulkPdfTypeBadge.style.background = '#e0f2fe';
          bulkPdfTypeBadge.style.color = '#0369a1';
        }
        if (btnRunAiVision) {
          btnRunAiVision.innerHTML = totalPdfPages > 1 ? '<span>⚡ AI Vision Scan (All ' + totalPdfPages + ' Pages)</span>' : '<span>⚡ AI Vision Scan (Private)</span>';
        }

        // 1. Try instant digital text extraction first
        const foundDigital = await extractAllPdfText();

        // 2. Render Page 1 onto canvas so user can also view or crop if needed
        await renderPdfPageToCanvas(1);

        if (!foundDigital) {
          if (bulkPdfTypeBadge) {
            bulkPdfTypeBadge.textContent = 'Scanned PDF (' + totalPdfPages + ' Pages)';
            bulkPdfTypeBadge.style.background = '#fef3c7';
            bulkPdfTypeBadge.style.color = '#92400e';
          }
          showToast('Scanned PDF detected! Scanning all ' + totalPdfPages + ' page(s) with AI Vision...', 'info');
          await scanAllPdfPagesWithAi();
        }
      } catch (err) {
        console.error('Error handling PDF:', err);
        showToast('Could not load PDF file: ' + (err.message || String(err)), 'warning');
        cropOcrStatus.textContent = 'Failed to load PDF.';
      }
    }

    function loadCropFile(file) {
      if (!file) return;
      const isPdf = file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'));
      if (isPdf) {
        handlePdfFile(file);
        return;
      }
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image (PNG/JPG) or PDF file.', 'warning');
        return;
      }
      if (bulkPdfControls) bulkPdfControls.style.display = 'none';
      currentPdfDoc = null;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => initCropperWithImage(img);
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (btnResetCrop) {
      btnResetCrop.addEventListener('click', () => {
        if (!cropCanvas) return;
        cropBox = {
          x: Math.round(cropCanvas.width * 0.1),
          y: Math.round(cropCanvas.height * 0.1),
          width: Math.round(cropCanvas.width * 0.8),
          height: Math.round(cropCanvas.height * 0.8)
        };
        drawCropCanvas();
      });
    }

    if (cropCanvas) {
      function getCanvasPos(e) {
        const rect = cropCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
          x: Math.max(0, Math.min(cropCanvas.width, clientX - rect.left)),
          y: Math.max(0, Math.min(cropCanvas.height, clientY - rect.top))
        };
      }

      function handleDragStart(e) {
        if (!cropImg) return;
        const pos = getCanvasPos(e);
        if (pos.x >= cropBox.x && pos.x <= cropBox.x + cropBox.width &&
            pos.y >= cropBox.y && pos.y <= cropBox.y + cropBox.height) {
          cropDragMode = 'move';
          cropDragStart = pos;
          cropBoxStart = { ...cropBox };
        } else {
          cropDragMode = 'new';
          cropDragStart = pos;
          cropBox = { x: pos.x, y: pos.y, width: 10, height: 10 };
        }
        isDraggingCrop = true;
      }

      function handleDragMove(e) {
        if (!isDraggingCrop || !cropImg) return;
        e.preventDefault();
        const pos = getCanvasPos(e);

        if (cropDragMode === 'move') {
          const dx = pos.x - cropDragStart.x;
          const dy = pos.y - cropDragStart.y;
          cropBox.x = Math.max(0, Math.min(cropCanvas.width - cropBoxStart.width, cropBoxStart.x + dx));
          cropBox.y = Math.max(0, Math.min(cropCanvas.height - cropBoxStart.height, cropBoxStart.y + dy));
        } else {
          cropBox.x = Math.min(cropDragStart.x, pos.x);
          cropBox.y = Math.min(cropDragStart.y, pos.y);
          cropBox.width = Math.max(20, Math.abs(pos.x - cropDragStart.x));
          cropBox.height = Math.max(20, Math.abs(pos.y - cropDragStart.y));
        }
        drawCropCanvas();
      }

      function handleDragEnd() {
        isDraggingCrop = false;
        if (cropBox.width < 20) cropBox.width = 50;
        if (cropBox.height < 20) cropBox.height = 50;
        drawCropCanvas();
      }

      cropCanvas.addEventListener('mousedown', handleDragStart);
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);

      cropCanvas.addEventListener('touchstart', handleDragStart, { passive: false });
      window.addEventListener('touchmove', handleDragMove, { passive: false });
      window.addEventListener('touchend', handleDragEnd);
    }

    // Local in-browser OCR runner
    let isOcrRunning = false;
    async function loadTesseractScript() {
      if (window.Tesseract) return true;
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        s.onload = () => resolve(true);
        s.onerror = () => reject(new Error('Failed to load local OCR library.'));
        document.head.appendChild(s);
      });
    }

    async function executeLocalOcr(isFullImage = false) {
      if (!cropImg || isOcrRunning) return;

      let origX = 0, origY = 0;
      let origW = cropImg.naturalWidth || cropImg.width;
      let origH = cropImg.naturalHeight || cropImg.height;

      if (!isFullImage && cropBox) {
        origX = Math.round(cropBox.x / cropScaleRatio);
        origY = Math.round(cropBox.y / cropScaleRatio);
        origW = Math.round(cropBox.width / cropScaleRatio);
        origH = Math.round(cropBox.height / cropScaleRatio);
      }

      const offCanvas = document.createElement('canvas');
      offCanvas.width = origW;
      offCanvas.height = origH;
      const offCtx = offCanvas.getContext('2d');
      offCtx.drawImage(cropImg, origX, origY, origW, origH, 0, 0, origW, origH);

      // Contrast boost in local canvas
      try {
        const imgData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
          const v = gray > 140 ? 255 : 0;
          d[i] = v; d[i+1] = v; d[i+2] = v;
        }
        offCtx.putImageData(imgData, 0, 0);
      } catch (e) {}

      isOcrRunning = true;
      if (btnRunOcr) btnRunOcr.disabled = true;
      if (btnRunFullOcr) btnRunFullOcr.disabled = true;
      cropOcrStatus.textContent = 'Loading local OCR engine in browser...';

      try {
        await loadTesseractScript();
        cropOcrStatus.textContent = isFullImage ? 'Scanning entire sheet locally in browser...' : 'Reading cropped columns locally in browser...';

        const worker = await window.Tesseract.createWorker('eng', 1, {
          logger: m => {
            if (m.status === 'recognizing text') {
              const pct = Math.round((m.progress || 0) * 100);
              cropOcrStatus.textContent = 'Reading locally in browser: ' + pct + '%';
            }
          }
        });

        await worker.setParameters({
          tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .,|-'
        });

        const ret = await worker.recognize(offCanvas);
        await worker.terminate();

        const extractedText = (ret.data && ret.data.text) ? ret.data.text : '';
        cropOcrStatus.textContent = 'Local extraction complete!';

        if (bulkPasteTextarea) {
          bulkPasteTextarea.value = extractedText;
          parsedBulkStudents = parseBulkStudentText(extractedText);
          renderBulkPreviewTable();
        }

        if (tabBtnBulkPaste) tabBtnBulkPaste.click();
        const validCount = parsedBulkStudents.filter(s => s.is_valid).length;
        showToast('Extracted ' + validCount + ' student(s) locally! Please review the list.', 'success');
      } catch (err) {
        console.error('OCR Error:', err);
        cropOcrStatus.textContent = 'OCR Error: Could not read text locally.';
        showToast('Could not extract text automatically. You can copy & paste directly.', 'warning');
      } finally {
        isOcrRunning = false;
        if (btnRunOcr) btnRunOcr.disabled = false;
        if (btnRunFullOcr) btnRunFullOcr.disabled = false;
      }
    }

    if (btnRunOcr) {
      btnRunOcr.addEventListener('click', () => executeLocalOcr(false));
    }
    if (btnRunFullOcr) {
      btnRunFullOcr.addEventListener('click', () => executeLocalOcr(true));
    }

    async function executeAiVisionScan(forceCurrentPage = false) {
      if (isOcrRunning) return;
      if (!forceCurrentPage && currentPdfDoc && totalPdfPages > 1) {
        return scanAllPdfPagesWithAi();
      }
      if (!cropImg) return;

      let w = cropImg.naturalWidth || cropImg.width;
      let h = cropImg.naturalHeight || cropImg.height;
      const maxDim = 1600;
      let scale = 1;
      if (w > maxDim || h > maxDim) {
        scale = Math.min(maxDim / w, maxDim / h);
      }

      const sendCanvas = document.createElement('canvas');
      sendCanvas.width = Math.round(w * scale);
      sendCanvas.height = Math.round(h * scale);
      const sCtx = sendCanvas.getContext('2d');
      sCtx.drawImage(cropImg, 0, 0, sendCanvas.width, sendCanvas.height);

      const base64Data = sendCanvas.toDataURL('image/jpeg', 0.88);

      isOcrRunning = true;
      if (btnRunAiVision) {
        btnRunAiVision.disabled = true;
        btnRunAiVision.innerHTML = '<span>⚡ Analyzing with AI...</span>';
      }
      if (btnRunOcr) btnRunOcr.disabled = true;
      if (btnRunFullOcr) btnRunFullOcr.disabled = true;
      cropOcrStatus.textContent = 'Analyzing sheet with private Cloudflare Llama 3.2 Vision...';

      try {
        const res = await fetch('/api/attendance/ai-scan-sheet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Data })
        });
        const data = await res.json();

        if (data.success && Array.isArray(data.students) && data.students.length > 0) {
          parsedBulkStudents = data.students.map(s => {
            const u = (s.student_id || '').trim();
            const n = (s.student_name || '').trim();
            const isValid = Boolean(u && u.length === 10 && u.charAt(0) === '1' && n && n.length >= 2);
            return {
              student_id: u,
              student_name: n,
              is_valid: isValid,
              error_reason: !u ? 'Missing USN' : (!u.startsWith('1') ? 'USN must start with 1' : (!n ? 'Missing Name' : ''))
            };
          });

          if (bulkPasteTextarea) {
            bulkPasteTextarea.value = data.students.map(s => s.student_id + String.fromCharCode(9) + s.student_name).join(String.fromCharCode(10));
          }

          renderBulkPreviewTable();
          if (tabBtnBulkPaste) tabBtnBulkPaste.click();
          showToast('AI Vision extracted ' + data.students.length + ' students accurately! Please review before saving.', 'success');
          cropOcrStatus.textContent = 'Extraction complete: ' + data.students.length + ' students found.';
        } else {
          if (data.error && (data.error.includes('5016') || data.error.toLowerCase().includes('agree'))) {
            cropOcrStatus.textContent = 'Accepting Meta Llama license on your Cloudflare account...';
            try {
              const agreeRes = await fetch('/api/attendance/ai-agree');
              const agreeData = await agreeRes.json();
              if (agreeData.success) {
                showToast('Meta Llama license accepted! Retrying scan...', 'info');
                return executeAiVisionScan();
              }
            } catch (e) {}
          }
          cropOcrStatus.textContent = data.error || 'No students could be detected in this photo.';
          showToast(data.error || 'Could not detect students automatically. Try cropping or using basic scan.', 'warning');
        }
      } catch (err) {
        console.error('AI Scan Error:', err);
        cropOcrStatus.textContent = 'AI Scan Error: ' + (err.message || 'Network error');
        showToast('AI Scan failed. You can paste the text directly or try basic scan.', 'warning');
      } finally {
        isOcrRunning = false;
        if (btnRunAiVision) {
          btnRunAiVision.disabled = false;
          btnRunAiVision.innerHTML = '<span>⚡ AI Vision Scan (Private)</span>';
        }
        if (btnRunOcr) btnRunOcr.disabled = false;
        if (btnRunFullOcr) btnRunFullOcr.disabled = false;
      }
    }

    if (btnRunAiVision) {
      btnRunAiVision.addEventListener('click', executeAiVisionScan);
    }

    if (btnPdfPrevPage) {
      btnPdfPrevPage.addEventListener('click', () => {
        if (currentPdfDoc && currentPdfPageNum > 1) {
          renderPdfPageToCanvas(currentPdfPageNum - 1);
        }
      });
    }

    if (btnPdfNextPage) {
      btnPdfNextPage.addEventListener('click', () => {
        if (currentPdfDoc && currentPdfPageNum < totalPdfPages) {
          renderPdfPageToCanvas(currentPdfPageNum + 1);
        }
      });
    }

    if (btnPdfExtractAll) {
      btnPdfExtractAll.addEventListener('click', () => {
        if (currentPdfDoc) extractAllPdfText();
      });
    }

    if (btnPdfAiScanAll) {
      btnPdfAiScanAll.addEventListener('click', () => {
        if (currentPdfDoc) scanAllPdfPagesWithAi();
      });
    }

    // Student URL setup
    inputStudentUrl.value = window.location.origin + '/student';
    btnCopyStudentUrl.addEventListener('click', () => {
      navigator.clipboard.writeText(inputStudentUrl.value);
      btnCopyStudentUrl.textContent = 'Copied!';
      setTimeout(() => { btnCopyStudentUrl.textContent = 'Copy Link'; }, 1800);
    });

    // Preset Pills for Rotation
    document.querySelectorAll('.preset-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.preset-pill').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        inputRotationSeconds.value = btn.dataset.sec;
        if (typeof updateGracePreview === 'function') updateGracePreview();
      });
    });

    inputRotationSeconds.addEventListener('input', () => {
      const val = parseInt(inputRotationSeconds.value) || 5;
      document.querySelectorAll('.preset-pill').forEach(p => {
        p.classList.toggle('active', parseInt(p.dataset.sec) === val);
      });
      if (typeof updateGracePreview === 'function') updateGracePreview();
    });

    // Authentication & Route Management
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/check');
        const data = await res.json();
        if (data.authenticated) {
          if (data.username && profileUsernameDisplay) {
            profileUsernameDisplay.textContent = data.username;
          }
          await loadClasses();
          loadGracePeriodSetting();
          fetchActiveSession();
          handleCurrentRoute();
        } else {
          showLogin();
        }
      } catch (e) {
        showLogin();
      }
    }

    function handleCurrentRoute() {
      const hash = window.location.hash || '';
      if (hash === '#/devices' || hash === '#devices') {
        showStudentDevicesPage();
      } else if (hash === '#/ledger' || hash === '#ledger' || window.location.pathname.startsWith('/ledger')) {
        showAttendancePage();
      } else {
        showDashboard();
      }
    }

    window.addEventListener('hashchange', () => {
      handleCurrentRoute();
    });

    // Profile Dropdown Actions
    if (btnProfileAvatar) {
      btnProfileAvatar.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (profileDropdownMenu) {
          profileDropdownMenu.classList.toggle('show');
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (profileDropdownMenu && profileMenuContainer && !profileMenuContainer.contains(e.target)) {
        profileDropdownMenu.classList.remove('show');
      }
    });

    document.addEventListener('touchstart', (e) => {
      if (profileDropdownMenu && profileMenuContainer && !profileMenuContainer.contains(e.target)) {
        profileDropdownMenu.classList.remove('show');
      }
    }, { passive: true });

    btnMenuResetCreds.addEventListener('click', () => {
      profileDropdownMenu.classList.remove('show');
      credsError.style.display = 'none';
      formResetCreds.reset();
      modalCreds.style.display = 'flex';
    });

    btnMenuLogout.addEventListener('click', async () => {
      profileDropdownMenu.classList.remove('show');
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });

    function showLogin() {
      window.location.href = '/';
    }

    function showDashboard() {
      document.body.classList.remove('ledger-compact-mode');
      if (attendanceRecordsPage) attendanceRecordsPage.classList.remove('ledger-compact-mode');
      attendanceRecordsPage.style.display = 'none';
      if (studentDevicesPage) studentDevicesPage.style.display = 'none';
      dashboardContainer.style.display = 'block';
      topNavActions.style.display = 'flex';
      if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
      if (window.location.hash !== '#/live' && window.location.hash !== '') {
        history.replaceState(null, '', '#/live');
      }
    }

    function showAttendancePage() {
      document.body.classList.remove('ledger-compact-mode');
      if (attendanceRecordsPage) attendanceRecordsPage.classList.remove('ledger-compact-mode');
      dashboardContainer.style.display = 'none';
      if (studentDevicesPage) studentDevicesPage.style.display = 'none';
      attendanceRecordsPage.style.display = 'flex';
      topNavActions.style.display = 'flex';
      if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
      if (window.location.hash !== '#/ledger') {
        history.replaceState(null, '', '#/ledger');
      }
      loadAttendancePageData();
    }

    function showStudentDevicesPage() {
      document.body.classList.remove('ledger-compact-mode');
      if (attendanceRecordsPage) attendanceRecordsPage.classList.remove('ledger-compact-mode');
      dashboardContainer.style.display = 'none';
      attendanceRecordsPage.style.display = 'none';
      if (studentDevicesPage) studentDevicesPage.style.display = 'flex';
      topNavActions.style.display = 'flex';
      if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
      if (window.location.hash !== '#/devices') {
        history.replaceState(null, '', '#/devices');
      }
      loadStudentDevicesData();
    }

    // Registered Classes Management
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes');
        const data = await res.json();
        registeredClasses = data.classes || [];
        renderClassDropdown();
        renderClassModalList();
      } catch (e) {
        console.error('Error loading classes:', e);
      }
    }

    function renderClassDropdown() {
      selectClassDropdown.innerHTML = '';
      if (registeredClasses.length === 0) {
        selectClassDropdown.innerHTML = '<option value="">No classes registered. Go to Profile > Register Classes</option>';
        if (displayCourse) displayCourse.textContent = 'No Class Selected';
        if (displaySection) displaySection.textContent = 'Register classes in Profile > Register Classes';
        return;
      }
      registeredClasses.forEach((c, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = \`\${c.course_name} — \${c.section_name}\`;
        selectClassDropdown.appendChild(opt);
      });
      updateDisplayedCourseSection();
    }

    function renderClassModalList() {
      if (registeredClasses.length === 0) {
        classesListContainer.innerHTML = '<div style="color: #94a3b8; font-size: 12px; text-align: center; padding: 12px;">No registered classes yet. Add one above.</div>';
        return;
      }
      let html = '';
      registeredClasses.forEach(c => {
        html += '<div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 6px; border-bottom: 1px solid #f1f5f9; font-size: 13px;">' +
          '<div>' +
            '<strong>' + escapeHtml(c.course_name) + '</strong> ' +
            '<span style="color: #64748b; font-size: 12px;">(' + escapeHtml(c.section_name) + ')</span>' +
          '</div>' +
          '<span style="color: #059669; font-size: 11px; font-weight: 600; background: #ecfdf5; padding: 3px 8px; border-radius: 999px;">Registered</span>' +
        '</div>';
      });
      classesListContainer.innerHTML = html;
    }

    function updateDisplayedCourseSection() {
      const idx = selectClassDropdown.value;
      if (registeredClasses[idx]) {
        if (displayCourse) displayCourse.textContent = registeredClasses[idx].course_name;
        if (displaySection) displaySection.textContent = \`\${registeredClasses[idx].section_name} • Rotating OTP Security\`;
      } else {
        if (displayCourse) displayCourse.textContent = 'No Class Selected';
        if (displaySection) displaySection.textContent = 'Register classes in Profile > Register Classes';
      }
    }

    selectClassDropdown.addEventListener('change', updateDisplayedCourseSection);

    if (btnOpenClassesModal) btnOpenClassesModal.addEventListener('click', () => { modalClasses.style.display = 'flex'; });
    if (btnMenuManageClasses) {
      btnMenuManageClasses.addEventListener('click', () => {
        profileDropdownMenu.classList.remove('show');
        modalClasses.style.display = 'flex';
      });
    }
    if (btnCloseClassesModal) btnCloseClassesModal.addEventListener('click', () => { modalClasses.style.display = 'none'; });

    // -------------------------------------------------------------------------
    // Student Device Bindings Directory (Full Page View Controller)
    // -------------------------------------------------------------------------

    let allDevicesStudentList = [];

    if (btnTopStudentDevices) {
      btnTopStudentDevices.addEventListener('click', () => {
        showStudentDevicesPage();
      });
    }

    const btnMenuResetStudentDevice = document.getElementById('btn-menu-reset-student-device');
    if (btnMenuResetStudentDevice) {
      btnMenuResetStudentDevice.addEventListener('click', () => {
        if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
        showStudentDevicesPage();
      });
    }

    const btnMenuViewRecords = document.getElementById('btn-menu-view-records');
    if (btnMenuViewRecords) {
      btnMenuViewRecords.addEventListener('click', () => {
        if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
        showAttendancePage();
      });
    }

    if (btnBackFromDevices) {
      btnBackFromDevices.addEventListener('click', () => {
        showDashboard();
      });
    }

    if (btnRefreshDevices) {
      btnRefreshDevices.addEventListener('click', () => {
        loadStudentDevicesData();
      });
    }

    if (inputDevicesSearch) {
      inputDevicesSearch.addEventListener('input', () => {
        renderStudentDevicesTable();
      });
    }

    if (selectDevicesFilter) {
      selectDevicesFilter.addEventListener('change', () => {
        renderStudentDevicesTable();
      });
    }

    async function loadStudentDevicesData() {
      if (tbodyStudentDevices) {
        tbodyStudentDevices.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 36px; color: #64748b;">Loading student devices directory...</td></tr>';
      }
      if (devicesSummaryBadge) devicesSummaryBadge.textContent = 'Loading...';
      if (devicesEmptyState) devicesEmptyState.style.display = 'none';

      try {
        const res = await fetch('/api/attendance/students');
        const data = await res.json();
        if (data.success) {
          allDevicesStudentList = data.students || [];
          renderStudentDevicesTable();
        } else {
          if (tbodyStudentDevices) {
            tbodyStudentDevices.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 36px; color: #dc2626;">Error: ' + escapeHtml(data.error || 'Failed to load directory.') + '</td></tr>';
          }
          if (devicesSummaryBadge) devicesSummaryBadge.textContent = 'Failed to load';
        }
      } catch (err) {
        if (tbodyStudentDevices) {
          tbodyStudentDevices.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 36px; color: #dc2626;">Network error loading student devices.</td></tr>';
        }
        if (devicesSummaryBadge) devicesSummaryBadge.textContent = 'Network Error';
      }
    }

    function renderStudentDevicesTable() {
      if (!tbodyStudentDevices) return;

      const q = (inputDevicesSearch && inputDevicesSearch.value) ? inputDevicesSearch.value.trim().toLowerCase() : '';
      const filter = (selectDevicesFilter && selectDevicesFilter.value) ? selectDevicesFilter.value : 'all';

      let lockedCount = 0;
      let unboundCount = 0;
      allDevicesStudentList.forEach(s => {
        if (s.has_device_lock) lockedCount++;
        else unboundCount++;
      });

      if (devicesSummaryBadge) {
        devicesSummaryBadge.innerHTML = 'Total: <strong>' + allDevicesStudentList.length + '</strong> &bull; ' +
          '<span style="color: #dc2626; font-weight: 700;">🔒 Locked: ' + lockedCount + '</span> &bull; ' +
          '<span style="color: #059669; font-weight: 700;">🔓 Unbound: ' + unboundCount + '</span>';
      }

      const filtered = allDevicesStudentList.filter(s => {
        if (filter === 'locked' && !s.has_device_lock) return false;
        if (filter === 'unbound' && s.has_device_lock) return false;
        if (q) {
          const matchUsn = (s.student_id || '').toLowerCase().includes(q);
          const matchName = (s.student_name || '').toLowerCase().includes(q);
          const matchKey = (s.credential_id || '').toLowerCase().includes(q);
          const matchCourse = (s.course_name || '').toLowerCase().includes(q);
          const matchSection = (s.section || '').toLowerCase().includes(q);
          return matchUsn || matchName || matchKey || matchCourse || matchSection;
        }
        return true;
      });

      tbodyStudentDevices.innerHTML = '';
      if (filtered.length === 0) {
        if (devicesEmptyState) devicesEmptyState.style.display = 'block';
        return;
      }
      if (devicesEmptyState) devicesEmptyState.style.display = 'none';

      filtered.forEach(s => {
        const tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid #f1f5f9';
        tr.style.transition = 'background 0.15s ease';
        tr.onmouseenter = () => tr.style.background = '#f8fafc';
        tr.onmouseleave = () => tr.style.background = 'transparent';

        const lockedHtml = s.has_device_lock
          ? '<span style="display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 700; padding: 4px 9px; border-radius: 6px; background: #fef2f2; color: #dc2626; border: 1px solid #fecaca;">🔒 Phone Bound</span>'
          : '<span style="display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 700; padding: 4px 9px; border-radius: 6px; background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0;">🔓 Unbound</span>';

        let keyHtml = '<span style="color: #94a3b8; font-size: 12px; font-style: italic;">No key bound</span>';
        if (s.has_device_lock && s.credential_id) {
          const fullKey = s.credential_id;
          const shortKey = fullKey.length > 20 ? fullKey.substring(0, 8) + '...' + fullKey.substring(fullKey.length - 6) : fullKey;
          keyHtml = '<span style="display: inline-flex; align-items: center; gap: 6px; font-family: monospace; font-size: 11px; background: #f8fafc; border: 1px solid #e2e8f0; color: #334155; padding: 3px 8px; border-radius: 6px; max-width: 190px;" title="Full Credential Key ID: ' + escapeHtml(fullKey) + '">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2"><path d="M21 2l-2 2m-1.5 1.5L16 7l-2 2-2-2-4 4a6.5 6.5 0 1 0 8.5 8.5l4-4 2 2 1.5-1.5L21 2z"></path></svg>' +
            '<span>' + escapeHtml(shortKey) + '</span>' +
            '</span>';
        }

        const actionHtml = s.has_device_lock
          ? '<button type="button" class="pill-btn pill-btn-danger btn-device-reset" data-usn="' + escapeHtml(s.student_id) + '" data-name="' + escapeHtml(s.student_name) + '" style="padding: 6px 12px; font-size: 12px; height: auto;">Reset Device</button>'
          : '<button type="button" class="pill-btn pill-btn-outline" disabled style="padding: 6px 12px; font-size: 12px; height: auto; opacity: 0.45; cursor: default;">No Lock</button>';

        tr.innerHTML =
          '<td style="padding: 12px 18px; font-family: monospace; font-weight: 800; color: #0f172a; font-size: 13.5px;">' + escapeHtml(s.student_id) + '</td>' +
          '<td style="padding: 12px 18px; font-weight: 700; color: #1e293b;">' + escapeHtml(s.student_name) + '</td>' +
          '<td style="padding: 12px 18px;">' + keyHtml + '</td>' +
          '<td style="padding: 12px 18px;">' + lockedHtml + '</td>' +
          '<td style="padding: 12px 18px; text-align: right;">' + actionHtml + '</td>';

        const btnReset = tr.querySelector('.btn-device-reset');
        if (btnReset) {
          btnReset.addEventListener('click', async () => {
            const usn = s.student_id;
            const name = s.student_name;
            if (!confirm('Are you sure you want to release the device hardware binding for ' + name + ' (' + usn + ')?\\n\\nOnly this student will be able to bind a new phone on their next attendance scan.')) {
              return;
            }

            btnReset.disabled = true;
            btnReset.textContent = 'Resetting...';

            try {
              const res = await fetch('/api/attendance/student/reset-device', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id: usn })
              });
              const d = await res.json();
              if (d.success) {
                s.has_device_lock = 0;
                renderStudentDevicesTable();
                showToast('Device binding successfully reset for ' + name + ' (' + usn + ').', 'success');
              } else {
                showToast(d.error || 'Failed to reset device binding.', 'error');
                btnReset.disabled = false;
                btnReset.textContent = 'Reset Device';
              }
            } catch (err) {
              showToast('Network error resetting device binding.', 'error');
              btnReset.disabled = false;
              btnReset.textContent = 'Reset Device';
            }
          });
        }

        tbodyStudentDevices.appendChild(tr);
      });
    }

    formAddClass.addEventListener('submit', async (e) => {
      e.preventDefault();
      const course = newClassName.value.trim();
      const sec = newSectionName.value.trim();
      if (!course || !sec) return;

      const res = await fetch('/api/classes/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_name: course, section_name: sec })
      });
      const data = await res.json();
      if (data.success) {
        newClassName.value = '';
        newSectionName.value = '';
        await loadClasses();
        modalClasses.style.display = 'none';
        showToast('Class ' + course + ' (' + sec + ') registered successfully.', 'success');
      } else {
        showToast(data.error || 'Failed to register class.', 'error');
      }
    });

    // Reset Credentials Modal
    btnCloseCredsModal.addEventListener('click', () => { modalCreds.style.display = 'none'; });
    btnCancelCreds.addEventListener('click', () => { modalCreds.style.display = 'none'; });

    formResetCreds.addEventListener('submit', async (e) => {
      e.preventDefault();
      credsError.style.display = 'none';

      const curPass = credsCurrentPass.value.trim();
      const newU = credsNewUsername.value.trim();
      const newP = credsNewPass.value.trim();
      const confP = credsConfirmPass.value.trim();

      if (newP !== confP) {
        credsError.textContent = 'New passwords do not match.';
        credsError.style.display = 'block';
        return;
      }

      const res = await fetch('/api/auth/reset-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: curPass,
          new_username: newU,
          new_password: newP
        })
      });
      const data = await res.json();
      if (data.success) {
        if (profileUsernameDisplay) {
          profileUsernameDisplay.textContent = newU;
        }
        showToast('Credentials updated successfully. Use your new User ID on your next login.', 'success');
        modalCreds.style.display = 'none';
      } else {
        credsError.textContent = data.error || 'Failed to update credentials.';
        credsError.style.display = 'block';
      }
    });

    // QR Grace Period Buffer Management
    function updateGracePreview() {
      const sec = parseFloat(inputGraceSeconds ? inputGraceSeconds.value : 2) || 0;
      const rot = parseFloat(inputRotationSeconds ? inputRotationSeconds.value : 5) || 5;
      const total = (rot + sec).toFixed(1);
      if (gracePreviewText) {
        gracePreviewText.innerHTML = 'With ' + rot + 's rotation + ' + sec + 's buffer = <strong>' + total + 's</strong> total server validity per QR.';
      }
    }

    if (inputGraceSeconds) {
      inputGraceSeconds.addEventListener('input', () => {
        const val = parseFloat(inputGraceSeconds.value);
        gracePresetPills.forEach(pill => {
          pill.classList.toggle('active', parseFloat(pill.dataset.sec) === val);
        });
        updateGracePreview();
      });
    }

    gracePresetPills.forEach(pill => {
      pill.addEventListener('click', () => {
        gracePresetPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        if (inputGraceSeconds) inputGraceSeconds.value = pill.dataset.sec;
        updateGracePreview();
      });
    });

    async function loadGracePeriodSetting() {
      try {
        const res = await fetch('/api/attendance/settings/grace-period');
        const data = await res.json();
        if (data.success && data.grace_period_seconds !== undefined) {
          if (inputGraceSeconds) inputGraceSeconds.value = data.grace_period_seconds;
          gracePresetPills.forEach(pill => {
            pill.classList.toggle('active', parseFloat(pill.dataset.sec) === data.grace_period_seconds);
          });
          updateGracePreview();
        }
      } catch (e) {}
    }

    if (btnMenuQrGrace) {
      btnMenuQrGrace.addEventListener('click', () => {
        if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
        if (graceSaveStatus) graceSaveStatus.style.display = 'none';
        loadGracePeriodSetting();
        if (modalQrGrace) modalQrGrace.style.display = 'flex';
      });
    }

    if (btnCloseGraceModal) btnCloseGraceModal.addEventListener('click', () => { if (modalQrGrace) modalQrGrace.style.display = 'none'; });
    if (btnCancelGrace) btnCancelGrace.addEventListener('click', () => { if (modalQrGrace) modalQrGrace.style.display = 'none'; });
    if (modalQrGrace) {
      modalQrGrace.addEventListener('click', (e) => {
        if (e.target === modalQrGrace) modalQrGrace.style.display = 'none';
      });
    }

    if (btnSaveGrace) {
      btnSaveGrace.addEventListener('click', async () => {
        const val = Math.max(0, parseFloat(inputGraceSeconds.value) || 0);
        btnSaveGrace.disabled = true;
        btnSaveGrace.textContent = 'Saving...';
        try {
          const res = await fetch('/api/attendance/settings/grace-period', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ grace_period_seconds: val })
          });
          const data = await res.json();
          if (data.success) {
            graceSaveStatus.style.color = '#16a34a';
            graceSaveStatus.textContent = 'Grace buffer updated to ' + data.grace_period_seconds + 's successfully.';
            graceSaveStatus.style.display = 'block';
            setTimeout(() => {
              if (modalQrGrace) modalQrGrace.style.display = 'none';
            }, 900);
          } else {
            graceSaveStatus.style.color = '#dc2626';
            graceSaveStatus.textContent = data.error || 'Failed to update setting.';
            graceSaveStatus.style.display = 'block';
          }
        } catch (e) {
          graceSaveStatus.style.color = '#dc2626';
          graceSaveStatus.textContent = 'Network error saving setting.';
          graceSaveStatus.style.display = 'block';
        } finally {
          btnSaveGrace.disabled = false;
          btnSaveGrace.textContent = 'Save Grace Buffer';
        }
      });
    }

    // Session Management & Export Helper
    function updateExportButtonState() {
      if (!btnExportSession) return;
      const canExport = !!(activeSession || lastCompletedSessionId || (currentRoster && currentRoster.length > 0));
      btnExportSession.disabled = !canExport;
    }

    async function fetchActiveSession() {
      try {
        const res = await fetch('/api/attendance/session/active');
        const data = await res.json();
        if (data.active) {
          activeSession = data;
          lastCompletedSession = { ...data };
          lastCompletedSessionId = data.session_id;
          try {
            localStorage.setItem('last_attendance_session_id', data.session_id);
          } catch (e) {}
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
      if (statusBadge) statusBadge.className = 'status-badge active';
      if (statusText) statusText.textContent = 'Live Session Active';
      if (btnSessionLabel) btnSessionLabel.textContent = 'Session Running...';
      if (btnExportSession) btnExportSession.disabled = false;
      if (sessionConfigBox) sessionConfigBox.style.display = 'none';
      if (activeSessionActions) activeSessionActions.style.display = 'block';

      displayCourse.textContent = activeSession.course_name;
      displaySection.textContent = activeSession.section + ' • Rotating OTP Security';

      updateQr(activeSession.qr_svg);
      startCountdown(activeSession.expires_at, activeSession.rotation_interval);
      updateRoster(activeSession.roster || []);
    }

    function renderIdleSession() {
      if (statusBadge) statusBadge.className = 'status-badge inactive';
      if (statusText) statusText.textContent = 'No Active Session';
      if (btnSessionLabel) btnSessionLabel.textContent = 'Start Attendance Session';
      updateExportButtonState();
      if (sessionConfigBox) sessionConfigBox.style.display = 'block';
      if (activeSessionActions) activeSessionActions.style.display = 'none';

      if (lastCompletedSession) {
        if (displayCourse) displayCourse.textContent = lastCompletedSession.course_name;
        if (displaySection) displaySection.textContent = lastCompletedSession.section + ' • Session Completed (Roster Editable)';
      } else {
        updateDisplayedCourseSection();
      }

      qrContainer.innerHTML = '<div class="att-qr-placeholder">' +
        '<svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
          '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect>' +
          '<rect x="14" y="3" width="7" height="7" rx="1.5"></rect>' +
          '<rect x="14" y="14" width="7" height="7" rx="1.5"></rect>' +
          '<rect x="3" y="14" width="7" height="7" rx="1.5"></rect>' +
          '<circle cx="6.5" cy="6.5" r="1.5" fill="#94a3b8"></circle>' +
          '<circle cx="17.5" cy="6.5" r="1.5" fill="#94a3b8"></circle>' +
          '<circle cx="6.5" cy="17.5" r="1.5" fill="#94a3b8"></circle>' +
          '<line x1="10" y1="14" x2="10" y2="17"></line>' +
          '<line x1="14" y1="10" x2="17" y2="10"></line>' +
        '</svg>' +
        '<span>Click "Start Attendance Session" to project the live rotating QR code</span>' +
      '</div>';

      stopTimer();
      countdownDisplay.textContent = '--s';
      countdownProgress.style.width = '100%';
    }

    async function endCurrentSession() {
      if (!activeSession) return;
      const endingSessionId = activeSession.session_id;
      lastCompletedSession = { ...activeSession };
      lastCompletedSessionId = endingSessionId;
      try {
        localStorage.setItem('last_attendance_session_id', endingSessionId);
      } catch (e) {}

      let endData = null;
      try {
        const res = await fetch('/api/attendance/session/end', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: endingSessionId })
        });
        endData = await res.json();
      } catch (e) {
        console.error('Error ending session:', e);
      }
      activeSession = null;
      renderIdleSession();

      if (endData && endData.success) {
        showSessionSummaryModal(endData);
      }
    }

    function showSessionSummaryModal(data) {
      const modal = document.getElementById('modal-session-summary');
      const subtitle = document.getElementById('summary-modal-subtitle');
      const enrolledEl = document.getElementById('summary-total-enrolled');
      const presentEl = document.getElementById('summary-total-present');
      const presentPctEl = document.getElementById('summary-present-pct');
      const absentEl = document.getElementById('summary-total-absent');
      const absentPctEl = document.getElementById('summary-absent-pct');
      const btnDownload = document.getElementById('btn-summary-download-csv');

      if (subtitle) {
        subtitle.textContent = (data.course_name || 'Class Attendance') + (data.section ? (' • ' + data.section) : '');
      }

      const totalEnrolled = data.total_enrolled || data.total_present || 0;
      const totalPresent = data.total_present || 0;
      const totalAbsent = data.total_absent !== undefined ? data.total_absent : Math.max(0, totalEnrolled - totalPresent);
      const pct = totalEnrolled > 0 ? Math.round((totalPresent / totalEnrolled) * 100) : (totalPresent > 0 ? 100 : 0);
      const absentPct = totalEnrolled > 0 ? (100 - pct) : 0;

      if (enrolledEl) enrolledEl.textContent = totalEnrolled;
      if (presentEl) presentEl.textContent = totalPresent;
      if (presentPctEl) presentPctEl.textContent = pct + '%';
      if (absentEl) absentEl.textContent = totalAbsent;
      if (absentPctEl) absentPctEl.textContent = absentPct + '%';

      if (btnDownload) {
        btnDownload.onclick = () => {
          if (data.export_url) {
            window.location.href = data.export_url;
          } else if (data.session_id) {
            window.location.href = '/api/attendance/export?session_id=' + data.session_id;
          }
        };
      }

      if (modal) modal.style.display = 'flex';
    }

    const btnSummaryClose = document.getElementById('btn-summary-close');
    const modalSessionSummary = document.getElementById('modal-session-summary');
    if (btnSummaryClose && modalSessionSummary) {
      btnSummaryClose.addEventListener('click', () => {
        modalSessionSummary.style.display = 'none';
      });
    }

    if (modalSessionSummary) {
      modalSessionSummary.addEventListener('click', (e) => {
        if (e.target === modalSessionSummary) {
          modalSessionSummary.style.display = 'none';
        }
      });
    }

    if (btnSessionEnd) {
      btnSessionEnd.addEventListener('click', endCurrentSession);
    }

    function openAbortModal() {
      if (!activeSession) return;
      if (chkConfirmAbort) chkConfirmAbort.checked = false;
      if (btnConfirmAbort) {
        btnConfirmAbort.disabled = true;
        btnConfirmAbort.style.opacity = '0.45';
        btnConfirmAbort.style.cursor = 'not-allowed';
        btnConfirmAbort.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>Abort &amp; Discard</span>';
      }
      if (modalAbortSession) modalAbortSession.style.display = 'flex';
    }

    function closeAbortModal() {
      if (modalAbortSession) modalAbortSession.style.display = 'none';
      if (chkConfirmAbort) chkConfirmAbort.checked = false;
    }

    if (btnSessionAbort) {
      btnSessionAbort.addEventListener('click', openAbortModal);
    }

    if (chkConfirmAbort && btnConfirmAbort) {
      chkConfirmAbort.addEventListener('change', () => {
        const isChecked = chkConfirmAbort.checked;
        btnConfirmAbort.disabled = !isChecked;
        btnConfirmAbort.style.opacity = isChecked ? '1' : '0.45';
        btnConfirmAbort.style.cursor = isChecked ? 'pointer' : 'not-allowed';
      });
    }

    if (btnCancelAbort) {
      btnCancelAbort.addEventListener('click', closeAbortModal);
    }

    if (modalAbortSession) {
      modalAbortSession.addEventListener('click', (e) => {
        if (e.target === modalAbortSession) {
          closeAbortModal();
        }
      });
    }

    if (btnConfirmAbort) {
      btnConfirmAbort.addEventListener('click', async () => {
        if (btnConfirmAbort.disabled || !chkConfirmAbort.checked) return;
        const abortingSessionId = activeSession ? activeSession.session_id : null;

        btnConfirmAbort.disabled = true;
        btnConfirmAbort.style.opacity = '0.7';
        btnConfirmAbort.innerHTML = '<span>Aborting...</span>';

        try {
          const res = await fetch('/api/attendance/session/abort', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: abortingSessionId })
          });
          const data = await res.json();
          if (data && data.success) {
            closeAbortModal();
            activeSession = null;
            if (lastCompletedSessionId === abortingSessionId) {
              lastCompletedSessionId = null;
              try { localStorage.removeItem('last_attendance_session_id'); } catch (e) {}
            }
            renderIdleSession();
            showToast('Attendance session aborted and discarded.', 'info');
          } else {
            showToast((data && data.error) || 'Failed to abort session.', 'danger');
            btnConfirmAbort.disabled = false;
            btnConfirmAbort.style.opacity = '1';
            btnConfirmAbort.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>Abort &amp; Discard</span>';
          }
        } catch (err) {
          console.error('Error aborting session:', err);
          showToast('Network error while aborting session.', 'danger');
          btnConfirmAbort.disabled = false;
          btnConfirmAbort.style.opacity = '1';
          btnConfirmAbort.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg><span>Abort &amp; Discard</span>';
        }
      });
    }

    let isStartingSession = false;
    btnSessionToggle.addEventListener('click', async () => {
      if (isStartingSession || btnSessionToggle.disabled) return;
      if (activeSession) {
        await endCurrentSession();
      } else {
        // Start Session with selected class & rotation
        const idx = selectClassDropdown.value;
        if (!registeredClasses || !registeredClasses[idx]) {
          showToast('No class registered or selected. Please register a class first via Profile > Register Classes.', 'warning');
          return;
        }

        const course = registeredClasses[idx].course_name;
        const section = registeredClasses[idx].section_name;
        const rotationInterval = Math.max(2, parseInt(inputRotationSeconds.value) || 5);

        isStartingSession = true;
        btnSessionToggle.disabled = true;
        if (btnSessionLabel) btnSessionLabel.textContent = 'Starting Session...';

        try {
          const res = await fetch('/api/attendance/session/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              course_name: course,
              section: section,
              rotation_interval: rotationInterval
            })
          });
          const data = await res.json();
          if (data.success) {
            activeSession = data;
            lastCompletedSessionId = data.session_id;
            try {
              localStorage.setItem('last_attendance_session_id', data.session_id);
            } catch (e) {}
            renderActiveSession();
          } else {
            showToast((data && data.error) || 'Failed to start attendance session.', 'error');
            if (btnSessionLabel) btnSessionLabel.textContent = 'Start Attendance Session';
          }
        } catch (err) {
          console.error('Error starting session:', err);
          showToast('Network error starting attendance session.', 'error');
          if (btnSessionLabel) btnSessionLabel.textContent = 'Start Attendance Session';
        } finally {
          isStartingSession = false;
          btnSessionToggle.disabled = false;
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
      const interval = intervalSec || 5;

      function tick() {
        const nowSec = Date.now() / 1000;
        const remaining = Math.max(0, (expiresAtEpoch - nowSec));
        countdownDisplay.textContent = Math.ceil(remaining) + 's';
        projCountdown.textContent = \`Rotating in \${Math.ceil(remaining)}s...\`;

        const pct = Math.min(100, Math.max(0, (remaining / interval) * 100));
        countdownProgress.style.width = pct + '%';

        if (remaining <= 0) {
          autoRotate();
        }
      }

      tick();
      rotationTimer = setInterval(tick, 500);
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
          if (data.roster) {
            updateRoster(data.roster);
          }
        }
      } catch (e) {
        console.error('Error auto-rotating:', e);
      }
    }

    // Live Roster Management & Cross-checking
    function updateRoster(records) {
      currentRoster = records || [];
      const presentCount = (activeSession && typeof activeSession.present_count === 'number')
        ? activeSession.present_count
        : currentRoster.filter(r => r.status !== 'absent').length;
      const enrolledCount = (activeSession && typeof activeSession.enrolled_count === 'number')
        ? activeSession.enrolled_count
        : currentRoster.length;
      const absentCount = (activeSession && typeof activeSession.absent_count === 'number')
        ? activeSession.absent_count
        : Math.max(0, enrolledCount - presentCount);

      if (enrolledCount > 0) {
        rosterCounter.innerHTML = '<span style="color:#059669; font-weight:700;">' + presentCount + ' Present</span> / <span style="color:#dc2626; font-weight:700;">' + absentCount + ' Absent</span> <span style="color:#64748b; font-weight:normal;">(' + enrolledCount + ' Enrolled)</span>';
      } else {
        rosterCounter.textContent = presentCount + ' Present';
      }
      renderRosterTable(currentRoster);
      updateExportButtonState();
    }

    function renderRosterTable(records) {
      const q = inputSearchRoster.value.trim().toLowerCase();
      const filtered = q
        ? records.filter(r => (r.student_id && r.student_id.toLowerCase().includes(q)) || (r.student_name && r.student_name.toLowerCase().includes(q)))
        : records;

      if (filtered.length === 0) {
        rosterTbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 24px;">' +
          (records.length === 0 ? 'No students enrolled or checked in yet. Start a session to record attendance.' : 'No students match your cross-check filter.') +
        '</td></tr>';
        return;
      }

      let html = '';
      let shownQrDivider = false;
      filtered.forEach((r, idx) => {
        const isAbsent = r.status === 'absent';
        const isQrScan = !isAbsent && !r.is_manual;

        if (isQrScan && !shownQrDivider && !q) {
          shownQrDivider = true;
          html += '<tr style="background: #f1f5f9; border-top: 2px solid #cbd5e1; border-bottom: 2px solid #cbd5e1;">' +
            '<td colspan="5" style="padding: 7px 12px; font-size: 11.5px; font-weight: 700; color: #1e40af; letter-spacing: 0.3px;">' +
              '📱 Students Who Scanned for Attendance (Bottom)' +
            '</td>' +
          '</tr>';
        }

        html += '<tr style="' + (isAbsent ? 'background: #fffdfd;' : '') + '">' +
          '<td style="color: ' + (isAbsent ? '#dc2626; font-weight: 700;' : '#64748b;') + '">' + (idx + 1) + '</td>' +
          '<td class="usn-cell" style="font-family: monospace; font-weight: 700; color: #0f172a;">' + escapeHtml(r.student_id) + '</td>' +
          '<td class="name-cell" style="font-weight: 600; color: #1e293b;">' + escapeHtml(r.student_name) + '</td>' +
          '<td>' +
            (isAbsent
              ? '<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 11.5px; display: inline-flex; align-items: center; gap: 4px;">⏳ Absent</span>'
              : (r.is_manual
                  ? '<div style="display: flex; align-items: center; gap: 6px;"><span style="background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 11.5px;" title="Manually marked by lecturer">✅ Present (Manual)</span><span style="color: #64748b; font-size: 12px;">' + escapeHtml(r.checked_in_at || '') + '</span></div>'
                  : '<div style="display: flex; align-items: center; gap: 6px;"><span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 2px 8px; border-radius: 6px; font-weight: 700; font-size: 11.5px;" title="Scanned via mobile QR">📱 Scanned QR</span><span style="color: #64748b; font-size: 12px;">' + escapeHtml(r.checked_in_at || '') + '</span></div>'
                )
            ) +
          '</td>' +
          '<td>' +
            (isAbsent
              ? '<div style="display: flex; gap: 6px; align-items: center;">' +
                  '<button type="button" class="btn-quick-mark-present" data-usn="' + escapeHtml(r.student_id) + '" data-name="' + encodeURIComponent(r.student_name) + '" title="Mark Present for this session" style="background: #059669; color: #ffffff; border: none; padding: 4px 9px; font-size: 11.5px; font-weight: 600; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;">' +
                    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>' +
                    '<span>Mark Present</span>' +
                  '</button>' +
                  '<button type="button" class="btn-edit-sm btn-edit-student" data-usn="' + escapeHtml(r.student_id) + '" data-name="' + encodeURIComponent(r.student_name) + '">Edit</button>' +
                '</div>'
              : '<div style="display: flex; gap: 6px; align-items: center;">' +
                  '<button type="button" class="btn-quick-unmark-present" data-usn="' + escapeHtml(r.student_id) + '" data-name="' + encodeURIComponent(r.student_name) + '" title="Unmark Present (Set as Absent)" style="background: #fff1f2; color: #e11d48; border: 1px solid #fecdd3; padding: 4px 9px; font-size: 11.5px; font-weight: 600; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;">' +
                    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
                    '<span>Unmark</span>' +
                  '</button>' +
                  '<button type="button" class="btn-edit-sm btn-edit-student" data-usn="' + escapeHtml(r.student_id) + '" data-name="' + encodeURIComponent(r.student_name) + '">Edit</button>' +
                '</div>'
            ) +
          '</td>' +
        '</tr>';
      });
      rosterTbody.innerHTML = html;
    }

    if (rosterTbody) {
      rosterTbody.addEventListener('click', async (e) => {
        // 1. Mark Present
        const markBtn = e.target.closest('.btn-quick-mark-present');
        if (markBtn) {
          const usn = markBtn.dataset.usn;
          const name = decodeURIComponent(markBtn.dataset.name || '');
          const targetSessionId = getTargetSessionId();
          if (!targetSessionId) {
            showToast('No active or recent session found.', 'warning');
            return;
          }

          markBtn.disabled = true;
          markBtn.innerHTML = '<span>Marking...</span>';

          try {
            const res = await fetch('/api/attendance/manual-checkin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                session_id: targetSessionId,
                student_id: usn,
                student_name: name
              })
            });
            const data = await res.json();
            if (data.success) {
              showToast('Student ' + usn + ' marked present.', 'success');
              const item = currentRoster.find(x => x.student_id === usn);
              if (item) {
                item.status = 'present';
                item.checked_in_at = 'Manual Entry';
              }
              updateRoster(currentRoster);
              if (activeSession) await fetchActiveSession();
            } else {
              showToast(data.error || 'Failed to record attendance.', 'error');
              markBtn.disabled = false;
              markBtn.innerHTML = '<span>Mark Present</span>';
            }
          } catch (err) {
            showToast('Network error while marking present.', 'error');
            markBtn.disabled = false;
            markBtn.innerHTML = '<span>Mark Present</span>';
          }
          return;
        }

        // 2. Unmark Present
        const unmarkBtn = e.target.closest('.btn-quick-unmark-present');
        if (unmarkBtn) {
          const usn = unmarkBtn.dataset.usn;
          const targetSessionId = getTargetSessionId();
          if (!targetSessionId) {
            showToast('No active or recent session found.', 'warning');
            return;
          }

          unmarkBtn.disabled = true;
          unmarkBtn.innerHTML = '<span>Unmarking...</span>';

          try {
            const res = await fetch('/api/attendance/matrix/toggle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                session_id: targetSessionId,
                student_id: usn,
                action: 'A'
              })
            });
            const data = await res.json();
            if (data.success) {
              showToast('Student ' + usn + ' unmarked (set as absent).', 'info');
              const item = currentRoster.find(x => x.student_id === usn);
              if (item) {
                item.status = 'absent';
                item.is_manual = false;
                item.checked_in_at = null;
              }
              updateRoster(currentRoster);
              if (activeSession) await fetchActiveSession();
            } else {
              showToast(data.error || 'Failed to unmark attendance.', 'error');
              unmarkBtn.disabled = false;
              unmarkBtn.innerHTML = '<span>Unmark</span>';
            }
          } catch (err) {
            showToast('Network error while unmarking attendance.', 'error');
            unmarkBtn.disabled = false;
            unmarkBtn.innerHTML = '<span>Unmark</span>';
          }
          return;
        }

        // 3. Edit Student Details
        const btn = e.target.closest('.btn-edit-student');
        if (!btn) return;
        openEditStudent(btn.dataset.usn, btn.dataset.name);
      });
    }

    inputSearchRoster.addEventListener('input', () => {
      renderRosterTable(currentRoster);
    });

    // Edit Student USN & Name Modal
    window.openEditStudent = function(usn, nameEncoded) {
      editOldUsn.value = usn;
      editStudentUsn.value = usn;
      editStudentName.value = decodeURIComponent(nameEncoded);
      modalEditStudent.style.display = 'flex';
      editStudentName.focus();
    };

    function closeEditModal() {
      modalEditStudent.style.display = 'none';
    }

    btnCloseEditModal.addEventListener('click', closeEditModal);
    btnCancelEditStudent.addEventListener('click', closeEditModal);

    btnSaveEditStudent.addEventListener('click', async () => {
      const oldUsn = editOldUsn.value.trim().toUpperCase();
      const newUsn = editStudentUsn.value.trim().toUpperCase();
      const newName = editStudentName.value.trim();

      if (!newUsn || !newName) {
        showToast('Both USN and Student Name are required.', 'warning');
        return;
      }

      if (newUsn.length !== 10 || !/^[0-9A-Z]{10}$/.test(newUsn) || !/[0-9]/.test(newUsn) || !/[A-Z]/.test(newUsn)) {
        showToast('Student USN must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).', 'warning');
        return;
      }

      let course = '';
      let section = '';
      if (matrixClassPicker && matrixClassPicker.value) {
        const parts = matrixClassPicker.value.split(':::');
        course = parts[0] || '';
        section = parts[1] || '';
      } else if (activeSession) {
        course = activeSession.course_name;
        section = activeSession.section;
      } else if (lastCompletedSession) {
        course = lastCompletedSession.course_name;
        section = lastCompletedSession.section;
      } else {
        const idx = selectClassDropdown ? selectClassDropdown.value : null;
        if (registeredClasses && registeredClasses[idx]) {
          course = registeredClasses[idx].course_name;
          section = registeredClasses[idx].section_name;
        }
      }

      if (!course || !section) {
        showToast('Please select a valid class first.', 'warning');
        return;
      }

      try {
        const res = await fetch('/api/attendance/student/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            course_name: course,
            section: section,
            old_student_id: oldUsn,
            new_student_id: newUsn,
            new_name: newName
          })
        });
        const data = await res.json();
        if (data.success) {
          closeEditModal();
          // Update local roster
          currentRoster.forEach(r => {
            if (r.student_id === oldUsn) {
              r.student_id = newUsn;
              r.student_name = newName;
            }
          });
          renderRosterTable(currentRoster);
          if (typeof loadMatrixForCurrentPicker === 'function') {
            await loadMatrixForCurrentPicker();
          }
          showToast('Student ' + newUsn + ' details updated.', 'success');
        } else {
          showToast(data.error || 'Failed to update student details.', 'error');
        }
      } catch (err) {
        showToast('Network error while updating student.', 'error');
      }
    });

    if (btnResetStudentDevice) {
      btnResetStudentDevice.addEventListener('click', async () => {
        const usn = editOldUsn.value.trim().toUpperCase();
        if (!usn) return;
        btnResetStudentDevice.disabled = true;
        btnResetStudentDevice.textContent = 'Resetting binding...';
        try {
          const res = await fetch('/api/attendance/student/reset-device', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: usn })
          });
          const d = await res.json();
          if (d.success) {
            showToast('Device binding reset for ' + usn + '. Student may now register new phone.', 'success');
            closeEditModal();
          } else {
            showToast(d.error || 'Failed to reset device binding.', 'error');
          }
        } catch (e) {
          showToast('Network error while resetting device binding.', 'error');
        } finally {
          btnResetStudentDevice.disabled = false;
          btnResetStudentDevice.textContent = 'Reset Device Hardware Binding';
        }
      });
    }

    // Attendance Records Page Logic
    let matrixAllClasses = [];

    btnTopViewRecords.addEventListener('click', () => {
      showAttendancePage();
    });

    btnBackToDashboard.addEventListener('click', () => {
      showDashboard();
    });

    // Brand click returns to dashboard when signed in
    const brandWrap = document.querySelector('.brand-wrap');
    if (brandWrap) {
      brandWrap.style.cursor = 'pointer';
      brandWrap.addEventListener('click', () => {
        if (loginContainer.style.display === 'none') {
          showDashboard();
        }
      });
    }

    async function loadAttendancePageData() {
      matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #64748b;">Loading class attendance records...</div>';
      try {
        const res = await fetch('/api/attendance/classes');
        if (!res.ok) throw new Error('API returned status ' + res.status);
        const data = await res.json();
        matrixAllClasses = data.classes || [];

        // Populate class picker dropdown
        matrixClassPicker.innerHTML = '';
        if (matrixAllClasses.length === 0) {
          if (registeredClasses && registeredClasses.length > 0) {
            registeredClasses.forEach(c => {
              const opt = document.createElement('option');
              opt.value = c.course_name + ':::' + c.section_name;
              opt.textContent = c.course_name + ' — ' + c.section_name + ' (No sessions yet)';
              matrixClassPicker.appendChild(opt);
            });
          } else {
            matrixClassPicker.innerHTML = '<option value="">No classes registered</option>';
          }
        } else {
          matrixAllClasses.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.course_name + ':::' + c.section;
            const countInfo = c.total_sessions ? '(' + c.total_sessions + ' session' + (c.total_sessions > 1 ? 's' : '') + ')' : '(No sessions yet)';
            opt.textContent = c.course_name + ' — ' + c.section + ' ' + countInfo;
            matrixClassPicker.appendChild(opt);
          });
        }

        // Pre-select current class if active, otherwise keep first option
        let targetCourse = activeSession ? activeSession.course_name : (registeredClasses && registeredClasses[selectClassDropdown.value] && registeredClasses[selectClassDropdown.value].course_name);
        let targetSection = activeSession ? activeSession.section : (registeredClasses && registeredClasses[selectClassDropdown.value] && registeredClasses[selectClassDropdown.value].section_name);
        if (targetCourse && targetSection) {
          const targetVal = targetCourse + ':::' + targetSection;
          for (let i = 0; i < matrixClassPicker.options.length; i++) {
            if (matrixClassPicker.options[i].value === targetVal) {
              matrixClassPicker.selectedIndex = i;
              break;
            }
          }
        }

        await loadMatrixForCurrentPicker();
      } catch (err) {
        console.error('Error loading attendance records:', err);
        matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #dc2626; font-weight: 600;">' +
          'Unable to load attendance records. <br><span style="font-size: 13px; font-weight: normal; color: #64748b;">(' + (err.message || 'Network error') + ')</span>' +
          '<div style="margin-top: 14px;"><button class="pill-btn pill-btn-outline" onclick="loadAttendancePageData()">Try Again</button></div>' +
        '</div>';
      }
    }

    window.loadAttendancePageData = loadAttendancePageData;

    matrixClassPicker.addEventListener('change', async () => {
      await loadMatrixForCurrentPicker();
    });

    async function loadMatrixForCurrentPicker() {
      const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
      if (!selectedVal) {
        if (matrixPageTitle) matrixPageTitle.textContent = 'Attendance Ledger';
        if (matrixPageSubtitle) matrixPageSubtitle.textContent = 'No classes registered yet. Register a class via Profile > Register Classes.';
        matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #64748b;">No classes registered yet.<br><span style="font-size: 13px;">Use <strong>Profile &gt; Register Classes</strong> to create a class.</span></div>';
        return;
      }
      const parts = selectedVal.split(':::');
      const course = parts[0] || '';
      const section = parts[1] || '';

      if (matrixPageTitle) matrixPageTitle.textContent = 'Attendance Ledger: ' + course;
      if (matrixPageSubtitle) matrixPageSubtitle.textContent = 'Section: ' + section + ' • Attendance records across all sessions';
      matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #64748b;">Loading attendance matrix...</div>';

      try {
        const res = await fetch('/api/attendance/matrix/data?course_name=' + encodeURIComponent(course) + '&section=' + encodeURIComponent(section));
        if (!res.ok) throw new Error('API returned status ' + res.status);
        const data = await res.json();
        matrixDataCache = data;
        renderMatrixSheet(data);
      } catch (e) {
        console.error('Error loading matrix data:', e);
        matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #dc2626;">' +
          'Error loading matrix data. <br><span style="font-size: 13px; color: #64748b;">(' + (e.message || 'Network error') + ')</span>' +
        '</div>';
      }
    }

    function formatShortClassDate(dateStr) {
      if (!dateStr) return '';
      if (dateStr.includes('/')) {
        const parts = dateStr.split(/,\s*/);
        const dParts = parts[0].split('/');
        const tParts = (parts[1] || '').replace(/\s*IST/i, '').trim().split(':');
        if (dParts.length === 3 && tParts.length >= 2) {
          let h = parseInt(tParts[0], 10);
          const m = tParts[1].slice(0, 2);
          const isExplicitAmPm = /pm/i.test(parts[1]) ? 'PM' : (/am/i.test(parts[1]) ? 'AM' : null);
          let ampm = isExplicitAmPm || (h >= 12 ? 'PM' : 'AM');
          if (!isExplicitAmPm) {
            h = h % 12 || 12;
          }
          const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          const monthIdx = parseInt(dParts[1], 10) - 1;
          const monthName = months[monthIdx] || dParts[1];
          return parseInt(dParts[0], 10) + ' ' + monthName + ', ' + h + ':' + m + ' ' + ampm;
        }
      }
      return dateStr;
    }

    function renderMatrixSheet(data) {
      if (!data || !data.students || data.students.length === 0) {
        matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 60px 20px; color: #64748b;">' +
          '<div style="font-size: 32px; margin-bottom: 8px;">📋</div>' +
          '<div style="font-weight: 700; font-size: 15px; color: #334155;">No attendance records found for this class yet.</div>' +
          '<div style="font-size: 13px; color: #64748b; margin-top: 4px;">Once students check in during an attendance session, their USN, canonical name, and attendance ledger will appear here.</div>' +
        '</div>';
        return;
      }

      const q = (matrixSearchInput && matrixSearchInput.value) ? matrixSearchInput.value.trim().toLowerCase() : '';

      const filteredStudents = data.students.filter(st => {
        return !q || (st.student_id && st.student_id.toLowerCase().includes(q)) || (st.student_name && st.student_name.toLowerCase().includes(q));
      });

      if (filteredStudents.length === 0) {
        matrixSheetContainer.innerHTML = '<div style="text-align: center; padding: 40px; color: #64748b;">No students match the current search filter.</div>';
        return;
      }

      let tableHtml = '<div class="matrix-table-wrap"><table class="matrix-table"><thead><tr>';
      tableHtml += '<th class="sticky-col-0" style="text-align: center; min-width: 44px; width: 44px;">#</th>';
      tableHtml += '<th class="sticky-col-1" style="min-width: 125px; width: 125px;">USN</th>';
      tableHtml += '<th class="sticky-col-2" style="min-width: 180px; width: 180px;">Student Name</th>';

      // Session Columns Filter
      const matrixSessionFilter = document.getElementById('matrix-session-filter');
      const sessionFilterVal = (matrixSessionFilter && matrixSessionFilter.value) ? matrixSessionFilter.value : 'all';
      let displayedSessions = (data.sessions || []).map((s, idx) => ({ ...s, classNum: idx + 1 }));

      if (sessionFilterVal === 'recent-5') {
        displayedSessions = displayedSessions.slice(-5);
      } else if (sessionFilterVal === 'recent-10') {
        displayedSessions = displayedSessions.slice(-10);
      } else if (sessionFilterVal === 'today') {
        const todayStr = new Date().toISOString().slice(0, 10);
        displayedSessions = displayedSessions.filter(s => (s.created_at || '').slice(0, 10) === todayStr);
        if (displayedSessions.length === 0) displayedSessions = (data.sessions || []).map((s, idx) => ({ ...s, classNum: idx + 1 })).slice(-1);
      }

      displayedSessions.forEach((s) => {
        const formattedDate = formatShortClassDate(s.date_ist || '');
        tableHtml += '<th class="matrix-session-th" style="text-align: center; min-width: 105px; cursor: context-menu;" title="Class ' + s.classNum + (s.date_ist ? ' • ' + escapeHtml(s.date_ist) : '') + ' (Right-click or tap &amp; hold for options)" data-session-id="' + escapeHtml(s.id) + '" data-class-num="' + s.classNum + '" data-class-date="' + escapeHtml(formattedDate || s.date_ist || '') + '"><span style="font-weight: 700; color: #1e293b;">Class ' + s.classNum + '</span><br><span style="font-size: 11px; font-weight: normal; color: #64748b; white-space: nowrap;">' + escapeHtml(formattedDate || s.date_ist || '') + '</span></th>';
      });

      tableHtml += '<th style="text-align: center; min-width: 80px;">Attended</th><th style="text-align: center; min-width: 80px;">Total</th><th style="text-align: center; min-width: 100px;">Attendance %</th></tr></thead><tbody>';

      filteredStudents.forEach((st, sIndex) => {
        tableHtml += '<tr class="matrix-student-row" data-student-id="' + escapeHtml(st.student_id) + '" data-student-name="' + escapeHtml(st.student_name) + '">';
        tableHtml += '<td class="matrix-student-cell sticky-col-0" style="text-align: center; font-size: 11.5px; font-weight: 600; color: #64748b;">' + (sIndex + 1) + '</td>';
        tableHtml += '<td class="matrix-student-cell sticky-col-1" style="font-family: monospace; font-weight: 700; color: #0f172a; cursor: context-menu;" title="Right-click or tap &amp; hold for options">' + escapeHtml(st.student_id) + '</td>';
        tableHtml += '<td class="matrix-student-cell sticky-col-2" style="font-weight: 600; color: #1e293b; cursor: context-menu;" title="Right-click or tap &amp; hold for options">' + escapeHtml(st.student_name) + '</td>';

        // Attendance marks per session
        displayedSessions.forEach(s => {
          const key = s.id + ':' + st.student_id;
          const mark = pendingMatrixChanges.has(key) ? pendingMatrixChanges.get(key) : ((st.attendance && st.attendance[s.id]) || 'A');
          const isP = mark === 'P';

          if (isAttendanceEditMode) {
            tableHtml += '<td style="text-align: center;">' +
              '<button type="button" class="status-pill-toggle btn-toggle-mark ' + (isP ? 'p-mark' : 'a-mark') + '" ' +
                'title="Click to toggle Present/Absent" ' +
                'data-session-id="' + escapeHtml(s.id) + '" ' +
                'data-student-id="' + escapeHtml(st.student_id) + '" ' +
                'data-current-mark="' + escapeHtml(mark) + '">' +
                escapeHtml(mark) +
              '</button>' +
            '</td>';
          } else {
            tableHtml += '<td style="text-align: center;">' +
              '<span class="status-badge-view ' + (isP ? 'p-mark' : 'a-mark') + '">' +
                escapeHtml(mark) +
              '</span>' +
            '</td>';
          }
        });

        // Recalculate attended and percentage live
        let attendedCount = st.attended_count;
        const totalCount = st.total_classes;
        if (isAttendanceEditMode) {
          attendedCount = (data.sessions || []).filter(s => {
            const key = s.id + ':' + st.student_id;
            const m = pendingMatrixChanges.has(key) ? pendingMatrixChanges.get(key) : ((st.attendance && st.attendance[s.id]) || 'A');
            return m === 'P';
          }).length;
        }
        const pctStr = totalCount > 0 ? ((attendedCount / totalCount) * 100).toFixed(1) + '%' : '0.0%';

        tableHtml += '<td style="text-align: center; font-weight: 700;">' + attendedCount + '</td>';
        tableHtml += '<td style="text-align: center; color: #64748b;">' + totalCount + '</td>';
        tableHtml += '<td style="text-align: center; font-weight: 700; color: #0f172a;">' + pctStr + '</td>';
        tableHtml += '</tr>';
      });

      tableHtml += '</tbody></table></div>';
      matrixSheetContainer.innerHTML = tableHtml;
    }

    if (matrixSearchInput) {
      matrixSearchInput.addEventListener('input', () => {
        if (matrixDataCache) renderMatrixSheet(matrixDataCache);
      });
    }

    const matrixSessionFilter = document.getElementById('matrix-session-filter');
    if (matrixSessionFilter) {
      matrixSessionFilter.addEventListener('change', () => {
        if (matrixDataCache) renderMatrixSheet(matrixDataCache);
      });
    }

    // High Contrast Projector Toggle
    const btnToggleProjectorContrast = document.getElementById('btn-toggle-projector-contrast');
    if (btnToggleProjectorContrast && projectorModal) {
      btnToggleProjectorContrast.addEventListener('click', (e) => {
        e.stopPropagation();
        projectorModal.classList.toggle('high-contrast');
      });
    }

    // Edge Offline / Online Status Handler
    const connBanner = document.getElementById('connection-status-banner');
    window.addEventListener('offline', () => {
      if (connBanner) connBanner.style.display = 'block';
    });
    window.addEventListener('online', () => {
      if (connBanner) connBanner.style.display = 'none';
      if (activeSession) {
        showToast('Reconnected to Cloudflare Edge. Resuming live session.', 'success');
        rotateQrCode();
      }
    });

    // Edit Attendance Handlers
    if (btnEditAttendance) {
      btnEditAttendance.addEventListener('click', () => {
        isAttendanceEditMode = true;
        pendingMatrixChanges.clear();
        btnEditAttendance.style.display = 'none';
        if (matrixEditActions) matrixEditActions.style.display = 'flex';
        if (editModeIndicator) editModeIndicator.style.display = 'block';
        if (matrixDataCache) renderMatrixSheet(matrixDataCache);
      });
    }

    if (btnCancelEditAttendance) {
      btnCancelEditAttendance.addEventListener('click', () => {
        isAttendanceEditMode = false;
        pendingMatrixChanges.clear();
        btnEditAttendance.style.display = 'inline-flex';
        if (matrixEditActions) matrixEditActions.style.display = 'none';
        if (editModeIndicator) editModeIndicator.style.display = 'none';
        if (matrixDataCache) renderMatrixSheet(matrixDataCache);
      });
    }

    if (btnSaveAttendance) {
      btnSaveAttendance.addEventListener('click', async () => {
        if (pendingMatrixChanges.size === 0) {
          isAttendanceEditMode = false;
          btnEditAttendance.style.display = 'inline-flex';
          if (matrixEditActions) matrixEditActions.style.display = 'none';
          if (editModeIndicator) editModeIndicator.style.display = 'none';
          if (matrixDataCache) renderMatrixSheet(matrixDataCache);
          return;
        }

        const origHtml = btnSaveAttendance.innerHTML;
        btnSaveAttendance.disabled = true;
        btnSaveAttendance.innerHTML = '<span>Saving...</span>';

        const changes = Array.from(pendingMatrixChanges.entries()).map(([k, action]) => {
          const parts = k.split(':');
          return { session_id: parts[0], student_id: parts[1], action: action };
        });

        try {
          const res = await fetch('/api/attendance/matrix/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ changes: changes })
          });
          const data = await res.json();
          if (data.success) {
            isAttendanceEditMode = false;
            pendingMatrixChanges.clear();
            btnEditAttendance.style.display = 'inline-flex';
            if (matrixEditActions) matrixEditActions.style.display = 'none';
            if (editModeIndicator) editModeIndicator.style.display = 'none';
            await loadMatrixForCurrentPicker();
            showToast('Attendance records saved successfully.', 'success');
          } else {
            showToast(data.error || 'Failed to save attendance changes.', 'error');
          }
        } catch (e) {
          showToast('Network error while saving changes.', 'error');
        } finally {
          btnSaveAttendance.disabled = false;
          btnSaveAttendance.innerHTML = origHtml;
        }
      });
    }

    // Click toggle in Edit Mode
    if (matrixSheetContainer) {
      matrixSheetContainer.addEventListener('click', (e) => {
        if (!isAttendanceEditMode) return;
        const btn = e.target.closest('.btn-toggle-mark');
        if (!btn) return;

        const sessionId = btn.dataset.sessionId;
        const studentId = btn.dataset.studentId;
        const currentMark = btn.dataset.currentMark;
        const nextMark = currentMark === 'P' ? 'A' : 'P';
        const key = sessionId + ':' + studentId;

        pendingMatrixChanges.set(key, nextMark);
        if (matrixDataCache) renderMatrixSheet(matrixDataCache);
      });
    }

    // Scroll-Driven Header Collapse for Maximum Excel View
    let lastMatrixScrollTop = 0;
    let isMatrixHeaderCollapsed = false;

    function setMatrixHeaderCollapsed(collapsed) {
      isMatrixHeaderCollapsed = collapsed;
      if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
      const txt = document.getElementById('txt-toggle-matrix-header');
      const icon = document.getElementById('icon-toggle-matrix-header');
      if (collapsed) {
        document.body.classList.add('ledger-compact-mode');
        if (attendanceRecordsPage) attendanceRecordsPage.classList.add('ledger-compact-mode');
        if (txt) txt.textContent = 'Expand';
        if (icon) icon.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
      } else {
        document.body.classList.remove('ledger-compact-mode');
        if (attendanceRecordsPage) attendanceRecordsPage.classList.remove('ledger-compact-mode');
        if (txt) txt.textContent = 'Collapse';
        if (icon) icon.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
      }
    }

    const btnCompactBack = document.getElementById('btn-compact-back');
    if (btnCompactBack) {
      btnCompactBack.addEventListener('click', () => {
        showDashboard();
      });
    }

    const btnToggleMatrixHeader = document.getElementById('btn-toggle-matrix-header');
    if (btnToggleMatrixHeader) {
      btnToggleMatrixHeader.addEventListener('click', () => {
        setMatrixHeaderCollapsed(!isMatrixHeaderCollapsed);
      });
    }

    if (matrixSheetContainer) {
      matrixSheetContainer.addEventListener('scroll', () => {
        const st = matrixSheetContainer.scrollTop;
        const delta = st - lastMatrixScrollTop;
        // When user scrolls downwards past 25px:
        if (st > 25 && delta > 6) {
          setMatrixHeaderCollapsed(true);
        } else if (st < 10 || delta < -12) {
          // When user scrolls back up or reaches top:
          setMatrixHeaderCollapsed(false);
        }
        lastMatrixScrollTop = Math.max(0, st);
      }, { passive: true });
    }

    if (attendanceRecordsPage) {
      attendanceRecordsPage.addEventListener('wheel', (e) => {
        if (e.deltaY > 15 && !isMatrixHeaderCollapsed) {
          setMatrixHeaderCollapsed(true);
        } else if (e.deltaY < -15 && matrixSheetContainer && matrixSheetContainer.scrollTop <= 10 && isMatrixHeaderCollapsed) {
          setMatrixHeaderCollapsed(false);
        }
      }, { passive: true });
    }

    const btnMatrixFullscreen = document.getElementById('btn-matrix-fullscreen');
    const txtMatrixFullscreen = document.getElementById('txt-matrix-fullscreen');
    if (btnMatrixFullscreen) {
      btnMatrixFullscreen.addEventListener('click', () => {
        const target = document.getElementById('attendance-records-page');
        if (!document.fullscreenElement) {
          if (target.requestFullscreen) {
            target.requestFullscreen().catch(() => {});
          } else if (target.webkitRequestFullscreen) {
            target.webkitRequestFullscreen();
          }
          if (txtMatrixFullscreen) txtMatrixFullscreen.textContent = 'Exit Fullscreen';
        } else {
          if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
          if (txtMatrixFullscreen) txtMatrixFullscreen.textContent = 'Fullscreen View';
        }
      });
      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && txtMatrixFullscreen) {
          txtMatrixFullscreen.textContent = 'Fullscreen View';
        }
      });
    }

    if (btnMatrixDownloadCsv) {
      btnMatrixDownloadCsv.addEventListener('click', () => {
        const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
        if (!selectedVal) {
          showToast('No class selected.', 'warning');
          return;
        }
        const parts = selectedVal.split(':::');
        const course = parts[0] || '';
        const section = parts[1] || '';
        window.location.href = '/api/attendance/export/matrix?course_name=' + encodeURIComponent(course) + '&section=' + encodeURIComponent(section);
      });
    }

    // -------------------------------------------------------------------------
    // Matrix Context Menu (Right-Click / Long-Press on Rows & Columns)
    // -------------------------------------------------------------------------
    const matrixContextMenu = document.getElementById('matrix-context-menu');
    const matrixMenuHeader = document.getElementById('matrix-menu-header');
    const matrixMenuItems = document.getElementById('matrix-menu-items');

    function showContextMenu(x, y, items, headerText) {
      if (!matrixContextMenu || !matrixMenuHeader || !matrixMenuItems) return;
      matrixMenuHeader.textContent = headerText || 'Quick Actions';
      matrixMenuItems.innerHTML = '';

      items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'matrix-menu-item' + (item.danger ? ' danger' : '');
        div.innerHTML = (item.icon || '') + '<span>' + escapeHtml(item.label) + '</span>';
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          hideContextMenu();
          if (item.onClick) item.onClick();
        });
        matrixMenuItems.appendChild(div);
      });

      matrixContextMenu.style.display = 'block';

      const menuWidth = matrixContextMenu.offsetWidth || 220;
      const menuHeight = matrixContextMenu.offsetHeight || 100;
      const winWidth = window.innerWidth;
      const winHeight = window.innerHeight;

      let left = x;
      let top = y;

      if (left + menuWidth > winWidth - 12) {
        left = Math.max(10, winWidth - menuWidth - 12);
      }
      if (top + menuHeight > winHeight - 12) {
        top = Math.max(10, winHeight - menuHeight - 12);
      }

      matrixContextMenu.style.left = left + 'px';
      matrixContextMenu.style.top = top + 'px';
    }

    function hideContextMenu() {
      if (matrixContextMenu) {
        matrixContextMenu.style.display = 'none';
      }
    }

    document.addEventListener('click', (e) => {
      if (matrixContextMenu && matrixContextMenu.style.display !== 'none' && !matrixContextMenu.contains(e.target)) {
        hideContextMenu();
      }
    });

    window.addEventListener('resize', hideContextMenu);
    window.addEventListener('scroll', hideContextMenu, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hideContextMenu();
    });

    async function deleteStudentFromCourse(stId, stName) {
      const selectedVal = (matrixClassPicker && matrixClassPicker.value) ? matrixClassPicker.value : '';
      if (!selectedVal) return;
      const parts = selectedVal.split(':::');
      const course = parts[0] || '';
      const section = parts[1] || '';

      const confirmMsg = 'Are you sure you want to remove student ' + stName + ' (' + stId + ') from ' + course + ' ' + section + ' roster?\\n\\nThis will remove them from the class roster and delete their attendance marks for this class.';
      if (!confirm(confirmMsg)) return;

      try {
        const res = await fetch('/api/attendance/course-student/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            course_name: course,
            section: section,
            student_id: stId
          })
        });
        const data = await res.json();
        if (data.success) {
          showToast('Student ' + stId + ' removed from ' + course + ' roster.', 'success');
          await loadMatrixForCurrentPicker();
        } else {
          showToast(data.error || 'Failed to remove student.', 'error');
        }
      } catch (err) {
        showToast('Network error while removing student.', 'error');
      }
    }

    async function deleteClassSession(sessId, classNum, classDate) {
      const confirmMsg = 'Are you sure you want to permanently delete Class ' + classNum + (classDate ? ' (' + classDate + ')' : '') + '?\\n\\nThis will permanently delete this class session and all its student check-in records.';
      if (!confirm(confirmMsg)) return;

      try {
        const res = await fetch('/api/attendance/session/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessId
          })
        });
        const data = await res.json();
        if (data.success) {
          showToast('Class ' + classNum + ' session deleted.', 'success');
          await loadAttendancePageData();
        } else {
          showToast(data.error || 'Failed to delete class session.', 'error');
        }
      } catch (err) {
        showToast('Network error while deleting session.', 'error');
      }
    }

    if (matrixSheetContainer) {
      matrixSheetContainer.addEventListener('contextmenu', (e) => {
        const sessionTh = e.target.closest('.matrix-session-th');
        if (sessionTh) {
          e.preventDefault();
          const sessId = sessionTh.dataset.sessionId;
          const classNum = sessionTh.dataset.classNum;
          const classDate = sessionTh.dataset.classDate;

          showContextMenu(e.clientX, e.clientY, [
            {
              label: 'Delete Class Session',
              danger: true,
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>',
              onClick: () => deleteClassSession(sessId, classNum, classDate)
            }
          ], 'Class ' + classNum + (classDate ? ' (' + classDate + ')' : ''));
          return;
        }

        const studentRow = e.target.closest('.matrix-student-row');
        if (studentRow) {
          e.preventDefault();
          const stId = studentRow.dataset.studentId;
          const stName = studentRow.dataset.studentName;

          showContextMenu(e.clientX, e.clientY, [
            {
              label: 'Edit Student Details',
              danger: false,
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
              onClick: () => {
                if (window.openEditStudent) {
                  window.openEditStudent(stId, encodeURIComponent(stName));
                }
              }
            },
            {
              label: 'Delete Student from Roster',
              danger: true,
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>',
              onClick: () => deleteStudentFromCourse(stId, stName)
            }
          ], stId + ' • ' + stName);
          return;
        }
      });

      // Mobile Touch / Long-Press Support (550ms hold)
      let touchTimer = null;
      let touchStartX = 0;
      let touchStartY = 0;

      matrixSheetContainer.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;

        const target = document.elementFromPoint(touchStartX, touchStartY);
        const sessionTh = target ? target.closest('.matrix-session-th') : null;
        const studentRow = target ? target.closest('.matrix-student-row') : null;

        if (sessionTh || studentRow) {
          touchTimer = setTimeout(() => {
            const ev = new MouseEvent('contextmenu', {
              clientX: touchStartX,
              clientY: touchStartY,
              bubbles: true,
              cancelable: true
            });
            (sessionTh || studentRow).dispatchEvent(ev);
          }, 550);
        }
      }, { passive: true });

      matrixSheetContainer.addEventListener('touchmove', (e) => {
        if (!touchTimer) return;
        const touch = e.touches[0];
        if (Math.abs(touch.clientX - touchStartX) > 10 || Math.abs(touch.clientY - touchStartY) > 10) {
          clearTimeout(touchTimer);
          touchTimer = null;
        }
      }, { passive: true });

      matrixSheetContainer.addEventListener('touchend', () => {
        if (touchTimer) {
          clearTimeout(touchTimer);
          touchTimer = null;
        }
      }, { passive: true });
    }

    // Projector Mode: click the rotating QR code to bring up fullscreen projector view
    function closeProjectorView() {
      projectorModal.style.display = 'none';
      document.body.classList.remove('projector-open');
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }

    qrContainer.addEventListener('click', () => {
      if (!activeSession || !activeSession.qr_svg) {
        showToast('Start an attendance session first to display fullscreen projector mode.', 'warning');
        return;
      }
      projCourse.textContent = activeSession.course_name;
      projSection.textContent = activeSession.section + ' • Scan using Student Portal';
      projectorQrBox.innerHTML = activeSession.qr_svg;
      document.body.classList.add('projector-open');
      projectorModal.style.display = 'flex';
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });

    btnCloseProjector.addEventListener('click', closeProjectorView);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && projectorModal.style.display === 'flex') {
        closeProjectorView();
      }
    });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && projectorModal.style.display === 'none') {
        document.body.classList.remove('projector-open');
      }
    });

    btnExportSession.addEventListener('click', () => {
      const targetId = getTargetSessionId();
      if (targetId) {
        window.location.href = '/api/attendance/export?session_id=' + encodeURIComponent(targetId);
        return;
      }
      const idx = selectClassDropdown ? selectClassDropdown.value : null;
      if (registeredClasses && registeredClasses[idx]) {
        const course = registeredClasses[idx].course_name;
        const section = registeredClasses[idx].section_name;
        window.location.href = '/api/attendance/export?course_name=' + encodeURIComponent(course) + '&section=' + encodeURIComponent(section);
        return;
      }
      showToast('No attendance records or session found to export.', 'warning');
    });

    // Periodic roster poll when active
    setInterval(() => {
      if (activeSession) {
        fetchActiveSession();
      }
    }, 4000);

    // Initial load
    checkAuth();
  </script>
  <div class="toast-container" id="toast-container"></div>
</body>
</html>`;
}
