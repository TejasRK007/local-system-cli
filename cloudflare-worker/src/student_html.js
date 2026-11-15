/**
 * Student Check-in & Camera Scanner PWA Page.
 */

export function getStudentHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Student Attendance Check-in - Live Verification</title>

  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#2563eb">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Attendance">
  <link rel="icon" type="image/svg+xml" href="/ui/assets/icon-192.svg">
  <link rel="apple-touch-icon" href="/ui/assets/icon-192.svg">

  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' })
          .catch(() => {});
      });
    }
  </script>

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
      --success-border: #a7f3d0;
      --error-red: #dc2626;
      --error-bg: #fef2f2;
      --error-border: #fecaca;
      --warning-amber: #d97706;
      --warning-bg: #fffbeb;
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
      align-items: center;
      justify-content: flex-start;
      padding: 16px;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      width: 100%;
      max-width: 460px;
      margin: 0 auto;
    }

    .header-bar {
      text-align: center;
      margin: 10px 0 18px 0;
    }

    .header-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #eff6ff;
      color: var(--brand-blue);
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 12px;
      border-radius: 9999px;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--brand-blue);
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
    }

    .page-title {
      font-family: var(--font-heading);
      font-size: 22px;
      font-weight: 800;
      color: var(--text-main);
      letter-spacing: -0.3px;
    }

    .page-subtitle {
      font-size: 13px;
      color: var(--text-muted);
      margin-top: 4px;
    }

    .card {
      background: var(--card-bg);
      border: 1px solid var(--border-subtle);
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 16px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
    }

    .section-title {
      font-family: var(--font-heading);
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .form-group {
      margin-bottom: 14px;
    }

    .form-label {
      display: block;
      font-size: 12px;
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

    .form-hint {
      font-size: 11.5px;
      color: var(--text-muted);
      margin-top: 4px;
    }

    .form-checkbox-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
      font-size: 13px;
      color: #475569;
      cursor: pointer;
    }

    .btn-primary {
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

    .btn-primary:hover {
      background: var(--brand-hover);
    }

    .btn-secondary {
      background: none;
      border: none;
      color: var(--brand-blue);
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .saved-profile-box {
      background: #f1f5f9;
      border-radius: 12px;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    .profile-info-main {
      font-weight: 700;
      font-size: 14px;
      color: #0f172a;
    }

    .profile-info-sub {
      font-size: 12px;
      color: #64748b;
      font-family: monospace;
      letter-spacing: 0.5px;
    }

    /* Scanner Viewfinder */
    .scanner-wrap {
      position: relative;
      width: 100%;
      height: 290px;
      background: #000000;
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 14px;
    }

    #scanner-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .viewfinder-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    .scan-target-box {
      width: 200px;
      height: 200px;
      border: 2px dashed rgba(255, 255, 255, 0.7);
      border-radius: 16px;
      position: relative;
      box-shadow: 0 0 0 4000px rgba(0, 0, 0, 0.45);
    }

    .scan-target-box::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      height: 2px;
      background: #3b82f6;
      box-shadow: 0 0 10px #3b82f6, 0 0 20px #60a5fa;
      animation: scanLaser 2s infinite ease-in-out;
    }

    @keyframes scanLaser {
      0% { top: 5%; opacity: 0.4; }
      50% { top: 92%; opacity: 1; }
      100% { top: 5%; opacity: 0.4; }
    }

    .scanner-controls {
      position: absolute;
      top: 10px;
      right: 10px;
      display: flex;
      gap: 8px;
      z-index: 10;
    }

    .scanner-btn-pill {
      background: rgba(15, 23, 42, 0.75);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 9999px;
      padding: 6px 12px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      backdrop-filter: blur(4px);
    }

    .file-input-btn-wrap {
      text-align: center;
      margin-top: 10px;
    }

    .file-upload-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--brand-blue);
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px dashed #cbd5e1;
      background: #f8fafc;
      width: 100%;
      justify-content: center;
    }

    /* Result Feedback Card */
    .result-box {
      border-radius: 12px;
      padding: 16px;
      margin-top: 14px;
      display: none;
      animation: fadeIn 0.3s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .result-box.success {
      background: var(--success-bg);
      border: 1px solid var(--success-border);
      color: #065f46;
    }

    .result-box.error {
      background: var(--error-bg);
      border: 1px solid var(--error-border);
      color: #991b1b;
    }

    .result-title {
      font-family: var(--font-heading);
      font-size: 15px;
      font-weight: 800;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .result-desc {
      font-size: 13px;
      line-height: 1.45;
    }

    .footer-note {
      text-align: center;
      font-size: 11.5px;
      color: #94a3b8;
      margin-top: 18px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header-bar">
      <div class="header-badge">
        <span class="live-dot"></span>
        <span>Secure Classroom Attendance</span>
      </div>
      <h1 class="page-title">Student Live Check-in</h1>
      <p class="page-subtitle">Scan the dynamic rotating QR code projected on the screen</p>
    </header>

    <!-- App Installation Required Gate (Shown when visiting from normal web browser) -->
    <div class="card" id="install-gate-card" style="display: none; text-align: center; padding: 26px 18px;">
      <div style="width: 60px; height: 60px; margin: 0 auto 14px; background: #eff6ff; border-radius: 16px; display: flex; align-items: center; justify-content: center; border: 1px solid #bfdbfe;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
      </div>

      <h2 style="font-family: var(--font-heading); font-size: 19px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">App Installation Required</h2>
      <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin-bottom: 18px;">
        To prevent proxy attendance, check-in cannot be completed from a web browser tab. Please install and open the official Attendance App.
      </p>

      <!-- 1-Tap Install Button (Chromium / Android) -->
      <button class="btn-primary" id="btn-pwa-install" style="display: none; margin-bottom: 16px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        <span>Install App to Home Screen</span>
      </button>

      <!-- Step-by-Step Instructions -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: left; font-size: 12.5px; color: #334155; line-height: 1.6;">
        <div style="font-weight: 700; margin-bottom: 8px; color: #0f172a; display: flex; align-items: center; gap: 6px;">
          <span>How to install on your mobile device:</span>
        </div>
        <div style="margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px dashed #e2e8f0;">
          <strong>Android (Chrome):</strong> Tap the <strong>⋮</strong> menu in the top-right &rarr; Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
        </div>
        <div>
          <strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> button (⎋) at the bottom &rarr; Scroll down and tap <strong>"Add to Home Screen"</strong> (⊞).
        </div>
      </div>

      <div style="margin-top: 14px;">
        <button type="button" id="btn-web-override" style="background: none; border: none; font-size: 11px; color: #94a3b8; text-decoration: underline; cursor: pointer;">
          Testing / Desktop Browser Override
        </button>
      </div>
    </div>

    <!-- Student Profile Form Card -->
    <div class="card" id="profile-card">
      <div class="section-title">
        <span>Student Identity</span>
        <button class="btn-secondary" id="btn-edit-profile" style="display: none;">Edit Details</button>
      </div>

      <div class="saved-profile-box" id="saved-profile-view" style="display: none;">
        <div>
          <div class="profile-info-main" id="display-profile-name">Student Name</div>
          <div class="profile-info-sub" id="display-profile-id">1MS21CS000</div>
        </div>
        <span style="font-size: 11.5px; color: #059669; font-weight: 700; background: #ecfdf5; padding: 3px 8px; border-radius: 6px;">Saved Profile</span>
      </div>

      <form id="profile-form">
        <div class="form-group">
          <label class="form-label" for="input-student-id">Student ID / USN</label>
          <input type="text" class="form-input" id="input-student-id" placeholder="e.g. 1MS21CS042" required autocomplete="off" autocapitalize="characters" style="text-transform: uppercase;">
          <div class="form-hint">Stored in uppercase. Used as primary key for your course attendance.</div>
        </div>

        <div class="form-group">
          <label class="form-label" for="input-student-name">Full Student Name</label>
          <input type="text" class="form-input" id="input-student-name" placeholder="e.g. Alex Rivera" required autocomplete="name">
          <div class="form-hint">First-time entry registers your canonical name in the roster.</div>
        </div>

        <label class="form-checkbox-row">
          <input type="checkbox" id="check-remember-me" checked>
          <span>Remember my profile on this device</span>
        </label>

        <button type="submit" class="btn-primary" id="btn-save-profile">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          <span>Save & Proceed to Scan</span>
        </button>
      </form>
    </div>

    <!-- Scanner & Verification Card -->
    <div class="card" id="scanner-card">
      <div class="section-title">
        <span>Live Camera Scanner</span>
        <span style="font-size: 11.5px; color: #2563eb; font-weight: 600;">Point at screen</span>
      </div>

      <div class="scanner-wrap">
        <video id="scanner-video" playsinline muted></video>
        <canvas id="scanner-canvas" style="display: none;"></canvas>
        <div class="viewfinder-overlay">
          <div class="scan-target-box"></div>
        </div>
        <div class="scanner-controls">
          <button class="scanner-btn-pill" id="btn-flip-camera" title="Switch Camera">Switch Cam</button>
          <button class="scanner-btn-pill" id="btn-toggle-scanner" title="Pause Scanner">Pause</button>
        </div>
      </div>

      <button class="btn-primary" id="btn-start-camera" style="margin-bottom: 10px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
          <circle cx="12" cy="13" r="4"></circle>
        </svg>
        <span>Open Camera Scanner</span>
      </button>

      <div class="file-input-btn-wrap">
        <label class="file-upload-label" for="file-camera-input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <span>Upload QR Code Photo (Fallback)</span>
        </label>
        <input type="file" id="file-camera-input" accept="image/*" capture="environment" style="display: none;">
      </div>

      <!-- Result Card -->
      <div class="result-box" id="result-box">
        <div class="result-title" id="result-title"></div>
        <div class="result-desc" id="result-desc"></div>
      </div>
    </div>

    <footer class="footer-note">
      Anti-Proxy Security &bull; Requires In-Person Classroom Presence
    </footer>
  </div>

  <!-- QR Decoder Library -->
  <script src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js"></script>

  <script>
    const STORAGE_KEY = 'attendance_student_profile';
    let activeStream = null;
    let scanAnimationId = null;
    let currentFacingMode = 'environment';
    let isScanning = false;
    let lastScanTime = 0;

    // Elements
    const profileForm = document.getElementById('profile-form');
    const savedProfileView = document.getElementById('saved-profile-view');
    const displayProfileName = document.getElementById('display-profile-name');
    const displayProfileId = document.getElementById('display-profile-id');
    const inputName = document.getElementById('input-student-name');
    const inputId = document.getElementById('input-student-id');
    const checkRemember = document.getElementById('check-remember-me');
    const btnEditProfile = document.getElementById('btn-edit-profile');
    const scannerVideo = document.getElementById('scanner-video');
    const scannerCanvas = document.getElementById('scanner-canvas');
    const btnStartCamera = document.getElementById('btn-start-camera');
    const btnToggleScanner = document.getElementById('btn-toggle-scanner');
    const btnFlipCamera = document.getElementById('btn-flip-camera');
    const fileCameraInput = document.getElementById('file-camera-input');
    const resultBox = document.getElementById('result-box');
    const resultTitle = document.getElementById('result-title');
    const resultDesc = document.getElementById('result-desc');

    // Force uppercase input
    inputId.addEventListener('input', () => {
      inputId.value = inputId.value.toUpperCase();
    });

    // Profile Management
    function loadSavedProfile() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const profile = JSON.parse(raw);
          if (profile && profile.id && profile.name) {
            displayProfileName.textContent = profile.name;
            displayProfileId.textContent = profile.id.toUpperCase();
            inputId.value = profile.id.toUpperCase();
            inputName.value = profile.name;
            savedProfileView.style.display = 'flex';
            profileForm.style.display = 'none';
            btnEditProfile.style.display = 'inline-block';
            return profile;
          }
        }
      } catch (e) {}
      return null;
    }

    function saveProfile(id, name) {
      const profile = { id: id.trim().toUpperCase(), name: name.trim() };
      if (checkRemember.checked) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        } catch (e) {}
      }
      displayProfileName.textContent = profile.name;
      displayProfileId.textContent = profile.id;
      savedProfileView.style.display = 'flex';
      profileForm.style.display = 'none';
      btnEditProfile.style.display = 'inline-block';
      return profile;
    }

    function getActiveProfile() {
      const saved = loadSavedProfile();
      if (saved) return saved;
      const id = inputId.value.trim().toUpperCase();
      const name = inputName.value.trim();
      if (id && name) return { id, name };
      return null;
    }

    profileForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = inputId.value.trim();
      const name = inputName.value.trim();
      if (!id || !name) {
        showError('Missing Information', 'Please provide both Student ID (USN) and Full Name.');
        return;
      }
      saveProfile(id, name);
      startCamera();
      document.getElementById('scanner-card').scrollIntoView({ behavior: 'smooth' });
    });

    btnEditProfile.addEventListener('click', () => {
      savedProfileView.style.display = 'none';
      profileForm.style.display = 'block';
      btnEditProfile.style.display = 'none';
    });

    // Canvas Hardware Fingerprint (Anti-Proxy)
    async function getCanvasFingerprint() {
      const CACHE_KEY = 'attendance_canvas_fp_v1';
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached && cached.length === 64) return cached;

      try {
        const canvas = document.createElement('canvas');
        canvas.width = 240;
        canvas.height = 60;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f0f4ff';
        ctx.fillRect(0, 0, 240, 60);

        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.fillText('AttendanceFP::CheckIn Aa#01', 8, 24);

        ctx.fillStyle = '#7c3aed';
        ctx.font = '11px "Courier New", monospace';
        ctx.fillText('device-verify-2026', 8, 44);

        ctx.beginPath();
        ctx.arc(210, 30, 18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(37, 99, 235, 0.15)';
        ctx.fill();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 2;
        ctx.stroke();

        const rawPixels = canvas.toDataURL('image/png');
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        const lang = navigator.language || '';
        const screen_sig = \`\${screen.width}x\${screen.height}x\${screen.colorDepth}\`;
        const combined = rawPixels + '|' + tz + '|' + lang + '|' + screen_sig;

        const encoder = new TextEncoder();
        const data = encoder.encode(combined);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const fp = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        try { localStorage.setItem(CACHE_KEY, fp); } catch (e) {}
        return fp;
      } catch (err) {
        let fb = localStorage.getItem('attendance_fp_fb');
        if (!fb) {
          fb = crypto.randomUUID ? crypto.randomUUID() : 'fb-' + Date.now();
          try { localStorage.setItem('attendance_fp_fb', fb); } catch (e) {}
        }
        return fb;
      }
    }

    // Camera Management
    async function startCamera() {
      stopCamera();
      const constraints = {
        video: {
          facingMode: currentFacingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Camera not supported by browser. Try uploading a photo below.');
        }
        activeStream = await navigator.mediaDevices.getUserMedia(constraints);
        scannerVideo.srcObject = activeStream;
        await scannerVideo.play();
        isScanning = true;
        btnStartCamera.style.display = 'none';
        btnToggleScanner.textContent = 'Pause';
        scanAnimationId = requestAnimationFrame(scanTick);
      } catch (err) {
        showError('Camera Access Error', err.message || 'Unable to access camera. Please allow camera permissions.');
      }
    }

    function stopCamera() {
      isScanning = false;
      if (scanAnimationId) {
        cancelAnimationFrame(scanAnimationId);
        scanAnimationId = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
        activeStream = null;
      }
      btnStartCamera.style.display = 'flex';
      btnToggleScanner.textContent = 'Resume';
    }

    btnStartCamera.addEventListener('click', startCamera);

    btnToggleScanner.addEventListener('click', () => {
      if (isScanning) {
        stopCamera();
      } else {
        startCamera();
      }
    });

    btnFlipCamera.addEventListener('click', () => {
      currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });

    function scanTick() {
      if (!isScanning) return;
      if (scannerVideo.readyState === scannerVideo.HAVE_ENOUGH_DATA) {
        const w = scannerVideo.videoWidth;
        const h = scannerVideo.videoHeight;
        scannerCanvas.width = w;
        scannerCanvas.height = h;
        const ctx = scannerCanvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(scannerVideo, 0, 0, w, h);

        const now = Date.now();
        if (now - lastScanTime > 250) { // Throttle decode to 4 FPS to preserve CPU/battery
          lastScanTime = now;
          const imgData = ctx.getImageData(0, 0, w, h);
          if (typeof jsQR !== 'undefined') {
            const code = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
            if (code && code.data) {
              handleScannedUrl(code.data);
              return;
            }
          }
        }
      }
      scanAnimationId = requestAnimationFrame(scanTick);
    }

    // Photo file fallback
    fileCameraInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, c.width, c.height);
          if (typeof jsQR !== 'undefined') {
            const code = jsQR(data.data, c.width, c.height);
            if (code && code.data) {
              handleScannedUrl(code.data);
            } else {
              showError('No QR Code Found', 'Could not detect a clear QR code in this photo. Please capture the screen closer.');
            }
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      fileCameraInput.value = '';
    });

    // Handle Scanned URL / Token
    async function handleScannedUrl(scannedText) {
      let token = '';
      let sessionId = '';

      try {
        if (scannedText.includes('?') && (scannedText.startsWith('http') || scannedText.startsWith('/'))) {
          const u = new URL(scannedText, window.location.origin);
          sessionId = u.searchParams.get('session_id') || '';
          token = u.searchParams.get('token') || '';
        } else {
          token = scannedText.trim();
        }
      } catch (e) {
        token = scannedText.trim();
      }

      if (!token) {
        showError('Invalid Code', 'The scanned QR code is missing a valid attendance token.');
        return;
      }

      const profile = getActiveProfile();
      if (!profile) {
        stopCamera();
        document.getElementById('profile-card').scrollIntoView({ behavior: 'smooth' });
        showError('Profile Required', 'Please enter and save your Student ID and Name before scanning.');
        return;
      }

      // Submit check-in
      submitAttendance(sessionId, token, profile);
    }

    async function submitAttendance(sessionId, token, profile) {
      stopCamera();
      showInfo('Verifying Attendance...', 'Validating dynamic rotating token with server...');

      try {
        const deviceId = await getCanvasFingerprint();
        const res = await fetch('/api/attendance/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            token: token,
            student_id: profile.id,
            student_name: profile.name,
            device_info: navigator.userAgent.substring(0, 100),
            device_id: deviceId
          })
        });

        const data = await res.json();
        if (data.success) {
          showSuccess(
            'Verified Present',
            \`Attendance recorded for <strong>\${data.student_name}</strong> (\${data.student_id}) in <strong>\${data.course_name}</strong> at \${data.timestamp}. You are marked present on the live roster.\`
          );
        } else if (data.already_checked_in) {
          showSuccess(
            'Already Checked In',
            \`You (\${profile.id}) have already been verified for this attendance session.\`
          );
        } else if (data.device_already_used) {
          showError('Proxy Blocked: Device Already Registered', data.error);
        } else {
          showError('Verification Failed', data.error || 'The QR code rotated before submission. Please scan the live screen again.');
        }
      } catch (err) {
        showError('Network Error', 'Could not reach attendance server. Please verify your connection.');
      }
    }

    function showSuccess(title, desc) {
      resultBox.className = 'result-box success';
      resultTitle.innerHTML = \`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg> \${title}\`;
      resultDesc.innerHTML = desc;
      resultBox.style.display = 'block';
    }

    function showError(title, desc) {
      resultBox.className = 'result-box error';
      resultTitle.innerHTML = \`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg> \${title}\`;
      resultDesc.innerHTML = desc;
      resultBox.style.display = 'block';
    }

    function showInfo(title, desc) {
      resultBox.className = 'result-box';
      resultBox.style.background = '#eff6ff';
      resultBox.style.border = '1px solid #bfdbfe';
      resultBox.style.color = '#1e40af';
      resultTitle.innerHTML = \`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg> \${title}\`;
      resultDesc.innerHTML = desc;
      resultBox.style.display = 'block';
    }

    // PWA Standalone Gate
    let deferredPrompt = null;
    const installGateCard = document.getElementById('install-gate-card');
    const profileCard = document.getElementById('profile-card');
    const scannerCard = document.getElementById('scanner-card');
    const btnPwaInstall = document.getElementById('btn-pwa-install');
    const btnWebOverride = document.getElementById('btn-web-override');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (btnPwaInstall) btnPwaInstall.style.display = 'flex';
    });

    if (btnPwaInstall) {
      btnPwaInstall.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          deferredPrompt = null;
          if (outcome === 'accepted') {
            btnPwaInstall.style.display = 'none';
          }
        }
      });
    }

    if (btnWebOverride) {
      btnWebOverride.addEventListener('click', () => {
        sessionStorage.setItem('attendance_pwa_override', 'true');
        activateAppViews();
      });
    }

    function isPwaStandalone() {
      if (sessionStorage.getItem('attendance_pwa_override') === 'true') return true;
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                           window.navigator.standalone === true ||
                           document.referrer.includes('android-app://');
      return isStandalone;
    }

    function activateAppViews() {
      if (installGateCard) installGateCard.style.display = 'none';
      if (profileCard) profileCard.style.display = 'block';
      if (scannerCard) scannerCard.style.display = 'block';

      const saved = loadSavedProfile();
      // Check if URL or pending storage has token
      const params = new URLSearchParams(window.location.search);
      let token = params.get('token');
      let sess = params.get('session_id');

      if (!token) {
        try {
          const pending = JSON.parse(localStorage.getItem('attendance_pending_scan') || '{}');
          if (pending && pending.token && (Date.now() - (pending.time || 0) < 300000)) {
            token = pending.token;
            sess = pending.session_id;
            localStorage.removeItem('attendance_pending_scan');
          }
        } catch (e) {}
      }

      if (token && saved) {
        submitAttendance(sess, token, saved);
      } else if (saved) {
        startCamera();
      }
    }

    // Initialize
    window.addEventListener('DOMContentLoaded', () => {
      // Check if scanned from external camera while in web browser
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      const sess = params.get('session_id');
      if (token) {
        try {
          localStorage.setItem('attendance_pending_scan', JSON.stringify({ token, session_id: sess, time: Date.now() }));
        } catch (e) {}
      }

      if (!isPwaStandalone()) {
        if (installGateCard) installGateCard.style.display = 'block';
        if (profileCard) profileCard.style.display = 'none';
        if (scannerCard) scannerCard.style.display = 'none';
      } else {
        activateAppViews();
      }
    });
  </script>
</body>
</html>`;
}

