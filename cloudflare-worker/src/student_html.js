/**
 * Student Check-in & Full-Screen Camera Scanner PWA Page.
 */

export function getStudentHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Student Attendance Check-in - Live Verification</title>

  <link rel="manifest" href="/manifest.json">
  <meta name="theme-color" content="#2563eb">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Attendance">
  <link rel="icon" type="image/png" href="/ui/assets/icon-192.png">
  <link rel="apple-touch-icon" href="/ui/assets/icon-192.png">

  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' })
          .then((reg) => {
            if (reg) reg.update();
          })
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
      --font-heading: 'Plus Jakarta Sans', -apple-system, sans-serif;
      --font-body: 'Inter', -apple-system, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: var(--font-body);
      background-color: var(--bg-page);
      color: var(--text-main);
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding: 16px;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      width: 100%;
      max-width: 440px;
      margin: 0 auto;
    }

    .header-bar {
      text-align: center;
      margin: 12px 0 20px 0;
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
      margin-bottom: 14px;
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
      height: 46px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1px solid var(--border-subtle);
      background: #f8fafc;
      font-size: 15px;
      color: var(--text-main);
      outline: none;
      transition: all 0.2s ease;
    }

    .form-input:focus {
      background: #ffffff;
      border-color: var(--brand-blue);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }

    .form-input.is-invalid {
      border: 1.5px solid #ef4444 !important;
      background: #fff5f5 !important;
      box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15) !important;
    }

    .form-error-text {
      font-size: 11.5px;
      color: #dc2626;
      font-weight: 600;
      margin-top: 5px;
      display: none;
    }

    .form-hint {
      font-size: 11.5px;
      color: var(--text-muted);
      margin-top: 4px;
    }

    .btn-primary {
      width: 100%;
      height: 48px;
      background: var(--brand-blue);
      color: #ffffff;
      border: none;
      border-radius: 12px;
      font-family: var(--font-heading);
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      transition: all 0.15s ease;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
    }

    .btn-primary:active {
      transform: scale(0.98);
      background: var(--brand-hover);
    }

    .btn-primary:disabled {
      opacity: 0.7;
      cursor: not-allowed;
      transform: none;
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
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }

    .profile-info-main {
      font-weight: 700;
      font-size: 15px;
      color: #0f172a;
    }

    .profile-info-sub {
      font-size: 12.5px;
      color: #475569;
      font-family: monospace;
      letter-spacing: 0.5px;
      font-weight: 600;
      margin-top: 2px;
    }

    .file-input-btn-wrap {
      text-align: center;
      margin-top: 14px;
    }

    .file-upload-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--brand-blue);
      font-size: 12.5px;
      font-family: inherit;
      font-weight: 600;
      cursor: pointer;
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px dashed #cbd5e1;
      background: #f8fafc;
      width: 100%;
      justify-content: center;
      outline: none;
    }

    /* ----------------------------------------------------------------------- */
    /* Full-Screen Camera Scanner Overlay                                      */
    /* ----------------------------------------------------------------------- */
    #fullscreen-scanner-overlay {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      background: #000000;
      z-index: 99999;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      overflow: hidden;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }

    #fullscreen-scanner-video {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 1;
      transform-origin: center center;
      will-change: transform;
      pointer-events: none;
    }

    .scanner-top-bar {
      position: relative;
      z-index: 10;
      width: 100%;
      padding: 16px 20px;
      padding-top: calc(16px + env(safe-area-inset-top, 0px));
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0) 100%);
      pointer-events: auto;
    }

    .scanner-top-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .scanner-back-btn {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.22);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s, transform 0.1s;
    }
    .scanner-back-btn:active {
      transform: scale(0.92);
      background: rgba(255, 255, 255, 0.25);
    }

    .scanner-title-group {
      display: flex;
      flex-direction: column;
    }

    .scanner-main-title {
      color: #ffffff;
      font-size: 17.5px;
      font-weight: 800;
      font-family: var(--font-heading);
      letter-spacing: -0.2px;
    }

    .scanner-sub-title {
      color: rgba(255, 255, 255, 0.72);
      font-size: 12px;
      font-weight: 500;
      margin-top: 1px;
    }

    .scanner-viewport {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding-bottom: 20vh;
      pointer-events: none;
    }

    /* Dynamic Hint Pill anchored above the Big Scanner Reticle */
    .scanner-dynamic-hint {
      position: absolute;
      bottom: calc(100% + 14px);
      left: 50%;
      transform: translateX(-50%);
      width: max-content;
      max-width: 90vw;
      background: rgba(15, 23, 42, 0.82);
      border: 1px solid rgba(59, 130, 246, 0.4);
      color: #ffffff;
      padding: 7px 18px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
      transition: all 0.35s ease;
      text-align: center;
      pointer-events: none;
    }

    .scanner-dynamic-hint.highlight {
      background: rgba(37, 99, 235, 0.95);
      border-color: rgba(255, 255, 255, 0.55);
      box-shadow: 0 0 20px rgba(37, 99, 235, 0.6);
      animation: hintPulse 2s infinite ease-in-out;
    }

    @keyframes hintPulse {
      0%, 100% { transform: translateX(-50%) scale(1); }
      50% { transform: translateX(-50%) scale(1.04); }
    }

    /* Big Scanner Reticle */
    .scanner-reticle {
      position: relative;
      top: -3mm;
      width: min(315px, 80vw);
      height: min(315px, 80vw);
      border-radius: 28px;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.64);
      border: 1.5px solid rgba(255, 255, 255, 0.25);
      transition: all 0.25s ease;
    }

    .scanner-reticle.detected {
      border-color: #10b981;
      box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 45px #10b981;
    }

    /* Modern Thick Rounded Corner Brackets */
    .reticle-corner {
      position: absolute;
      width: 34px;
      height: 34px;
      border-color: #3b82f6;
      border-style: solid;
      border-width: 0;
      transition: border-color 0.25s;
    }
    .reticle-corner.tl { top: -2px; left: -2px; border-top-width: 5px; border-left-width: 5px; border-top-left-radius: 26px; }
    .reticle-corner.tr { top: -2px; right: -2px; border-top-width: 5px; border-right-width: 5px; border-top-right-radius: 26px; }
    .reticle-corner.bl { bottom: -2px; left: -2px; border-bottom-width: 5px; border-left-width: 5px; border-bottom-left-radius: 26px; }
    .reticle-corner.br { bottom: -2px; right: -2px; border-bottom-width: 5px; border-right-width: 5px; border-bottom-right-radius: 26px; }

    .scanner-reticle.detected .reticle-corner {
      border-color: #10b981;
    }



    /* Floating Zoom HUD */
    .zoom-hud {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(0, 0, 0, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: #ffffff;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 14px;
      font-weight: 700;
      font-family: monospace;
      opacity: 0;
      transition: opacity 0.2s;
      pointer-events: none;
      z-index: 10;
    }
    .zoom-hud.visible {
      opacity: 1;
    }

    /* Bottom Control Bar - Exactly like reference */
    .scanner-bottom-bar {
      position: relative;
      z-index: 10;
      width: 100%;
      padding: 16px 20px 28px;
      padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      background: linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%);
      pointer-events: auto;
    }

    .bottom-action-buttons {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 40px;
    }

    .bottom-action-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }

    .bottom-action-circle {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.24);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }
    .bottom-action-circle:active {
      transform: scale(0.92);
      background: rgba(255, 255, 255, 0.28);
    }
    .bottom-action-circle.active {
      background: #eab308;
      color: #000000;
      border-color: #fde047;
      box-shadow: 0 0 20px rgba(234, 179, 8, 0.5);
    }

    .bottom-action-label {
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: 0.2px;
      text-shadow: 0 1px 3px rgba(0,0,0,0.6);
    }

    .bottom-footer-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: rgba(255, 255, 255, 0.88);
      font-size: 13px;
      font-weight: 600;
    }

    /* Modal Feedback */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      z-index: 100000;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: fadeIn 0.2s ease;
    }

    .modal-card {
      background: #ffffff;
      border-radius: 20px;
      width: 100%;
      max-width: 400px;
      padding: 26px 20px;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
    }

    .modal-icon-circle {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      margin: 0 auto 16px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .modal-icon-circle.success {
      background: #ecfdf5;
      color: #059669;
      border: 2px solid #a7f3d0;
    }

    .modal-icon-circle.error {
      background: #fef2f2;
      color: #dc2626;
      border: 2px solid #fecaca;
    }

    .modal-icon-circle.info {
      background: #eff6ff;
      color: #2563eb;
      border: 2px solid #bfdbfe;
    }

    .modal-title {
      font-family: var(--font-heading);
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 8px;
    }

    .modal-desc {
      font-size: 13.5px;
      color: #475569;
      line-height: 1.5;
      margin-bottom: 20px;
    }

    .footer-note {
      text-align: center;
      font-size: 11.5px;
      color: #94a3b8;
      margin-top: 18px;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }

    @keyframes iosStepPulse {
      0%, 100% { transform: scale(1); }
      50%      { transform: scale(1.08); }
    }

    .ios-guide-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 0;
      transition: opacity 0.25s ease;
    }

    .ios-guide-icon {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #2563eb;
      transition: transform 0.2s ease, border-color 0.2s ease;
    }

    .ios-guide-icon.active {
      animation: iosStepPulse 1.4s ease-in-out infinite;
      border-color: #2563eb;
    }

    /* Full-Screen Success Overlay */
    .success-screen-overlay {
      position: fixed;
      inset: 0;
      background: linear-gradient(145deg, #059669 0%, #047857 50%, #065f46 100%);
      z-index: 100001;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      color: #ffffff;
      text-align: center;
      animation: successFadeIn 0.25s ease-out forwards;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    @keyframes successFadeIn {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }

    .success-badge-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      max-width: 360px;
      width: 100%;
    }

    .success-check-circle {
      width: 88px;
      height: 88px;
      margin-bottom: 22px;
      filter: drop-shadow(0 10px 25px rgba(0, 0, 0, 0.25));
    }

    .success-check-svg {
      width: 88px;
      height: 88px;
      border-radius: 50%;
      display: block;
      stroke-width: 3.5;
      stroke: #ffffff;
      stroke-miterlimit: 10;
      box-shadow: inset 0 0 0 #ffffff;
      animation: checkScale 0.35s ease-in-out 0.8s both;
    }

    .success-check-circle-bg {
      stroke-dasharray: 166;
      stroke-dashoffset: 166;
      stroke-width: 3.5;
      stroke-miterlimit: 10;
      stroke: rgba(255, 255, 255, 0.35);
      animation: checkStroke 0.6s cubic-bezier(0.65, 0, 0.45, 1) forwards;
    }

    .success-check-check {
      transform-origin: 50% 50%;
      stroke-dasharray: 48;
      stroke-dashoffset: 48;
      stroke-width: 4.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      animation: checkStroke 0.35s cubic-bezier(0.65, 0, 0.45, 1) 0.45s forwards;
    }

    @keyframes checkStroke {
      100% { stroke-dashoffset: 0; }
    }

    @keyframes checkScale {
      0%, 100% { transform: none; }
      50% { transform: scale3d(1.12, 1.12, 1); }
    }

    .success-badge-status {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      color: #a7f3d0;
      margin-bottom: 8px;
    }

    .success-badge-name {
      font-family: var(--font-heading);
      font-size: 25px;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 4px;
      line-height: 1.2;
    }

    .success-badge-usn {
      font-family: monospace;
      font-size: 17px;
      font-weight: 700;
      color: #d1fae5;
      letter-spacing: 0.8px;
      margin-bottom: 8px;
    }

    .success-badge-course {
      font-size: 14px;
      color: #e2e8f0;
      opacity: 0.92;
      margin-bottom: 18px;
    }

    .success-badge-timestamp-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(8px);
      padding: 7px 18px;
      border-radius: 9999px;
      font-size: 13.5px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 0.3px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      margin-bottom: 26px;
    }

    .success-dismiss-hint {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: #a7f3d0;
      font-weight: 500;
    }

    .success-progress-bar-wrap {
      width: 140px;
      height: 4px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 9999px;
      overflow: hidden;
    }

    .success-progress-bar-fill {
      width: 100%;
      height: 100%;
      background: #ffffff;
      animation: dismissFill 3s linear forwards;
    }

    @keyframes dismissFill {
      from { width: 100%; }
      to { width: 0%; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header-bar">
      <h1 class="page-title">Student Check-in</h1>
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

      <h2 style="font-family: var(--font-heading); font-size: 19px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">Install Attendance App</h2>
      <p style="font-size: 13px; color: #64748b; line-height: 1.45; margin-bottom: 16px;">
        Install and open the app to mark attendance.
      </p>

      <!-- 1-Tap Install Button -->
      <button class="btn-primary" id="btn-pwa-install" style="margin-bottom: 12px; display: flex; align-items: center; justify-content: center; gap: 8px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        <span>Install App to Home Screen</span>
      </button>

      <!-- Fallback Direct APK Download for Android / Samsung -->
      <div id="android-apk-wrap" style="margin-bottom: 14px;">
        <a href="/download/attendance.apk" download="attendance.apk" style="display: flex; align-items: center; justify-content: center; gap: 8px; text-decoration: none; width: 100%; box-sizing: border-box; font-size: 13.5px; padding: 11px 16px; border-radius: 10px; background: #ffffff; border: 1.5px solid #cbd5e1; color: #1e293b; font-weight: 600; cursor: pointer;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
            <line x1="12" y1="18" x2="12.01" y2="18"></line>
          </svg>
          <span>Download Android App (.apk)</span>
        </a>
        <div style="font-size: 11.5px; color: #64748b; margin-top: 6px; text-align: center;">
          If Install doesn't appear, download .apk (tap Download/Install anyway).
        </div>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: left; font-size: 12px; color: #334155; line-height: 1.5;">
        <div id="android-guide-row" style="margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px dashed #e2e8f0;">
          <strong>Android:</strong> Tap <strong>Install App</strong> above, or <strong>⋮</strong> (top-right) &rarr; <strong>Install app</strong> / <strong>Add to Home screen</strong>.
        </div>
        <div id="ios-guide-wrap">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">iPhone:</div>
          <div id="ios-guide-steps" style="display: flex; flex-direction: column; gap: 3px;">
            <div class="ios-guide-row" data-ios-step="0">
              <div class="ios-guide-icon active" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>
                </svg>
              </div>
              <span style="font-size: 12px; color: #1e293b; line-height: 1.4;">Tap <strong>Share</strong> (or <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="vertical-align: -2px;" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg> if hidden).</span>
            </div>
            <div class="ios-guide-row" data-ios-step="1" style="opacity: 0.65;">
              <div class="ios-guide-icon" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>
                </svg>
              </div>
              <span style="font-size: 12px; color: #1e293b; line-height: 1.4;">Check <strong>Add to Home Screen</strong> or inside <strong>More</strong>. Still not there? Open in <strong>Safari</strong>: <button type="button" id="btn-copy-ios-url" style="display: inline-flex; align-items: center; gap: 4px; margin-left: 2px; padding: 2px 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: #ffffff; color: #2563eb; font-size: 11.5px; font-weight: 700; cursor: pointer; vertical-align: baseline;">Copy URL</button></span>
            </div>
            <div class="ios-guide-row" data-ios-step="2" style="opacity: 0.65;">
              <div class="ios-guide-icon" aria-hidden="true">
                <span style="width: 24px; height: 14px; border-radius: 9999px; background: #16a34a; padding: 2px; display: inline-flex; justify-content: flex-end; align-items: center;">
                  <span style="width: 10px; height: 10px; border-radius: 50%; background: #ffffff;"></span>
                </span>
              </div>
              <span style="font-size: 12px; color: #1e293b; line-height: 1.4;">Keep <strong>Open as Web App ON</strong> &rarr; tap <strong>Add</strong>.</span>
            </div>
            <div class="ios-guide-row" data-ios-step="3" style="opacity: 0.65;">
              <div class="ios-guide-icon" style="background: #2563eb; border-color: #2563eb; color: #ffffff;" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
              <span style="font-size: 12px; color: #1e293b; line-height: 1.4;">Open <strong>Attendance</strong> from Home Screen.</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Student Profile & Action Card -->
    <div class="card" id="profile-card">
      <div class="section-title">
        <span>Student Identity</span>
        <button type="button" class="btn-secondary" id="btn-edit-profile" style="display: none;">Change USN / Name</button>
      </div>

      <!-- Saved Profile Badge View (Active once entered) -->
      <div class="saved-profile-box" id="saved-profile-view" style="display: none;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; display: flex; align-items: center; justify-content: center; color: #2563eb; font-weight: 800; font-size: 18px;" id="avatar-initials">
            S
          </div>
          <div>
            <div class="profile-info-main" id="display-profile-name">Student Name</div>
            <div class="profile-info-sub" id="display-profile-id">—</div>
          </div>
        </div>
        <span style="font-size: 11px; color: #059669; font-weight: 700; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 3px 8px; border-radius: 9999px; display: inline-flex; align-items: center; gap: 4px;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
          Device Bound
        </span>
      </div>

      <!-- Input Form (Shown for first-time or editing) -->
      <form id="profile-form" onsubmit="return false;">
        <div class="form-group">
          <label class="form-label" for="input-student-id">Student USN (University ID)</label>
          <input type="text" class="form-input" id="input-student-id" placeholder="e.g. 1TD24CS001" maxlength="10" required autocomplete="off" autocapitalize="characters" style="text-transform: uppercase;">
          <div class="form-hint" id="hint-student-id">e.g. 1TD24CS001 (college code can be TD, BY, or TE - 10 characters)</div>
          <div class="form-error-text" id="error-student-id"></div>
        </div>

        <div class="form-group">
          <label class="form-label" for="input-student-name">Full Student Name</label>
          <input type="text" class="form-input" id="input-student-name" placeholder="Enter Full Student Name" required autocomplete="name">
          <div class="form-hint" id="hint-student-name">Your official full name as listed in the course roster.</div>
          <div class="form-error-text" id="error-student-name"></div>
        </div>
      </form>

      <!-- Primary Action: Proceed to Scan / Bind Device -->
      <button type="button" class="btn-primary" id="btn-proceed-scan">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="btn-proceed-scan-icon">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
        <span id="btn-proceed-scan-text">Bind This Device</span>
      </button>

      <div style="font-size: 11.5px; color: #64748b; text-align: center; margin-top: 10px; display: flex; align-items: center; justify-content: center; gap: 5px;">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        <span>Secured by Screen Lock (Fingerprint, Face ID, PIN, or Pattern)</span>
      </div>

      <!-- Hidden camera file input for in-scanner camera option -->
      <input type="file" id="file-camera-input" accept="image/*" capture="environment" style="display: none;">
    </div>

  </div>

  <!-- --------------------------------------------------------------------- -->
  <!-- Full-Screen Camera Scanner Overlay                                    -->
  <!-- --------------------------------------------------------------------- -->
  <div id="fullscreen-scanner-overlay">
    <video id="fullscreen-scanner-video" playsinline muted autoplay></video>
    <canvas id="scanner-canvas" style="display: none;"></canvas>

    <!-- Scanner Top Bar -->
    <div class="scanner-top-bar">
      <div class="scanner-top-left">
        <button type="button" class="scanner-back-btn" id="btn-close-scanner" title="Back to profile">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </button>
        <div class="scanner-title-group">
          <span class="scanner-main-title">Scan Classroom QR</span>
          <span class="scanner-sub-title">Live Dynamic Attendance &bull; <span id="scanner-badge-usn">USN</span></span>
        </div>
      </div>
      <button type="button" class="scanner-back-btn" id="btn-flip-camera" title="Switch Camera">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 10c0-4.418-3.582-8-8-8s-8 3.582-8 8c0 1.5.4 2.9 1.1 4.1L3 16l3.5-1c1.3 1.2 3.1 2 5.5 2 4.418 0 8-3.582 8-8z"></path>
          <polyline points="23 4 23 10 17 10"></polyline>
        </svg>
      </button>
    </div>

    <!-- Center Viewfinder Target Reticle with Dynamic 3s Hint on Top -->
    <div class="scanner-viewport" id="scanner-viewport">
      <div class="scanner-reticle" id="scanner-reticle">
        <!-- Dynamic Hint Pill (anchored above reticle, does not affect reticle position) -->
        <div class="scanner-dynamic-hint" id="scanner-dynamic-hint">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          <span id="scanner-hint-text">Align QR code inside frame</span>
        </div>

        <div class="reticle-corner tl"></div>
        <div class="reticle-corner tr"></div>
        <div class="reticle-corner bl"></div>
        <div class="reticle-corner br"></div>
        <!-- Floating Zoom HUD Indicator (centered inside reticle) -->
        <div id="zoom-hud" class="zoom-hud">1.0x</div>
      </div>
    </div>

    <!-- Scanner Bottom Bar (PhonePe / GPay styled) -->
    <div class="scanner-bottom-bar">
      <div class="bottom-action-buttons">
        <!-- Open Native Camera App -->
        <div class="bottom-action-item" id="btn-open-camera-app" title="Scan with Camera App">
          <div class="bottom-action-circle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
              <circle cx="12" cy="13" r="4"></circle>
            </svg>
          </div>
          <span class="bottom-action-label">Camera App</span>
        </div>

        <!-- Torch Toggle -->
        <div class="bottom-action-item" id="btn-toggle-torch" title="Flashlight">
          <div class="bottom-action-circle" id="torch-circle-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
            </svg>
          </div>
          <span class="bottom-action-label">Torch</span>
        </div>
      </div>

    </div>
  </div>

  <!-- --------------------------------------------------------------------- -->
  <!-- Result Feedback Modal Dialog                                          -->
  <!-- --------------------------------------------------------------------- -->
  <div class="modal-backdrop" id="result-modal">
    <div class="modal-card">
      <div class="modal-icon-circle success" id="result-modal-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      </div>
      <h2 class="modal-title" id="result-modal-title">Attendance Recorded</h2>
      <div class="modal-desc" id="result-modal-desc">You are verified present.</div>
      <div id="result-modal-hint" style="display: none; font-size: 12px; color: #64748b; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 9px 12px; margin: -8px 0 18px; line-height: 1.45;">
        Seeing an unexpected error? Close the app completely and open it again.
      </div>
      <button type="button" class="btn-primary" id="btn-result-close">Done</button>
    </div>
  </div>

  <!-- Full-Screen Animated Success Badge Overlay -->
  <div class="success-screen-overlay" id="success-screen-overlay" style="display: none;" title="Tap anywhere to dismiss">
    <div class="success-badge-card">
      <div class="success-check-circle">
        <svg class="success-check-svg" viewBox="0 0 52 52">
          <circle class="success-check-circle-bg" cx="26" cy="26" r="23" fill="none"/>
          <path class="success-check-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
      </div>

      <div class="success-badge-status">ATTENDANCE VERIFIED</div>
      <div class="success-badge-name" id="success-badge-name">—</div>
      <div class="success-badge-usn" id="success-badge-usn">—</div>
      <div class="success-badge-course" id="success-badge-course">Classroom Attendance</div>

      <div class="success-badge-timestamp-wrap">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
        <span id="success-badge-time">11:42:15 AM</span>
      </div>

      <button type="button" id="btn-close-success-badge" style="background: rgba(255, 255, 255, 0.22); border: 1.5px solid rgba(255, 255, 255, 0.45); color: #ffffff; padding: 12px 36px; border-radius: 9999px; font-size: 14.5px; font-weight: 700; cursor: pointer; backdrop-filter: blur(8px); margin-top: 6px; transition: background 0.15s ease, transform 0.1s ease;">
        Done &bull; Back to Home
      </button>
    </div>
  </div>

  <!-- New Student Registration Confirmation Modal -->
  <div class="modal-backdrop" id="modal-confirm-registration" style="display: none;">
    <div class="modal-card">
      <div style="width: 58px; height: 58px; border-radius: 50%; background: #eff6ff; color: #2563eb; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
      </div>
      <h2 class="modal-title">Confirm Your Details</h2>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 16px; line-height: 1.5;">
        Please review your university identity carefully. This physical phone will be bound to this Student ID for all classroom check-ins.
      </p>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: left; margin-bottom: 14px;">
        <div style="font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Student ID / USN</div>
        <div style="font-size: 17px; font-weight: 800; color: #0f172a; font-family: monospace; margin-bottom: 12px; margin-top: 2px;" id="confirm-modal-usn">—</div>
        <div style="font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Full Student Name</div>
        <div style="font-size: 15.5px; font-weight: 700; color: #0f172a; margin-top: 2px;" id="confirm-modal-name">—</div>
      </div>

      <!-- Verification Checkmark Option -->
      <label id="confirm-checkbox-label" style="display: flex; align-items: flex-start; gap: 10px; text-align: left; margin-bottom: 18px; cursor: pointer; user-select: none; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; transition: border-color 0.15s ease, background 0.15s ease;">
        <input type="checkbox" id="chk-confirm-details" style="width: 18px; height: 18px; margin-top: 1px; accent-color: var(--brand-blue); cursor: pointer; flex-shrink: 0;" />
        <span style="font-size: 12.5px; color: #334155; line-height: 1.45; font-weight: 600;">
          I verify that this USN and Name are 100% correct and belong to me on my personal phone.
        </span>
      </label>

      <div style="display: flex; gap: 10px;">
        <button type="button" class="btn-secondary" id="btn-cancel-confirm" style="flex: 1; height: 46px; border: 1px solid #cbd5e1; border-radius: 10px; font-weight: 700; font-size: 13.5px; background: #ffffff;">Edit Details</button>
        <button type="button" class="btn-primary" id="btn-proceed-confirm" disabled style="flex: 2; height: 46px; font-size: 14px; opacity: 0.45; cursor: not-allowed;">Confirm &amp; Bind Device</button>
      </div>
    </div>
  </div>

  <!-- QR Decoder Library -->
  <script src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js"></script>

  <script>
    const STORAGE_KEY = 'attendance_student_profile';
    const DRAFT_STORAGE_KEY = 'attendance_student_draft';
    const CONFIRMED_STORAGE_KEY = 'attendance_student_profile_confirmed';
    let activeStream = null;
    let scanAnimationId = null;
    let currentFacingMode = 'environment';
    let isScanning = false;
    let lastScanTime = 0;
    let barcodeDetector = null;

    // Zoom & Torch State
    let currentZoom = 1.0;
    let minZoom = 1.0;
    let maxZoom = 3.0;
    let hasHardwareZoom = false;
    let hasTorch = false;
    let torchActive = false;

    // WebAuthn state
    let currentAssertion = null;
    let isDeviceBound = false;
    let lastVerifiedServerName = null;

    // DOM Elements
    const profileForm = document.getElementById('profile-form');
    const savedProfileView = document.getElementById('saved-profile-view');
    const displayProfileName = document.getElementById('display-profile-name');
    const displayProfileId = document.getElementById('display-profile-id');
    const avatarInitials = document.getElementById('avatar-initials');
    const inputName = document.getElementById('input-student-name');
    const inputId = document.getElementById('input-student-id');
    const errorStudentId = document.getElementById('error-student-id');
    const errorStudentName = document.getElementById('error-student-name');
    const btnEditProfile = document.getElementById('btn-edit-profile');
    const btnProceedScan = document.getElementById('btn-proceed-scan');
    const btnProceedScanText = document.getElementById('btn-proceed-scan-text');
    const btnProceedScanIcon = document.getElementById('btn-proceed-scan-icon');
    const fileCameraInput = document.getElementById('file-camera-input');
    const btnOpenCameraApp = document.getElementById('btn-open-camera-app');
    const btnFallbackCameraApp = document.getElementById('btn-fallback-camera-app');

    const fullscreenScanner = document.getElementById('fullscreen-scanner-overlay');
    const scannerVideo = document.getElementById('fullscreen-scanner-video');
    const scannerCanvas = document.getElementById('scanner-canvas');
    const scannerReticle = document.getElementById('scanner-reticle');
    const scannerBadgeUsn = document.getElementById('scanner-badge-usn');
    const btnCloseScanner = document.getElementById('btn-close-scanner');
    const btnFlipCamera = document.getElementById('btn-flip-camera');
    const btnToggleTorch = document.getElementById('btn-toggle-torch');
    const torchCircleIcon = document.getElementById('torch-circle-icon');
    const scannerViewport = document.getElementById('scanner-viewport');
    const scannerDynamicHint = document.getElementById('scanner-dynamic-hint');
    const scannerHintText = document.getElementById('scanner-hint-text');
    const zoomHud = document.getElementById('zoom-hud');

    const resultModal = document.getElementById('result-modal');
    const resultModalIcon = document.getElementById('result-modal-icon');
    const resultModalTitle = document.getElementById('result-modal-title');
    const resultModalDesc = document.getElementById('result-modal-desc');
    const resultModalHint = document.getElementById('result-modal-hint');
    const btnResultClose = document.getElementById('btn-result-close');

    const modalConfirmRegistration = document.getElementById('modal-confirm-registration');
    const confirmModalUsn = document.getElementById('confirm-modal-usn');
    const confirmModalName = document.getElementById('confirm-modal-name');
    const chkConfirmDetails = document.getElementById('chk-confirm-details');
    const confirmCheckboxLabel = document.getElementById('confirm-checkbox-label');
    const btnCancelConfirm = document.getElementById('btn-cancel-confirm');
    const btnProceedConfirm = document.getElementById('btn-proceed-confirm');

    const installGateCard = document.getElementById('install-gate-card');
    const profileCard = document.getElementById('profile-card');
    const btnPwaInstall = document.getElementById('btn-pwa-install');

    function setFieldError(inputEl, errorEl, msg) {
      if (inputEl) inputEl.classList.add('is-invalid');
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.style.display = 'block';
      }
    }

    function clearFieldErrors() {
      if (inputId) inputId.classList.remove('is-invalid');
      if (inputName) inputName.classList.remove('is-invalid');
      if (errorStudentId) errorStudentId.style.display = 'none';
      if (errorStudentName) errorStudentName.style.display = 'none';
    }

    // Initialize BarcodeDetector if available
    if ('BarcodeDetector' in window) {
      try {
        barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
      } catch (e) {
        barcodeDetector = null;
      }
    }

    function getHardwareChipHash() {
      let glStr = '';
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (gl) {
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          if (dbg) glStr = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '';
        }
      } catch (e) {}

      const raw = [
        navigator.userAgent || '',
        screen.width + 'x' + screen.height + '@' + (window.devicePixelRatio || 1),
        navigator.hardwareConcurrency || '',
        navigator.maxTouchPoints || '',
        glStr
      ].join('|');

      let h = 0x811c9dc5;
      for (let i = 0; i < raw.length; i++) {
        h ^= raw.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return 'hw_' + (h >>> 0).toString(16);
    }

    function getPersistentDeviceId() {
      let devId = null;
      try {
        devId = localStorage.getItem('attendance_device_uuid');
      } catch (e) {}
      if (!devId) {
        devId = 'dev_' + crypto.randomUUID().replace(/-/g, '');
        try {
          localStorage.setItem('attendance_device_uuid', devId);
        } catch (e) {}
      }
      return devId;
    }

    // Force uppercase input & live auto-save (auto-strip spaces)
    inputId.addEventListener('input', () => {
      clearFieldErrors();
      inputId.value = inputId.value.toUpperCase().split(' ').join('');
      currentAssertion = null; // Clear cached biometric assertion on USN edit
      persistDraft();
    });
    inputName.addEventListener('input', () => {
      if (inputName) inputName.classList.remove('is-invalid');
      if (errorStudentName) errorStudentName.style.display = 'none';
      persistDraft();
    });

    function persistDraft() {
      const id = inputId.value.trim().toUpperCase();
      const name = inputName.value.trim();
      try {
        localStorage.removeItem(CONFIRMED_STORAGE_KEY);
        if (id || name) {
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ id, name }));
        } else {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        }
      } catch (e) {}
    }

    function readConfirmedProfile() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const profile = JSON.parse(raw);
        if (!profile || !profile.id || !profile.name) return null;
        const cleanId = (profile.id || '').trim().toUpperCase();
        if (cleanId.length !== 10 || !/^[0-9A-Z]{10}$/.test(cleanId) || !/[0-9]/.test(cleanId) || !/[A-Z]/.test(cleanId)) {
          return null;
        }
        const confirmedUsn = localStorage.getItem(CONFIRMED_STORAGE_KEY);
        if (confirmedUsn !== cleanId) return null;
        return { id: cleanId, name: profile.name.trim() };
      } catch (e) {
        return null;
      }
    }

    // Profile Management
    function loadSavedProfile() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const profile = JSON.parse(raw);
          if (profile && profile.id && profile.name) {
            const cleanId = (profile.id || '').trim().toUpperCase();
            // Automatically reset locally saved profile if it does not meet the 10-char USN rule
            if (cleanId.length !== 10 || !/^[0-9A-Z]{10}$/.test(cleanId) || !/[0-9]/.test(cleanId) || !/[A-Z]/.test(cleanId)) {
              localStorage.removeItem(STORAGE_KEY);
              localStorage.removeItem(CONFIRMED_STORAGE_KEY);
              updateActionButtonMode(false);
              return null;
            }
            const confirmedUsn = localStorage.getItem(CONFIRMED_STORAGE_KEY);
            if (confirmedUsn === cleanId) {
              displayProfileName.textContent = profile.name;
              displayProfileId.textContent = cleanId;
              avatarInitials.textContent = profile.name.charAt(0).toUpperCase() || 'S';
              inputId.value = cleanId;
              inputName.value = profile.name;
              savedProfileView.style.display = 'flex';
              profileForm.style.display = 'none';
              if (btnEditProfile) btnEditProfile.style.display = 'none';
              updateActionButtonMode(true);
              checkServerBindingStatus(profile);
              return { id: cleanId, name: profile.name };
            } else {
              // Unconfirmed draft / stale profile must never appear as Device Bound or pull another user's server name
              localStorage.removeItem(STORAGE_KEY);
              localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ id: cleanId, name: profile.name }));
              inputId.value = cleanId;
              inputName.value = profile.name;
              if (savedProfileView) savedProfileView.style.display = 'none';
              if (profileForm) profileForm.style.display = 'block';
              if (btnEditProfile) btnEditProfile.style.display = 'none';
              updateActionButtonMode(false);
              return null;
            }
          }
        }
        const draftRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (draftRaw) {
          const draft = JSON.parse(draftRaw);
          if (draft) {
            if (draft.id) inputId.value = String(draft.id).trim().toUpperCase();
            if (draft.name) inputName.value = String(draft.name).trim();
          }
        }
      } catch (e) {}
      if (savedProfileView) savedProfileView.style.display = 'none';
      if (profileForm) profileForm.style.display = 'block';
      updateActionButtonMode(false);
      return null;
    }

    async function checkServerBindingStatus(profile) {
      if (!profile || !profile.id) return;
      try {
        const res = await fetch('/api/attendance/student/webauthn-challenge?student_id=' + encodeURIComponent(profile.id));
        const data = await res.json();
        if (data && data.success) {
          if (data.registered) {
            // Auto-sync canonical student name from server if updated by lecturer
            let changed = false;
            if (data.student_name && data.student_name !== profile.name) {
              profile.name = data.student_name;
              displayProfileName.textContent = profile.name;
              avatarInitials.textContent = profile.name.charAt(0).toUpperCase() || 'S';
              if (inputName) inputName.value = profile.name;
              changed = true;
            }
            // Auto-sync updated USN if renamed by lecturer
            if (data.updated_student_id && data.updated_student_id !== profile.id) {
              profile.id = data.updated_student_id;
              displayProfileId.textContent = profile.id;
              if (inputId) inputId.value = profile.id;
              try {
                localStorage.setItem(CONFIRMED_STORAGE_KEY, profile.id);
              } catch (e) {}
              changed = true;
            }
            if (changed) {
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
              } catch (e) {}
            }
            // Device is permanently bound on server: lock profile completely, hide any change/edit button
            if (btnEditProfile) btnEditProfile.style.display = 'none';
            updateActionButtonMode(true);
          } else {
            // Instructor has reset / unbound this student's device on server!
            // Automatically unlock the phone so the student can re-register
            try {
              localStorage.removeItem(STORAGE_KEY);
              localStorage.removeItem(DRAFT_STORAGE_KEY);
              localStorage.removeItem(CONFIRMED_STORAGE_KEY);
            } catch (e) {}
            currentAssertion = null;
            savedProfileView.style.display = 'none';
            profileForm.style.display = 'block';
            if (btnEditProfile) btnEditProfile.style.display = 'none';
            updateActionButtonMode(false);
            showModal('info', 'Device Unbound', 'Your device binding was reset by the instructor. You may now enter your Student ID and name to bind this device.');
            inputId.focus();
          }
        }
      } catch (e) {}
    }

    function saveAndDisplayProfile(id, name) {
      const profile = { id: id.trim().toUpperCase(), name: name.trim() };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (e) {}
      displayProfileName.textContent = profile.name;
      displayProfileId.textContent = profile.id;
      avatarInitials.textContent = profile.name.charAt(0).toUpperCase() || 'S';
      savedProfileView.style.display = 'flex';
      profileForm.style.display = 'none';
      if (btnEditProfile) btnEditProfile.style.display = 'none';
      return profile;
    }

    function getActiveProfile() {
      return readConfirmedProfile();
    }

    btnEditProfile.addEventListener('click', () => {
      savedProfileView.style.display = 'none';
      profileForm.style.display = 'block';
      btnEditProfile.style.display = 'none';
      currentAssertion = null; // Clear cached biometric assertion so editing USN requires fresh verification
      try { localStorage.removeItem(CONFIRMED_STORAGE_KEY); } catch (e) {}
      inputId.focus();
    });

    // -------------------------------------------------------------------------
    // WebAuthn Cryptographic Hardware Verification (Screen Lock / Biometrics)
    // -------------------------------------------------------------------------

    function bufferToBase64(buffer) {
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      return btoa(binary).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
    }

    function base64ToBuffer(b64url) {
      let b64 = String(b64url).replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes.buffer;
    }

    function extractSpkiFromCoseKey(coseBytes) {
      const spkiPrefix = new Uint8Array([
        0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01,
        0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, 0x03, 0x42, 0x00, 0x04
      ]);
      let x = null, y = null;
      for (let i = 0; i < coseBytes.length - 34; i++) {
        if (coseBytes[i] === 0x21 && coseBytes[i+1] === 0x58 && coseBytes[i+2] === 0x20) {
          x = coseBytes.subarray(i + 3, i + 35);
        }
        if (coseBytes[i] === 0x22 && coseBytes[i+1] === 0x58 && coseBytes[i+2] === 0x20) {
          y = coseBytes.subarray(i + 3, i + 35);
        }
      }
      if (!x || !y) return null;
      const spki = new Uint8Array(spkiPrefix.length + 64);
      spki.set(spkiPrefix, 0);
      spki.set(x, spkiPrefix.length);
      spki.set(y, spkiPrefix.length + 32);
      return spki.buffer;
    }

    async function verifyDeviceLock(profile) {
      if (!window.PublicKeyCredential || !navigator.credentials) {
        showModal('info', 'Hardware Screen Lock', 'WebAuthn is not supported in this browser. Please open the official Attendance App on a smartphone with screen lock enabled.');
        return null;
      }

      btnProceedScan.disabled = true;
      btnProceedScanText.textContent = 'Verifying Screen Lock...';

      let attemptedReturningAuth = false;
      lastVerifiedServerName = null;

      try {
        const challengeRes = await fetch('/api/attendance/student/webauthn-challenge?student_id=' + encodeURIComponent(profile.id));
        const challengeData = await challengeRes.json();
        if (!challengeData.success) {
          showModal('error', 'Security Error', challengeData.error || 'Failed to initialize security challenge.');
          resetProceedButton();
          return null;
        }

        const challengeBuf = base64ToBuffer(challengeData.challenge);

        if (!challengeData.registered) {
          // First-time registration on phone (direct passkey creation without modal probe so OS doesn't show "No passkeys" first)
          const excludeList = (challengeData.exclude_credentials || []).map(cId => {
            try {
              return {
                type: 'public-key',
                id: base64ToBuffer(cId),
                transports: ['internal']
              };
            } catch (e) {
              return null;
            }
          }).filter(Boolean);

          const cred = await navigator.credentials.create({
            publicKey: {
              challenge: challengeBuf,
              rp: { name: 'Live Attendance System', id: window.location.hostname },
              user: {
                id: new TextEncoder().encode(profile.id),
                name: profile.id,
                displayName: profile.name
              },
              pubKeyCredParams: [
                { type: 'public-key', alg: -7 }
              ],
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                residentKey: 'preferred',
                userVerification: 'required'
              },
              excludeCredentials: excludeList,
              timeout: 60000
            }
          });

          if (!cred) throw new Error('Biometric setup cancelled.');

          let spkiB64 = '';
          if (typeof cred.response.getPublicKey === 'function') {
            const pk = cred.response.getPublicKey();
            if (pk) spkiB64 = bufferToBase64(pk);
          }
          if (!spkiB64 && cred.response.attestationObject) {
            const extracted = extractSpkiFromCoseKey(new Uint8Array(cred.response.attestationObject));
            if (extracted) spkiB64 = bufferToBase64(extracted);
          }

          if (!spkiB64) throw new Error('Unable to export device public key.');

          currentAssertion = {
            action: 'register',
            credential_id: bufferToBase64(cred.rawId),
            public_key: spkiB64,
            clientData: cred.response && cred.response.clientDataJSON ? bufferToBase64(cred.response.clientDataJSON) : null,
            attestation: cred.response && cred.response.attestationObject ? bufferToBase64(cred.response.attestationObject) : null,
            timestamp: Date.now()
          };
        } else {
          // Returning student
          attemptedReturningAuth = true;
          lastVerifiedServerName = challengeData.student_name || null;
          const credIdBuf = base64ToBuffer(challengeData.credential_id);

          const assertion = await navigator.credentials.get({
            publicKey: {
              challenge: challengeBuf,
              rpId: window.location.hostname,
              allowCredentials: [
                { type: 'public-key', id: credIdBuf, transports: ['internal'] }
              ],
              userVerification: 'required',
              timeout: 60000
            }
          });

          if (!assertion) throw new Error('Screen lock verification cancelled.');

          currentAssertion = {
            action: 'authenticate',
            credential_id: bufferToBase64(assertion.rawId),
            authData: bufferToBase64(assertion.response.authenticatorData),
            clientData: bufferToBase64(assertion.response.clientDataJSON),
            signature: bufferToBase64(assertion.response.signature),
            timestamp: Date.now()
          };
        }

        resetProceedButton();
        return currentAssertion;
      } catch (err) {
        resetProceedButton();
        if (err.name === 'InvalidStateError') {
          showModal('error', 'Proxy Blocked: Device Bound', 'This physical phone is already registered to another student. To prevent proxy attendance, each phone may only be bound to one student.');
        } else if (err.name === 'NotAllowedError') {
          if (!isDeviceBound && attemptedReturningAuth) {
            showModal('error', 'Device Verification Failed', 'Student ' + profile.id + ' is already bound to a device, and this phone does not hold that passkey. Check your USN for typos or ask your lecturer to reset your device lock.');
          } else {
            showModal('warning', 'Screen Lock Required', 'Screen lock verification was not completed. Please check: 1. Your phone has a Screen Lock (PIN, Pattern, Fingerprint, or Face ID) enabled in device Settings. 2. You are not using a Private/Incognito tab or an in-app browser.');
          }
        } else {
          showModal('error', 'Device Verification Failed', err.message || 'Screen lock verification failed.');
        }
        return null;
      }
    }

    function updateActionButtonMode(isBound) {
      isDeviceBound = !!isBound;
      if (!btnProceedScanText || !btnProceedScanIcon) return;
      if (isDeviceBound) {
        btnProceedScanText.textContent = 'Proceed to Scan';
        btnProceedScanIcon.innerHTML = '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle>';
      } else {
        btnProceedScanText.textContent = 'Bind This Device';
        btnProceedScanIcon.innerHTML = '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>';
      }
    }

    function resetProceedButton() {
      if (btnProceedScan) btnProceedScan.disabled = false;
      if (btnProceedScanText) {
        btnProceedScanText.textContent = isDeviceBound ? 'Proceed to Scan' : 'Bind This Device';
      }
    }

    // -------------------------------------------------------------------------
    // Primary Action: Tap Proceed to Scan / Bind Device
    // -------------------------------------------------------------------------

    btnProceedScan.addEventListener('click', async () => {
      // If already bound and profile is showing, proceed directly to scanner
      if (isDeviceBound && savedProfileView && savedProfileView.style.display !== 'none') {
        const profile = getActiveProfile();
        if (profile) {
          await proceedToScanFlow(profile);
          return;
        }
      }

      clearFieldErrors();
      let id = inputId.value.trim().toUpperCase().split(' ').join('');
      let name = inputName.value.trim();

      let hasError = false;
      if (!id) {
        setFieldError(inputId, errorStudentId, 'Please enter your 10-character USN (e.g. 1TD24CS001).');
        hasError = true;
      }
      if (!name) {
        setFieldError(inputName, errorStudentName, 'Please enter your full student name.');
        hasError = true;
      }
      if (hasError) {
        if (!id) inputId.focus();
        else inputName.focus();
        return;
      }

      // Smart Auto-Swap: If student entered their Name in USN field and USN in Name field
      const cleanNameAsUsn = name.toUpperCase().split(' ').join('');
      const nameLooksLikeUsn = cleanNameAsUsn.length === 10 && /^[0-9A-Z]{10}$/.test(cleanNameAsUsn) && /[0-9]/.test(cleanNameAsUsn) && /[A-Z]/.test(cleanNameAsUsn);
      const idLooksLikeName = !/[0-9]/.test(id);

      if (idLooksLikeName && nameLooksLikeUsn) {
        // Auto-correct the fields seamlessly
        const actualUsn = cleanNameAsUsn;
        const actualName = inputId.value.trim();
        inputId.value = actualUsn;
        inputName.value = actualName;
        id = actualUsn;
        name = actualName;
      }

      // 10-Character USN Validation & Smart Heuristics
      if (id.length !== 10) {
        setFieldError(inputId, errorStudentId, 'USN must be exactly 10 characters (e.g. 1TD24CS001). You entered ' + id.length + ' characters.');
        inputId.focus();
        return;
      }

      if (!/^[0-9A-Z]{10}$/.test(id)) {
        setFieldError(inputId, errorStudentId, 'USN must contain only letters and numbers without spaces or symbols (e.g. 1TD24CS001).');
        inputId.focus();
        return;
      }

      // Check if student entered pure letters in USN (e.g. ALEX, RAHUL)
      if (!/[0-9]/.test(id)) {
        setFieldError(inputId, errorStudentId, 'USN must include numbers (e.g. 1TD24CS001).');
        inputId.focus();
        return;
      }

      // Check if student entered only numbers in USN
      if (!/[A-Z]/.test(id)) {
        setFieldError(inputId, errorStudentId, 'USN must include college and branch letters (e.g. 1TD24CS001).');
        inputId.focus();
        return;
      }

      // Check if student entered their USN in the Name box by mistake
      const upperName = name.toUpperCase().split(' ').join('');
      if (upperName.length === 10 && /^[0-9A-Z]{10}$/.test(upperName) && /[0-9]/.test(upperName) && /[A-Z]/.test(upperName)) {
        setFieldError(inputName, errorStudentName, 'Please enter your actual full name here (not your USN).');
        inputName.focus();
        return;
      }

      // Show confirmation review modal before binding
      if (confirmModalUsn) confirmModalUsn.textContent = id;
      if (confirmModalName) confirmModalName.textContent = name;
      if (chkConfirmDetails) {
        chkConfirmDetails.checked = false;
        if (btnProceedConfirm) {
          btnProceedConfirm.disabled = true;
          btnProceedConfirm.style.opacity = '0.45';
          btnProceedConfirm.style.cursor = 'not-allowed';
        }
        if (confirmCheckboxLabel) {
          confirmCheckboxLabel.style.borderColor = '#cbd5e1';
          confirmCheckboxLabel.style.background = '#ffffff';
        }
      }
      if (modalConfirmRegistration) modalConfirmRegistration.style.display = 'flex';
    });

    if (chkConfirmDetails && btnProceedConfirm) {
      chkConfirmDetails.addEventListener('change', () => {
        const isChecked = chkConfirmDetails.checked;
        btnProceedConfirm.disabled = !isChecked;
        btnProceedConfirm.style.opacity = isChecked ? '1' : '0.45';
        btnProceedConfirm.style.cursor = isChecked ? 'pointer' : 'not-allowed';
        if (confirmCheckboxLabel) {
          confirmCheckboxLabel.style.borderColor = isChecked ? 'var(--brand-blue)' : '#cbd5e1';
          confirmCheckboxLabel.style.background = isChecked ? '#eff6ff' : '#ffffff';
        }
      });
    }

    if (btnCancelConfirm) {
      btnCancelConfirm.addEventListener('click', () => {
        if (modalConfirmRegistration) modalConfirmRegistration.style.display = 'none';
        savedProfileView.style.display = 'none';
        profileForm.style.display = 'block';
        btnEditProfile.style.display = 'none';
        inputId.focus();
      });
    }

    if (btnProceedConfirm) {
      btnProceedConfirm.addEventListener('click', async () => {
        if (chkConfirmDetails && !chkConfirmDetails.checked) {
          if (confirmCheckboxLabel) {
            confirmCheckboxLabel.style.borderColor = '#ef4444';
            confirmCheckboxLabel.style.background = '#fef2f2';
          }
          return;
        }
        if (modalConfirmRegistration) modalConfirmRegistration.style.display = 'none';
        const id = inputId.value.trim().toUpperCase();
        const name = inputName.value.trim();

        btnProceedScan.disabled = true;
        btnProceedScanText.textContent = 'Binding Device...';

        try {
          const profile = { id, name };
          const assertion = await verifyDeviceLock(profile);
          if (!assertion) {
            resetProceedButton();
            return;
          }

          if (assertion.action === 'authenticate') {
            // Existing student passkey was cryptographically verified on this physical phone (e.g. after cache/data clear)
            const verifiedName = lastVerifiedServerName || name;
            try {
              localStorage.setItem(CONFIRMED_STORAGE_KEY, id);
            } catch (e) {}
            saveAndDisplayProfile(id, verifiedName);
            updateActionButtonMode(true);
            resetProceedButton();
            currentAssertion = null;
            showModal('success', 'Device Verified', 'Your phone passkey for Student ID ' + id + ' is active. Tap "Proceed to Scan" to record attendance.');
            return;
          }

          // Register device binding directly on server (works outside class hours!)
          const bindRes = await fetch('/api/attendance/student/bind-device', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              student_id: id,
              student_name: name,
              webauthn: assertion,
              hardware_hash: getHardwareChipHash(),
              device_info: navigator.userAgent
            })
          });

          const bindData = await bindRes.json();
          if (!bindData.success) {
            resetProceedButton();
            if (bindData.device_already_used) {
              showModal('error', 'Proxy Blocked: Device Bound', bindData.error || 'This physical phone is already registered to another student.');
            } else {
              showModal('error', 'Device Binding Failed', bindData.error || 'Could not bind device.');
            }
            return;
          }

          try {
            localStorage.setItem(CONFIRMED_STORAGE_KEY, id);
          } catch (e) {}

          saveAndDisplayProfile(id, name);
          updateActionButtonMode(true);
          resetProceedButton();
          currentAssertion = null; // Clear registration assertion so subsequent scan calls generate an authentication assertion (signature)

          showModal('success', 'Device Bound Successfully', 'Your physical phone has been securely registered to Student ID ' + id + '. When in class, tap "Proceed to Scan" to record attendance.');
        } catch (err) {
          resetProceedButton();
          showModal('error', 'Binding Error', err.message || 'An unexpected error occurred during device binding.');
        }
      });
    }

    async function proceedToScanFlow(profile) {
      // Verify Screen Lock / Fingerprint (must be an authentication assertion with signature)
      if (!currentAssertion || currentAssertion.action !== 'authenticate' || (Date.now() - currentAssertion.timestamp > 300000)) {
        const assertion = await verifyDeviceLock(profile);
        if (!assertion) return;
      }

      // Open Full Screen Scanner
      openFullScreenScanner(profile);
    }

    // -------------------------------------------------------------------------
    // Full-Screen Camera Scanner & Zoom Management
    // -------------------------------------------------------------------------

    async function openFullScreenScanner(profile) {
      scannerBadgeUsn.textContent = profile.id;
      scannerReticle.classList.remove('detected');
      fullscreenScanner.style.display = 'flex';

      await startCamera();
    }

    // Dynamic Hint Timer: after 3 seconds, advise student to pinch-to-zoom if far away
    let hintTimer = null;
    function startHintTimer() {
      clearHintTimer();
      if (scannerDynamicHint) {
        scannerDynamicHint.classList.remove('highlight');
        if (scannerHintText) scannerHintText.textContent = 'Align QR code inside frame';
      }
      hintTimer = setTimeout(() => {
        if (isScanning && scannerDynamicHint) {
          scannerDynamicHint.classList.add('highlight');
          if (scannerHintText) scannerHintText.textContent = '💡 Far from screen? Pinch with fingers to zoom';
        }
      }, 3000);
    }

    function clearHintTimer() {
      if (hintTimer) {
        clearTimeout(hintTimer);
        hintTimer = null;
      }
    }

    function closeFullScreenScanner() {
      stopCamera();
      fullscreenScanner.style.display = 'none';
      resetProceedButton();
    }

    btnCloseScanner.addEventListener('click', () => {
      closeFullScreenScanner();
    });

    async function startCamera() {
      stopCamera();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        closeFullScreenScanner();
        showModal('error', 'Camera Not Supported', 'Your browser does not support camera access. Please open this page in Chrome or Samsung Internet.');
        return;
      }

      // Multi-tier automatic fallback hierarchy:
      // Tier 1: Current sharp 1080p sensor constraints (exact profile for current working users)
      // Tier 2: Flexible portrait / ideal resolution (no rigid min, handles portrait 720x1280)
      // Tier 3: Universal back camera with native sensor resolution
      // Tier 4: Any available video stream
      const tierList = [
        {
          video: {
            facingMode: { ideal: currentFacingMode },
            width: { ideal: 1920, min: 1280 },
            height: { ideal: 1080, min: 720 }
          },
          audio: false
        },
        {
          video: {
            facingMode: { ideal: currentFacingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        },
        {
          video: {
            facingMode: { ideal: currentFacingMode }
          },
          audio: false
        },
        {
          video: true,
          audio: false
        }
      ];

      let stream = null;
      let lastErr = null;

      for (const tierConstraints of tierList) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(tierConstraints);
          if (stream) break;
        } catch (tierErr) {
          lastErr = tierErr;
          // If permission was explicitly denied, don't loop through lower tiers
          if (tierErr.name === 'NotAllowedError' || tierErr.name === 'PermissionDeniedError') {
            break;
          }
        }
      }

      if (!stream) {
        closeFullScreenScanner();
        if (lastErr && (lastErr.name === 'NotAllowedError' || lastErr.name === 'PermissionDeniedError')) {
          showModal('error', 'Camera Permission Blocked', 'Camera access was blocked. Tap the lock/tune icon in your browser address bar to Allow camera access for this site.');
        } else if (lastErr && (lastErr.name === 'NotReadableError' || lastErr.name === 'TrackStartError')) {
          showModal('error', 'Camera Busy', 'The camera sensor is currently locked by another app (such as your phone Camera or Google Lens). Please close background camera apps and try again.');
        } else {
          showModal('error', 'Camera Access Error', (lastErr && lastErr.message) || 'Unable to open camera stream. Please check camera permissions in your settings.');
        }
        return;
      }

      try {
        activeStream = stream;
        scannerVideo.srcObject = activeStream;
        await scannerVideo.play();
        isScanning = true;

        setupCameraCapabilities(activeStream);
        startHintTimer();
        scanAnimationId = requestAnimationFrame(scanTick);
      } catch (playErr) {
        closeFullScreenScanner();
        showModal('error', 'Camera Playback Error', playErr.message || 'Could not start camera feed.');
      }
    }

    function stopCamera() {
      isScanning = false;
      clearHintTimer();
      if (scanAnimationId) {
        cancelAnimationFrame(scanAnimationId);
        scanAnimationId = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
        activeStream = null;
      }
      if (scannerVideo) {
        try {
          scannerVideo.pause();
          scannerVideo.srcObject = null;
        } catch (e) {}
      }
      torchActive = false;
      if (torchCircleIcon) torchCircleIcon.classList.remove('active');
    }

    btnFlipCamera.addEventListener('click', () => {
      currentFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });

    // Setup Zoom & Torch capabilities + Continuous Auto Focus / Auto Exposure
    async function setupCameraCapabilities(stream) {
      const track = stream.getVideoTracks()[0];
      if (!track) return;

      const capabilities = track.getCapabilities ? track.getCapabilities() : {};

      // Enable Continuous Autofocus and Auto Exposure (ISP hardware clarity)
      const advanced = [];
      if (capabilities.focusMode && Array.isArray(capabilities.focusMode) && capabilities.focusMode.includes('continuous')) {
        advanced.push({ focusMode: 'continuous' });
      }
      if (capabilities.exposureMode && Array.isArray(capabilities.exposureMode) && capabilities.exposureMode.includes('continuous')) {
        advanced.push({ exposureMode: 'continuous' });
      }
      if (capabilities.whiteBalanceMode && Array.isArray(capabilities.whiteBalanceMode) && capabilities.whiteBalanceMode.includes('continuous')) {
        advanced.push({ whiteBalanceMode: 'continuous' });
      }
      if (advanced.length > 0) {
        try {
          await track.applyConstraints({ advanced });
        } catch (e) {}
      }

      // Zoom configuration (Fluid 60fps GPU scaling)
      minZoom = 1.0;
      maxZoom = 4.5;
      currentZoom = 1.0;

      // Torch
      if (capabilities.torch) {
        hasTorch = true;
        btnToggleTorch.style.display = 'flex';
      } else {
        hasTorch = false;
        btnToggleTorch.style.display = 'none';
      }

      applyZoom(1.0);
    }

    let zoomHudTimer = null;
    function showZoomHud(val) {
      if (!zoomHud) return;
      zoomHud.textContent = val.toFixed(1) + 'x';
      zoomHud.classList.add('visible');
      if (zoomHudTimer) clearTimeout(zoomHudTimer);
      zoomHudTimer = setTimeout(() => {
        zoomHud.classList.remove('visible');
      }, 850);
    }

    // Ultra-fluid 60fps GPU transform zoom: zero camera HAL stutter or stepped lag
    function applyZoom(targetZoom) {
      currentZoom = Math.max(minZoom, Math.min(maxZoom, targetZoom));
      if (scannerVideo) {
        scannerVideo.style.transform = currentZoom > 1.001 ? 'scale(' + currentZoom + ')' : 'none';
        scannerVideo.style.transformOrigin = 'center 40%';
      }
    }

    // Direct Pinch-to-zoom Touch Handlers on entire full screen view
    let touchStartDist = 0;
    let initialPinchZoom = 1.0;

    fullscreenScanner.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        initialPinchZoom = currentZoom;
      }
    }, { passive: false });

    fullscreenScanner.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && touchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / touchStartDist;
        applyZoom(initialPinchZoom * factor);
        showZoomHud(currentZoom);
      }
    }, { passive: false });

    fullscreenScanner.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) {
        touchStartDist = 0;
      }
    }, { passive: false });

    // Double-tap shortcut to toggle between 1x and 2.2x zoom
    let lastTapTime = 0;
    fullscreenScanner.addEventListener('click', (e) => {
      if (e.target.closest('button') || e.target.closest('.bottom-action-item') || e.target.closest('.scanner-top-left')) return;
      const now = Date.now();
      if (now - lastTapTime < 320) {
        const target = currentZoom > 1.6 ? 1.0 : 2.2;
        applyZoom(target);
        showZoomHud(currentZoom);
      }
      lastTapTime = now;
    });

    // Torch Toggle
    btnToggleTorch.addEventListener('click', async () => {
      const track = activeStream ? activeStream.getVideoTracks()[0] : null;
      if (!track || !hasTorch) return;
      torchActive = !torchActive;
      try {
        await track.applyConstraints({ advanced: [{ torch: torchActive }] });
        if (torchCircleIcon) {
          torchCircleIcon.classList.toggle('active', torchActive);
        }
      } catch (e) {}
    });

    // -------------------------------------------------------------------------
    // Auto-Scan Execution Loop (GPU BarcodeDetector + jsQR Fallback)
    // -------------------------------------------------------------------------

    function playBeep() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } catch (e) {}
    }

    let isProcessingFrame = false;

    async function scanTick() {
      if (!isScanning) return;

      if (scannerVideo.readyState === scannerVideo.HAVE_ENOUGH_DATA && !isProcessingFrame) {
        const now = Date.now();
        if (now - lastScanTime > 100) { // 10 scans/second
          lastScanTime = now;
          isProcessingFrame = true;

          try {
            let detectedText = null;

            // 1. Hardware ML BarcodeDetector directly on the 1080p camera video stream (same engine PhonePe uses)
            if (barcodeDetector) {
              try {
                const barcodes = await barcodeDetector.detect(scannerVideo);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  detectedText = barcodes[0].rawValue;
                }
              } catch (e) {}
            }

            // 2. Fast jsQR fallback on optimized 960px frame if BarcodeDetector is unavailable
            if (!detectedText && typeof jsQR !== 'undefined') {
              const vw = scannerVideo.videoWidth;
              const vh = scannerVideo.videoHeight;
              if (vw && vh) {
                const scale = Math.min(1, 960 / Math.max(vw, vh));
                const cw = Math.round(vw * scale);
                const ch = Math.round(vh * scale);
                if (scannerCanvas.width !== cw || scannerCanvas.height !== ch) {
                  scannerCanvas.width = cw;
                  scannerCanvas.height = ch;
                }
                const ctx = scannerCanvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(scannerVideo, 0, 0, cw, ch);
                const imgData = ctx.getImageData(0, 0, cw, ch);
                const code = jsQR(imgData.data, cw, ch, { inversionAttempts: 'dontInvert' });
                if (code && code.data) {
                  detectedText = code.data;
                }
              }
            }

            if (detectedText) {
              onQrDetected(detectedText);
              return;
            }
          } finally {
            isProcessingFrame = false;
          }
        }
      }

      scanAnimationId = requestAnimationFrame(scanTick);
    }

    function onQrDetected(scannedText) {
      if (!isScanning) return;
      isScanning = false;

      // Haptic & Audio feedback
      if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
      playBeep();

      // Visual scan confirmation
      scannerReticle.classList.add('detected');
      if (scannerHintText) {
        scannerHintText.textContent = 'Verifying Attendance...';
      }

      // Keep scanner overlay up while verifying so underlying form never flashes!
      setTimeout(() => {
        handleScannedPayload(scannedText);
      }, 150);
    }

    // -------------------------------------------------------------------------
    // Native Camera App Fallback Integration
    // -------------------------------------------------------------------------
    let waitingForCameraApp = false;

    function launchCameraApp() {
      // 1. Instantly stop in-app camera to release hardware sensor lock so native Camera app opens with zero lag!
      stopCamera();
      // 2. Clear input value so capturing again triggers change event
      fileCameraInput.value = '';
      waitingForCameraApp = true;
      fileCameraInput.click();
    }

    if (btnOpenCameraApp) {
      btnOpenCameraApp.addEventListener('click', (e) => {
        e.preventDefault();
        launchCameraApp();
      });
    }

    if (btnFallbackCameraApp) {
      btnFallbackCameraApp.addEventListener('click', (e) => {
        e.preventDefault();
        launchCameraApp();
      });
    }

    // Auto-resume camera if user returns to app without capturing photo
    window.addEventListener('focus', () => {
      if (waitingForCameraApp) {
        setTimeout(() => {
          if (waitingForCameraApp) {
            waitingForCameraApp = false;
            if (fullscreenScanner && fullscreenScanner.style.display === 'flex' && !isScanning) {
              startCamera();
            }
          }
        }, 1200);
      }
    });

    // Native Camera / Photo capture handler (Ultra-low memory GPU downscaler + BarcodeDetector + jsQR)
    fileCameraInput.addEventListener('change', async (e) => {
      waitingForCameraApp = false;
      const file = e.target.files && e.target.files[0];
      if (!file) {
        if (fullscreenScanner && fullscreenScanner.style.display === 'flex' && !isScanning) {
          startCamera();
        }
        return;
      }

      showModal('info', 'Scanning QR Photo...', 'Reading image and detecting classroom attendance code...');

      try {
        let detectedText = null;
        let c = null;

        // 1. Ultra-low RAM native downscaling via createImageBitmap (uses < 4MB instead of 250MB)
        if ('createImageBitmap' in window) {
          try {
            const bitmap = await createImageBitmap(file, {
              resizeWidth: 1000,
              resizeQuality: 'medium'
            });
            c = document.createElement('canvas');
            c.width = bitmap.width;
            c.height = bitmap.height;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(bitmap, 0, 0);
            bitmap.close();
          } catch (bmErr) {
            c = null;
          }
        }

        // 2. Standard Image fallback if createImageBitmap is unavailable
        if (!c) {
          const img = new Image();
          const objectUrl = URL.createObjectURL(file);
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = objectUrl;
          });
          URL.revokeObjectURL(objectUrl);

          const MAX_DIM = 1000;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > MAX_DIM || h > MAX_DIM) {
            if (w > h) {
              h = Math.round((h * MAX_DIM) / w);
              w = MAX_DIM;
            } else {
              w = Math.round((w * MAX_DIM) / h);
              h = MAX_DIM;
            }
          }

          c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
        }

        // 3. Native GPU BarcodeDetector (instant & resilient to angles)
        if ('BarcodeDetector' in window) {
          try {
            const detector = new BarcodeDetector({ formats: ['qr_code'] });
            const barcodes = await detector.detect(c);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              detectedText = barcodes[0].rawValue;
            }
          } catch (e) {}
        }

        // 4. jsQR engine fallback on downscaled canvas
        if (!detectedText && typeof jsQR !== 'undefined') {
          const ctx = c.getContext('2d', { willReadFrequently: true });
          const imgData = ctx.getImageData(0, 0, c.width, c.height);
          const qr = jsQR(imgData.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
          if (qr && qr.data) {
            detectedText = qr.data;
          }
        }

        if (detectedText) {
          resultModal.style.display = 'none';
          handleScannedPayload(detectedText);
        } else {
          showModal('error', 'No QR Code Detected', 'Could not detect a clear QR code in this photo. Please make sure the QR code is clearly visible and in focus.');
          if (fullscreenScanner && fullscreenScanner.style.display === 'flex' && !isScanning) {
            startCamera();
          }
        }
      } catch (err) {
        showModal('error', 'Image Read Error', 'Could not process the photo. Please use the live camera scanner.');
        if (fullscreenScanner && fullscreenScanner.style.display === 'flex' && !isScanning) {
          startCamera();
        }
      } finally {
        fileCameraInput.value = '';
      }
    });

    // -------------------------------------------------------------------------
    // Submit Attendance to Backend
    // -------------------------------------------------------------------------

    async function handleScannedPayload(scannedText) {
      let token = '';
      let sessionId = '';

      try {
        if (scannedText.includes('?') && (scannedText.startsWith('http') || scannedText.startsWith('/'))) {
          const u = new URL(scannedText, window.location.origin);
          sessionId = u.searchParams.get('session_id') || u.searchParams.get('s') || '';
          token = u.searchParams.get('token') || u.searchParams.get('t') || '';
        } else {
          token = scannedText.trim();
        }
      } catch (e) {
        token = scannedText.trim();
      }

      if (!token) {
        showModal('error', 'Invalid Code', 'The scanned QR code is missing a valid attendance token.');
        return;
      }

      const profile = getActiveProfile();
      if (!profile) {
        showModal('error', 'Profile Required', 'Please enter your Student ID and Name.');
        return;
      }

      submitAttendance(sessionId, token, profile);
    }

    async function submitAttendance(sessionId, token, profile) {
      if (!isPwaStandalone()) {
        showModal('info', 'App Installation Required', 'Attendance check-in must be submitted through the installed Attendance App to prevent proxying.');
        return;
      }

      // Ensure valid authentication assertion with signature
      if (!currentAssertion || currentAssertion.action !== 'authenticate' || (Date.now() - currentAssertion.timestamp > 300000)) {
        const assertion = await verifyDeviceLock(profile);
        if (!assertion) return;
      }

      const isScannerActive = fullscreenScanner && fullscreenScanner.style.display === 'flex';
      if (!isScannerActive) {
        showModal('info', 'Verifying Attendance...', 'Validating dynamic rotating token and hardware screen lock with server...');
      }

      const payload = {
        session_id: sessionId,
        token: token,
        student_id: profile.id,
        student_name: profile.name,
        device_id: getPersistentDeviceId(),
        hardware_hash: getHardwareChipHash(),
        device_info: navigator.userAgent.substring(0, 100),
        webauthn: currentAssertion,
        is_standalone: true
      };

      // Automatic silent retry with exponential backoff (2-3 attempts)
      const maxRetries = 3;
      let attempt = 0;
      let responseData = null;
      let networkError = null;

      while (attempt < maxRetries) {
        attempt++;
        try {
          if (attempt > 1 && !isScannerActive) {
            showModal('info', 'Connecting...', 'Network blip detected. Retrying check-in (attempt ' + attempt + ' of ' + maxRetries + ')...');
          }

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 6000);

          const res = await fetch('/api/attendance/checkin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (res.ok || res.status < 500) {
            responseData = await res.json();
            networkError = null;
            break;
          } else {
            throw new Error('Server returned error status ' + res.status);
          }
        } catch (err) {
          networkError = err;
          if (attempt < maxRetries) {
            const delay = Math.min(2000, 400 * Math.pow(2, attempt - 1));
            await new Promise(r => setTimeout(r, delay));
          }
        }
      }

      if (networkError && !responseData) {
        if (fullscreenScanner) closeFullScreenScanner();
        showModal('error', 'Network Connection Failed', 'Could not reach attendance server after 3 attempts. Please check your mobile internet and scan again.');
        return;
      }

      const data = responseData;
      if (data.success) {
        showSuccessBadge(
          data.student_name || profile.name,
          data.student_id || profile.id,
          data.course_name,
          data.timestamp
        );
      } else if (data.already_checked_in) {
        showSuccessBadge(
          profile.name,
          profile.id,
          data.course_name,
          data.timestamp || 'Already Recorded'
        );
      } else {
        if (fullscreenScanner) closeFullScreenScanner();
        if (data.device_mismatch) {
          showModal('error', 'Device Mismatch', data.error);
        } else {
          showModal('error', 'Check-in Failed', data.error || 'The QR code rotated before submission. Please scan the live screen again.');
        }
      }
    }

    // Full-Screen Success Badge Controller (Apple / GPay / UPI Styled)
    function showSuccessBadge(studentName, studentId, courseName, timestamp) {
      const overlay = document.getElementById('success-screen-overlay');
      const badgeName = document.getElementById('success-badge-name');
      const badgeUsn = document.getElementById('success-badge-usn');
      const badgeCourse = document.getElementById('success-badge-course');
      const badgeTime = document.getElementById('success-badge-time');

      if (badgeName) badgeName.textContent = studentName || 'Verified Student';
      if (badgeUsn) badgeUsn.textContent = studentId || '';
      if (badgeCourse) badgeCourse.textContent = courseName ? (courseName + ' Attendance') : 'Classroom Attendance';
      if (badgeTime) badgeTime.textContent = timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      // 1. Immediately present green celebration screen on top (z-index: 100001)
      if (overlay) {
        overlay.style.opacity = '1';
        overlay.style.display = 'flex';
      }

      // 2. Close camera and clear modals behind the green overlay (ZERO flicker!)
      if (resultModal) resultModal.style.display = 'none';
      if (fullscreenScanner) closeFullScreenScanner();

      // Audio & Haptic celebration
      playSuccessChime();
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
    }

    function dismissSuccessBadge() {
      const overlay = document.getElementById('success-screen-overlay');
      if (overlay) {
        overlay.style.transition = 'opacity 0.2s ease';
        overlay.style.opacity = '0';
        setTimeout(() => {
          overlay.style.display = 'none';
          overlay.style.opacity = '1';
        }, 200);
      }
    }

    const successScreenOverlay = document.getElementById('success-screen-overlay');
    const btnCloseSuccessBadge = document.getElementById('btn-close-success-badge');
    if (successScreenOverlay) {
      successScreenOverlay.addEventListener('click', () => {
        dismissSuccessBadge();
      });
    }
    if (btnCloseSuccessBadge) {
      btnCloseSuccessBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissSuccessBadge();
      });
    }

    function playSuccessChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
        osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.55);
      } catch (e) {}
    }

    // Modal Display Helper
    function showModal(type, title, desc) {
      resultModalIcon.className = 'modal-icon-circle ' + type;
      if (type === 'success') {
        resultModalIcon.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      } else if (type === 'error') {
        resultModalIcon.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
      } else {
        resultModalIcon.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
      }
      resultModalTitle.textContent = title;
      resultModalDesc.textContent = desc;
      if (resultModalHint) {
        const titleStr = String(title || '');
        const descStr = String(desc || '');
        const isDeviceLockBlock =
          titleStr.includes('Proxy Blocked') ||
          titleStr === 'Device Mismatch' ||
          /already bound|already registered/i.test(descStr);
        resultModalHint.style.display =
          (type === 'error' || type === 'warning') && !isDeviceLockBlock ? 'block' : 'none';
      }
      resultModal.style.display = 'flex';
    }

    btnResultClose.addEventListener('click', () => {
      resultModal.style.display = 'none';
    });

    // -------------------------------------------------------------------------
    // PWA Standalone Detection & Installation Gate
    // -------------------------------------------------------------------------
    let deferredPrompt = null;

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
        } else {
          const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
          if (isIOS) {
            showModal('info', 'Install on iPhone', 'Tap Share (or ...) -> Check Add to Home Screen or More. If still not there, tap Copy URL and open in Safari. Keep Open as Web App ON -> tap Add.');
          } else {
            showModal('info', 'Install on Android', 'Tap the 3 dots (top-right) -> Install app or Add to Home screen.');
          }
        }
      });
    }

    const btnCopyIosUrl = document.getElementById('btn-copy-ios-url');
    if (btnCopyIosUrl) {
      btnCopyIosUrl.addEventListener('click', async () => {
        const studentUrl = window.location.origin + (window.location.pathname || '/student');
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(studentUrl);
            copied = true;
          } catch (e) {}
        }
        if (!copied) {
          try {
            const tmp = document.createElement('textarea');
            tmp.value = studentUrl;
            tmp.setAttribute('readonly', '');
            tmp.style.position = 'fixed';
            tmp.style.opacity = '0';
            document.body.appendChild(tmp);
            tmp.select();
            tmp.setSelectionRange(0, studentUrl.length);
            copied = document.execCommand('copy');
            document.body.removeChild(tmp);
          } catch (e) {}
        }
        if (copied) {
          btnCopyIosUrl.textContent = 'Copied!';
          btnCopyIosUrl.style.color = '#059669';
          btnCopyIosUrl.style.borderColor = '#a7f3d0';
          setTimeout(() => {
            btnCopyIosUrl.textContent = 'Copy URL';
            btnCopyIosUrl.style.color = '#2563eb';
            btnCopyIosUrl.style.borderColor = '#cbd5e1';
          }, 2000);
        } else {
          showModal('info', 'Open in Safari', 'Open Safari and enter: ' + studentUrl);
        }
      });
    }

    function isPwaStandalone() {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                           window.navigator.standalone === true ||
                           document.referrer.includes('android-app://');
      return isStandalone;
    }

    function activateAppViews() {
      if (installGateCard) installGateCard.style.display = 'none';
      if (profileCard) profileCard.style.display = 'block';

      const saved = loadSavedProfile();

      // Check if URL or pending storage has token
      const params = new URLSearchParams(window.location.search);
      let token = params.get('token') || params.get('t');
      let sess = params.get('session_id') || params.get('s');

      if (!token) {
        try {
          const pending = JSON.parse(localStorage.getItem('attendance_pending_scan') || '{}');
          if (pending && (pending.token || pending.t) && (Date.now() - (pending.time || 0) < 300000)) {
            token = pending.token || pending.t;
            sess = pending.session_id || pending.s;
            localStorage.removeItem('attendance_pending_scan');
          }
        } catch (e) {}
      }

      if (token && saved) {
        submitAttendance(sess, token, saved);
      }
    }

    function configureInstallGateByPlatform() {
      const ua = navigator.userAgent || '';
      const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isAndroid = /Android/i.test(ua);
      const apkWrap = document.getElementById('android-apk-wrap');
      const androidRow = document.getElementById('android-guide-row');
      const iosWrap = document.getElementById('ios-guide-wrap');

      if (isIOS) {
        if (apkWrap) apkWrap.style.display = 'none';
        if (androidRow) androidRow.style.display = 'none';
      } else if (isAndroid) {
        if (iosWrap) iosWrap.style.display = 'none';
        if (androidRow) {
          androidRow.style.borderBottom = 'none';
          androidRow.style.marginBottom = '0';
          androidRow.style.paddingBottom = '0';
        }
        return false;
      }
      return true;
    }

    let iosGuideTimer = null;
    function startIosInstallGuideLoop() {
      const rows = Array.from(document.querySelectorAll('#ios-guide-steps .ios-guide-row'));
      if (!rows.length || iosGuideTimer) return;
      let idx = 0;
      iosGuideTimer = setInterval(() => {
        idx = (idx + 1) % rows.length;
        rows.forEach((row, i) => {
          row.style.opacity = i === idx ? '1' : '0.65';
          const icon = row.querySelector('.ios-guide-icon');
          if (icon) icon.classList.toggle('active', i === idx);
        });
      }, 2200);
    }

    // Initialize
    window.addEventListener('DOMContentLoaded', () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          for (const reg of regs) reg.update();
        });
      }
      loadSavedProfile();

      const params = new URLSearchParams(window.location.search);
      const token = params.get('token') || params.get('t');
      const sess = params.get('session_id') || params.get('s');
      if (token) {
        try {
          localStorage.setItem('attendance_pending_scan', JSON.stringify({ token, session_id: sess, time: Date.now() }));
        } catch (e) {}
      }

      if (!isPwaStandalone()) {
        if (installGateCard) installGateCard.style.display = 'block';
        if (profileCard) profileCard.style.display = 'none';
        if (configureInstallGateByPlatform()) {
          startIosInstallGuideLoop();
        }
      } else {
        activateAppViews();
      }
    });
  </script>
</body>
</html>`;
}
