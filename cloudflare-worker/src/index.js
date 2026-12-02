/**
 * Live Classroom Attendance System - Cloudflare Worker
 * Fully persistent on Cloudflare D1 with zero-loss on reload.
 */

import QRCode from 'qrcode';
import { getLecturerHtml } from './lecturer_html.js';
import { getStudentHtml } from './student_html.js';
import { getManifestJson, getServiceWorkerJs, getAppIconSvg } from './manifest_sw.js';
import { getIconPng192, getIconPng512 } from './assets_png.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatIST(isoOrEpoch) {
  if (!isoOrEpoch) return '';
  let d;
  if (typeof isoOrEpoch === 'number') {
    d = isoOrEpoch < 1e11 ? new Date(isoOrEpoch * 1000) : new Date(isoOrEpoch);
  } else {
    let s = String(isoOrEpoch).trim();
    if (!s.includes('Z') && !s.includes('+')) {
      s = s.replace(' ', 'T') + 'Z';
    }
    d = new Date(s);
  }
  if (isNaN(d.getTime())) return String(isoOrEpoch);

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(d) + ' IST';
}

async function hashPasswordPbkdf2(plainText, salt = null) {
  const saltBytes = salt || crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(plainText),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('');
  const saltHex = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');
  return `pbkdf2:100000:${saltHex}:${hashHex}`;
}

async function hashPasswordLegacy(plainText) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText + ':salt_attendance_2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPassword(plainText, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('pbkdf2:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 4) return false;
    const iterations = parseInt(parts[1], 10);
    const saltHex = parts[2];
    const expectedHashHex = parts[3];
    if (!/^[0-9a-f]{32}$/i.test(saltHex)) return false;
    const saltBytes = new Uint8Array(saltHex.match(/.{1,2}/g).map(b => parseInt(b, 16)));

    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(plainText),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );
    const hashHex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex === expectedHashHex;
  }
  const legacyHash = await hashPasswordLegacy(plainText);
  return storedHash === legacyHash;
}

async function generateQrSvg(url) {
  try {
    return await QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'L',
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    return '<svg><text>Error generating QR code</text></svg>';
  }
}

function isValidUsn(usn) {
  if (typeof usn !== 'string') return false;
  const clean = usn.trim().toUpperCase();
  // USN must be exactly 10 alphanumeric characters and contain both letters and digits (e.g. 1BY24CS001)
  return clean.length === 10 && /^[0-9A-Z]{10}$/.test(clean) && /[0-9]/.test(clean) && /[A-Z]/.test(clean);
}

function parseCookies(request) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const cookies = {};
  cookieHeader.split(';').forEach((part) => {
    const [name, ...rest] = part.trim().split('=');
    if (name) {
      cookies[name] = decodeURIComponent(rest.join('='));
    }
  });
  return cookies;
}

async function isLecturerAuthenticated(request, env) {
  const cookies = parseCookies(request);
  const token = cookies['lecturer_token'];
  if (!token) return false;

  try {
    const now = Date.now() / 1000;
    const row = await env.DB.prepare(
      'SELECT token FROM lecturer_sessions WHERE token = ? AND expires_at > ?'
    ).bind(token, now).first();
    return !!row;
  } catch (e) {
    return false;
  }
}

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...headers
    }
  });
}

function isManualCheckin(deviceInfo) {
  if (!deviceInfo) return false;
  const d = String(deviceInfo).toLowerCase();
  return d.includes('manual lecturer') || d.includes('manual entry') || d.includes('manual toggle') || d.includes('manual edit') || d.includes('manual');
}

async function getSessionLiveRoster(env, sessionId, courseName, section) {
  // 1. Fetch checked-in records for this session
  const { results: records } = await env.DB.prepare(
    `SELECT student_id, student_name, device_info, checked_in_at
     FROM attendance_records
     WHERE session_id = ?
     ORDER BY checked_in_at DESC`
  ).bind(sessionId).all();

  const recordMap = new Map();
  (records || []).forEach(r => {
    recordMap.set(r.student_id, r);
  });

  // 2. Fetch master enrolled students for this course & section
  let enrolledStudents = [];
  if (courseName && section) {
    const { results: enrolled } = await env.DB.prepare(
      `SELECT student_id, student_name
       FROM course_students
       WHERE course_name = ? AND section = ?
       ORDER BY student_id ASC`
    ).bind(courseName, section).all();
    enrolledStudents = enrolled || [];
  }

  const topRoster = []; // Enrolled students: absentees + manual lecturer entries in original enrolled order
  const qrAttendees = []; // Students who physically scanned the QR code go to the bottom
  const handledIds = new Set();

  for (const st of enrolledStudents) {
    handledIds.add(st.student_id);
    if (recordMap.has(st.student_id)) {
      const rec = recordMap.get(st.student_id);
      const isManual = isManualCheckin(rec.device_info);

      const entry = {
        student_id: st.student_id,
        student_name: rec.student_name || st.student_name,
        status: 'present',
        is_manual: isManual,
        device_info: rec.device_info || (isManual ? 'Manual Lecturer Entry' : 'Mobile Web Client'),
        checked_in_at: formatIST(rec.checked_in_at)
      };

      if (isManual) {
        // Lecturer manually marked: keep in place in original enrolled order
        topRoster.push(entry);
      } else {
        // Scanned QR code: move to bottom
        qrAttendees.push(entry);
      }
    } else {
      topRoster.push({
        student_id: st.student_id,
        student_name: st.student_name,
        status: 'absent',
        is_manual: false,
        device_info: null,
        checked_in_at: null
      });
    }
  }

  // Any students who checked in but were not pre-enrolled
  for (const [sId, rec] of recordMap.entries()) {
    if (!handledIds.has(sId)) {
      const isManual = isManualCheckin(rec.device_info);
      const entry = {
        student_id: sId,
        student_name: rec.student_name,
        status: 'present',
        is_manual: isManual,
        device_info: rec.device_info || (isManual ? 'Manual Lecturer Entry' : 'Mobile Web Client'),
        checked_in_at: formatIST(rec.checked_in_at)
      };
      if (isManual) {
        topRoster.push(entry);
      } else {
        qrAttendees.push(entry);
      }
    }
  }

  // Enrolled list (absentees + manual marks) stays in-place at top; only QR scans go to the bottom
  const unifiedRoster = [...topRoster, ...qrAttendees];

  return {
    roster: unifiedRoster,
    present_count: recordMap.size,
    enrolled_count: enrolledStudents.length,
    absent_count: topRoster.filter(r => r.status === 'absent').length
  };
}

function escapeCsv(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  const trimmed = str.trimStart();
  if (trimmed.length > 0 && ['=', '+', '-', '@', '\t', '\r'].includes(trimmed[0])) {
    str = "'" + str;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ---------------------------------------------------------------------------
// WebAuthn Cryptographic Helpers & Challenge Freshness Verification
// ---------------------------------------------------------------------------

let memoryHmacSecret = null;

async function getChallengeHmacKey(env) {
  let secret = env.CHALLENGE_SECRET || env.TURNSTILE_SECRET;
  if (!secret) {
    if (memoryHmacSecret) {
      secret = memoryHmacSecret;
    } else if (env && env.DB) {
      try {
        const row = await env.DB.prepare("SELECT value FROM app_settings WHERE key = 'hmac_challenge_secret'").first();
        if (row && row.value) {
          secret = row.value;
          memoryHmacSecret = secret;
        } else {
          const randomBytes = new Uint8Array(32);
          crypto.getRandomValues(randomBytes);
          secret = Array.from(randomBytes).map(b => b.toString(16).padStart(2, '0')).join('');
          await env.DB.prepare(
            `INSERT INTO app_settings (key, value) VALUES ('hmac_challenge_secret', ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value`
          ).bind(secret).run();
          memoryHmacSecret = secret;
        }
      } catch (e) {
        secret = memoryHmacSecret || ('ephemeral_' + crypto.randomUUID());
        memoryHmacSecret = secret;
      }
    } else {
      secret = memoryHmacSecret || ('ephemeral_' + crypto.randomUUID());
      memoryHmacSecret = secret;
    }
  }

  return await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function createSignedChallenge(studentId, env) {
  const ts = Date.now();
  const nonce = crypto.randomUUID().substring(0, 8);
  const data = `${studentId}:${ts}:${nonce}`;
  const key = await getChallengeHmacKey(env);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const sigHex = Array.from(new Uint8Array(sigBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return new TextEncoder().encode(`${data}:${sigHex}`);
}

async function verifySignedChallenge(challengeStr, expectedStudentId, env, maxAgeSeconds = 300) {
  if (!challengeStr || typeof challengeStr !== 'string') return false;
  const parts = challengeStr.split(':');
  if (parts.length !== 4) return false;
  const [sId, tsStr, nonce, sigHex] = parts;
  if (sId !== expectedStudentId) return false;
  const ts = parseInt(tsStr, 10);
  if (isNaN(ts)) return false;
  const now = Date.now();
  if ((now - ts) > (maxAgeSeconds * 1000) || (ts - now) > 60000) return false;
  const data = `${sId}:${tsStr}:${nonce}`;
  const key = await getChallengeHmacKey(env);
  if (!/^[0-9a-f]{64}$/i.test(sigHex)) return false;
  const sigBytes = new Uint8Array(sigHex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
  return await crypto.subtle.verify('HMAC', key, sigBytes, new TextEncoder().encode(data));
}

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64ToBuffer(b64url) {
  let b64 = String(b64url).replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function derToRawSignature(der) {
  if (der.byteLength === 64) return der;
  const bytes = new Uint8Array(der);
  let offset = 2;
  if (bytes[offset] !== 0x02) return der;
  offset++;
  const rLen = bytes[offset++];
  let r = bytes.subarray(offset, offset + rLen);
  offset += rLen;
  if (bytes[offset] !== 0x02) return der;
  offset++;
  const sLen = bytes[offset++];
  let s = bytes.subarray(offset, offset + sLen);

  while (r.length > 32 && r[0] === 0) r = r.subarray(1);
  while (s.length > 32 && s[0] === 0) s = s.subarray(1);

  const raw = new Uint8Array(64);
  raw.set(r, 32 - r.length);
  raw.set(s, 64 - s.length);
  return raw.buffer;
}

let tablesInitialized = false;
async function ensureTables(env) {
  if (tablesInitialized || !env || !env.DB) return;
  try {
    await env.DB.exec(`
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
      CREATE UNIQUE INDEX IF NOT EXISTS idx_records_session_device ON attendance_records(session_id, device_id);
    `);
    tablesInitialized = true;
  } catch (err) {
    // If already exists or error, continue
    tablesInitialized = true;
  }
}

async function getGracePeriodSeconds(env) {
  try {
    const row = await env.DB.prepare("SELECT value FROM app_settings WHERE key = 'token_grace_seconds'").first();
    if (row && row.value !== null && row.value !== undefined) {
      const val = parseFloat(row.value);
      if (!isNaN(val) && val >= 0) return val;
    }
  } catch (e) {}
  return 2.0; // Default 2.0s extra
}

// ---------------------------------------------------------------------------
// Main Worker Fetch Handler
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env, ctx) {
    await ensureTables(env);
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;
    const origin = url.origin;

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Device-Id'
        }
      });
    }

    // -------------------------------------------------------------------------
    // Static PWA & Asset Routes
    // -------------------------------------------------------------------------

    // Android TWA Digital Asset Links (for full-screen kiosk standalone mode)
    if (pathname === '/.well-known/assetlinks.json' && method === 'GET') {
      return new Response(JSON.stringify([{
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "ci.us.mylo.attendance",
          sha256_cert_fingerprints: [
            "C3:75:28:9A:46:6A:B0:11:AF:AE:BC:DC:B1:9B:26:44:87:FE:B6:C0:A5:18:21:79:FE:9D:5C:21:23:16:B1:79"
          ]
        }
      }]), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    }

    // Android APK Download Fallback
    if ((pathname === '/download/attendance.apk' || pathname === '/download/app.apk') && method === 'GET') {
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status === 200) {
          const headers = new Headers(assetRes.headers);
          headers.set('Content-Type', 'application/vnd.android.package-archive');
          headers.set('Content-Disposition', 'attachment; filename="attendance.apk"');
          return new Response(assetRes.body, {
            status: 200,
            headers
          });
        }
      }
    }

    if (pathname === '/manifest.json') {
      return new Response(getManifestJson(), {
        headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' }
      });
    }

    if (pathname === '/sw.js') {
      return new Response(getServiceWorkerJs(), {
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0'
        }
      });
    }

    if (pathname === '/ui/assets/icon-192.png') {
      return new Response(getIconPng192(), {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=604800, immutable'
        }
      });
    }

    if (pathname === '/ui/assets/icon-512.png') {
      return new Response(getIconPng512(), {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=604800, immutable'
        }
      });
    }

    if (
      pathname === '/ui/assets/icon-192.svg' ||
      pathname === '/favicon.ico' ||
      pathname === '/favicon.svg'
    ) {
      return new Response(getAppIconSvg(192), {
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=86400'
        }
      });
    }

    if (pathname === '/ui/assets/icon-512.svg') {
      return new Response(getAppIconSvg(512), {
        headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' }
      });
    }

    // -------------------------------------------------------------------------
    // Student Check-in & Scanner Views
    // -------------------------------------------------------------------------

    if (
      pathname === '/student' ||
      pathname === '/attendance/student' ||
      pathname === '/attendance/checkin'
    ) {
      return new Response(getStudentHtml(), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Content-Security-Policy': "frame-ancestors 'none';"
        }
      });
    }

    // -------------------------------------------------------------------------
    // Lecturer UI
    // -------------------------------------------------------------------------

    if (pathname === '/' || pathname === '/lecturer') {
      const isAuth = await isLecturerAuthenticated(request, env);
      return new Response(getLecturerHtml(isAuth, env.TURNSTILE_SITEKEY || '0x4AAAAAAGL70rSE2dTFUbdD'), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Content-Security-Policy': "frame-ancestors 'none';"
        }
      });
    }

    // -------------------------------------------------------------------------
    // Authentication Endpoints
    // -------------------------------------------------------------------------

    if (pathname === '/api/auth/login' && method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return jsonResponse({ success: false, error: 'Invalid JSON body.' }, 400);
      }

      // Cloudflare Turnstile Bot Verification
      const turnstileSecret = env.TURNSTILE_SECRET;
      if (turnstileSecret) {
        const turnstileToken = String(body['cf-turnstile-response'] || body.turnstile_token || '').trim();
        if (!turnstileToken) {
          return jsonResponse({
            success: false,
            error: 'Bot verification required. Please complete security check.'
          }, 403);
        }

        const clientIp = request.headers.get('CF-Connecting-IP') || '';
        try {
          const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              secret: turnstileSecret,
              response: turnstileToken,
              remoteip: clientIp
            })
          });
          const verifyData = await verifyRes.json();
          if (!verifyData.success) {
            return jsonResponse({
              success: false,
              error: 'Security challenge failed or expired. Please refresh and try again.'
            }, 403);
          }
        } catch (err) {
          console.error('Turnstile verification error:', err);
          return jsonResponse({ success: false, error: 'Security challenge service error.' }, 403);
        }
      }

      const inputUser = String(body.username || 'lecturer').trim();
      const inputPass = String(body.password || body.pin || '').trim();

      // Check D1 lecturer_auth table
      let authRow = await env.DB.prepare(
        'SELECT id, username, password_hash FROM lecturer_auth LIMIT 1'
      ).first();

      if (!authRow) {
        // Initialize default credentials
        const defaultHash = await hashPasswordPbkdf2('123456');
        await env.DB.prepare(
          'INSERT INTO lecturer_auth (id, username, password_hash) VALUES (?, ?, ?)'
        ).bind('primary', 'lecturer', defaultHash).run();
        authRow = { id: 'primary', username: 'lecturer', password_hash: defaultHash };
      }

      const isUsernameMatch = authRow.username.toLowerCase() === inputUser.toLowerCase();
      const isPasswordMatch = await verifyPassword(inputPass, authRow.password_hash);

      if (!isUsernameMatch || !isPasswordMatch) {
        return jsonResponse({ success: false, error: 'Incorrect User ID or Password.' }, 401);
      }

      // Automatically upgrade legacy SHA-256 hash to PBKDF2 in D1 on successful login
      if (!authRow.password_hash.startsWith('pbkdf2:')) {
        try {
          const upgradedHash = await hashPasswordPbkdf2(inputPass);
          await env.DB.prepare(
            'UPDATE lecturer_auth SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
          ).bind(upgradedHash, authRow.id).run();
        } catch (e) {}
      }

      const sessionToken = crypto.randomUUID();
      const expiresAt = (Date.now() / 1000) + (7 * 24 * 3600); // 7 days

      await env.DB.prepare(
        'INSERT INTO lecturer_sessions (token, username, expires_at) VALUES (?, ?, ?)'
      ).bind(sessionToken, authRow.username, expiresAt).run();

      const cookie = `lecturer_token=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure`;
      return jsonResponse({ success: true, message: 'Logged in successfully.' }, 200, {
        'Set-Cookie': cookie
      });
    }

    // Reset User ID & Password
    if (pathname === '/api/auth/reset-credentials' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const curPass = String(body.current_password || '').trim();
      const newUsername = String(body.new_username || '').trim();
      const newPass = String(body.new_password || '').trim();

      if (!newUsername || !newPass) {
        return jsonResponse({ success: false, error: 'New User ID and Password cannot be empty.' }, 400);
      }

      const authRow = await env.DB.prepare(
        'SELECT id, username, password_hash FROM lecturer_auth LIMIT 1'
      ).first();

      const isCurValid = await verifyPassword(curPass, authRow ? authRow.password_hash : '');
      if (authRow && !isCurValid) {
        return jsonResponse({ success: false, error: 'Current password is incorrect.' }, 401);
      }

      const newHash = await hashPasswordPbkdf2(newPass);
      if (authRow) {
        await env.DB.prepare(
          'UPDATE lecturer_auth SET username = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
        ).bind(newUsername, newHash, authRow.id).run();
      } else {
        await env.DB.prepare(
          'INSERT INTO lecturer_auth (id, username, password_hash) VALUES (?, ?, ?)'
        ).bind('primary', newUsername, newHash).run();
      }

      // Revoke all existing sessions so any old/compromised tokens are invalidated
      const oldUsername = authRow ? authRow.username : 'lecturer';
      await env.DB.prepare(
        'DELETE FROM lecturer_sessions WHERE username = ? OR username = ?'
      ).bind(oldUsername, newUsername).run();

      // Issue a fresh, clean session token for this browser
      const newSessionToken = crypto.randomUUID();
      const newExpiresAt = (Date.now() / 1000) + (7 * 24 * 3600);
      await env.DB.prepare(
        'INSERT INTO lecturer_sessions (token, username, expires_at) VALUES (?, ?, ?)'
      ).bind(newSessionToken, newUsername, newExpiresAt).run();

      const newCookie = `lecturer_token=${newSessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800; Secure`;
      return jsonResponse({
        success: true,
        message: 'Credentials updated successfully. All other active sessions have been revoked.'
      }, 200, {
        'Set-Cookie': newCookie
      });
    }

    // QR Grace Period Settings
    if (pathname === '/api/attendance/settings/grace-period' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }
      const grace = await getGracePeriodSeconds(env);
      return jsonResponse({ success: true, grace_period_seconds: grace });
    }

    if (pathname === '/api/attendance/settings/grace-period' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }
      let body = {};
      try { body = await request.json(); } catch (e) {}
      const grace = Math.max(0, parseFloat(body.grace_period_seconds !== undefined ? body.grace_period_seconds : 2.0) || 0);

      await env.DB.prepare(`
        INSERT INTO app_settings (key, value) VALUES ('token_grace_seconds', ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
      `).bind(String(grace)).run();

      return jsonResponse({
        success: true,
        message: 'QR grace buffer updated successfully.',
        grace_period_seconds: grace
      });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = parseCookies(request);
      const token = cookies['lecturer_token'];
      if (token) {
        await env.DB.prepare('DELETE FROM lecturer_sessions WHERE token = ?').bind(token).run();
      }
      return jsonResponse({ success: true }, 200, {
        'Set-Cookie': 'lecturer_token=; Path=/; HttpOnly; Max-Age=0; Secure'
      });
    }

    if (pathname === '/api/auth/check' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      let username = 'Lecturer';
      if (isAuth) {
        try {
          const cookies = parseCookies(request);
          const token = cookies['lecturer_token'];
          const sess = await env.DB.prepare('SELECT username FROM lecturer_sessions WHERE token = ?').bind(token).first();
          if (sess && sess.username) {
            username = sess.username;
          } else {
            const authRow = await env.DB.prepare('SELECT username FROM lecturer_auth LIMIT 1').first();
            if (authRow && authRow.username) username = authRow.username;
          }
        } catch (e) {}
      }
      return jsonResponse({ authenticated: isAuth, username });
    }

    // -------------------------------------------------------------------------
    // Registered Classes Management
    // -------------------------------------------------------------------------

    if (pathname === '/api/classes' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      const { results: classes } = await env.DB.prepare(
        'SELECT id, course_name, section_name, created_at FROM registered_classes ORDER BY course_name ASC, section_name ASC'
      ).all();

      return jsonResponse({ success: true, classes: classes || [] });
    }

    if (pathname === '/api/classes/create' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const courseName = (body.course_name || '').trim();
      const sectionName = (body.section_name || '').trim();

      if (!courseName || !sectionName) {
        return jsonResponse({ success: false, error: 'Both Course Name and Section Name are required.' }, 400);
      }

      const id = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO registered_classes (id, course_name, section_name) VALUES (?, ?, ?)
         ON CONFLICT(course_name, section_name) DO NOTHING`
      ).bind(id, courseName, sectionName).run();

      return jsonResponse({ success: true, id, course_name: courseName, section_name: sectionName });
    }

    if (pathname === '/api/classes/delete' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const id = body.id;
      if (id) {
        await env.DB.prepare('DELETE FROM registered_classes WHERE id = ?').bind(id).run();
      }
      return jsonResponse({ success: true });
    }

    // Get all classes (combining registered classes and past sessions) for the Attendance Sheets viewer
    if (pathname === '/api/attendance/classes' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      const { results: past } = await env.DB.prepare(
        `SELECT course_name, section, COUNT(id) as total_sessions, MAX(created_at) as last_session
         FROM attendance_sessions
         GROUP BY course_name, section
         ORDER BY course_name ASC, section ASC`
      ).all();

      const { results: reg } = await env.DB.prepare(
        'SELECT course_name, section_name as section FROM registered_classes ORDER BY course_name ASC, section_name ASC'
      ).all();

      const classMap = new Map();
      (past || []).forEach((p) => {
        const key = `${p.course_name}:::${p.section}`;
        classMap.set(key, {
          course_name: p.course_name,
          section: p.section,
          total_sessions: p.total_sessions || 0,
          last_session: p.last_session ? formatIST(p.last_session) : null
        });
      });

      (reg || []).forEach((r) => {
        const key = `${r.course_name}:::${r.section}`;
        if (!classMap.has(key)) {
          classMap.set(key, {
            course_name: r.course_name,
            section: r.section,
            total_sessions: 0,
            last_session: null
          });
        }
      });

      return jsonResponse({
        success: true,
        classes: Array.from(classMap.values())
      });
    }

    // -------------------------------------------------------------------------
    // Attendance Session Management (Default 5s, min 2s)
    // -------------------------------------------------------------------------

    // Start Session
    if (pathname === '/api/attendance/session/start' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const courseName = (body.course_name || '').trim();
      const section = (body.section || '').trim();
      if (!courseName || !section) {
        return jsonResponse({ success: false, error: 'Course name and section are required. Please register a class first.' }, 400);
      }
      // Default to 5 seconds, allow user to set down to 2 seconds
      const rotationInterval = Math.max(2, parseInt(body.rotation_interval) || 5);

      // Discard any accidental empty (0-record) active sessions before closing remaining active ones
      await env.DB.prepare(
        `DELETE FROM attendance_tokens
         WHERE session_id IN (
           SELECT id FROM attendance_sessions
           WHERE is_active = 1
             AND NOT EXISTS (SELECT 1 FROM attendance_records r WHERE r.session_id = attendance_sessions.id)
         )`
      ).run();
      await env.DB.prepare(
        `DELETE FROM attendance_sessions
         WHERE is_active = 1
           AND NOT EXISTS (SELECT 1 FROM attendance_records r WHERE r.session_id = attendance_sessions.id)`
      ).run();

      // End any remaining active sessions that have recorded attendance
      await env.DB.prepare(
        'UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP WHERE is_active = 1'
      ).run();

      const sessionId = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO attendance_sessions (id, course_name, section, rotation_interval, is_active)
         VALUES (?, ?, ?, ?, 1)`
      ).bind(sessionId, courseName, section, rotationInterval).run();

      // First token
      const initialToken = crypto.randomUUID().substring(0, 12);
      const expiresAt = (Date.now() / 1000) + rotationInterval;

      await env.DB.prepare(
        'INSERT INTO attendance_tokens (session_id, token, expires_at) VALUES (?, ?, ?)'
      ).bind(sessionId, initialToken, expiresAt).run();

      const checkinUrl = `${origin}/student?t=${initialToken}`;
      const qrSvg = await generateQrSvg(checkinUrl);

      return jsonResponse({
        success: true,
        session_id: sessionId,
        course_name: courseName,
        section: section,
        rotation_interval: rotationInterval,
        current_token: initialToken,
        expires_at: expiresAt,
        seconds_remaining: rotationInterval,
        checkin_url: checkinUrl,
        qr_svg: qrSvg
      });
    }

    // Rotate Token
    if (pathname === '/api/attendance/session/rotate' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      let targetSessionId = body.session_id;
      let sess;

      if (targetSessionId) {
        sess = await env.DB.prepare(
          'SELECT * FROM attendance_sessions WHERE id = ? AND is_active = 1'
        ).bind(targetSessionId).first();
      } else {
        sess = await env.DB.prepare(
          'SELECT * FROM attendance_sessions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1'
        ).first();
      }

      if (!sess) {
        return jsonResponse({ success: false, error: 'No active session found.' }, 404);
      }

      const newToken = crypto.randomUUID().substring(0, 12);
      const interval = Math.max(2, sess.rotation_interval || 5);
      const expiresAt = (Date.now() / 1000) + interval;

      await env.DB.prepare(
        'INSERT INTO attendance_tokens (session_id, token, expires_at) VALUES (?, ?, ?)'
      ).bind(sess.id, newToken, expiresAt).run();

      const checkinUrl = `${origin}/student?t=${newToken}`;
      const qrSvg = await generateQrSvg(checkinUrl);

      // Fetch live roster (absentees first, then present students)
      const rosterData = await getSessionLiveRoster(env, sess.id, sess.course_name, sess.section);

      return jsonResponse({
        success: true,
        session_id: sess.id,
        new_token: newToken,
        expires_at: expiresAt,
        seconds_remaining: interval,
        checkin_url: checkinUrl,
        qr_svg: qrSvg,
        present_count: rosterData.present_count,
        enrolled_count: rosterData.enrolled_count,
        absent_count: rosterData.absent_count,
        roster: rosterData.roster
      });
    }

    // Get Active Session (auto-refreshes expired tokens and fetches roster)
    if (pathname === '/api/attendance/session/active' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      const sess = await env.DB.prepare(
        'SELECT * FROM attendance_sessions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1'
      ).first();

      if (!sess) {
        return jsonResponse({ success: true, active: false, message: 'No active session.' });
      }

      const sessionId = sess.id;
      const interval = Math.max(2, sess.rotation_interval || 5);
      const now = Date.now() / 1000;

      // Latest token
      const latestTokenRow = await env.DB.prepare(
        'SELECT token, expires_at FROM attendance_tokens WHERE session_id = ? ORDER BY id DESC LIMIT 1'
      ).bind(sessionId).first();

      let currentToken;
      let expiresAt;
      let qrSvg;
      let checkinUrl;

      if (!latestTokenRow || latestTokenRow.expires_at <= now) {
        currentToken = crypto.randomUUID().substring(0, 12);
        expiresAt = now + interval;
        await env.DB.prepare(
          'INSERT INTO attendance_tokens (session_id, token, expires_at) VALUES (?, ?, ?)'
        ).bind(sessionId, currentToken, expiresAt).run();
        checkinUrl = `${origin}/student?t=${currentToken}`;
        qrSvg = await generateQrSvg(checkinUrl);
      } else {
        currentToken = latestTokenRow.token;
        expiresAt = latestTokenRow.expires_at;
        checkinUrl = `${origin}/student?t=${currentToken}`;
        qrSvg = await generateQrSvg(checkinUrl);
      }

      // Fetch live roster (absentees first, then present students)
      const rosterData = await getSessionLiveRoster(env, sessionId, sess.course_name, sess.section);

      return jsonResponse({
        success: true,
        active: true,
        session_id: sessionId,
        course_name: sess.course_name,
        section: sess.section,
        rotation_interval: interval,
        current_token: currentToken,
        expires_at: expiresAt,
        seconds_remaining: Math.max(0, Math.ceil(expiresAt - now)),
        checkin_url: checkinUrl,
        qr_svg: qrSvg,
        present_count: rosterData.present_count,
        enrolled_count: rosterData.enrolled_count,
        absent_count: rosterData.absent_count,
        roster: rosterData.roster
      });
    }

    // End Session
    if (pathname === '/api/attendance/session/end' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      let targetId = body.session_id;
      if (!targetId) {
        const row = await env.DB.prepare(
          'SELECT id FROM attendance_sessions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1'
        ).first();
        if (row) targetId = row.id;
      }

      let sess = null;
      if (targetId) {
        sess = await env.DB.prepare(
          'SELECT id, course_name, section FROM attendance_sessions WHERE id = ?'
        ).bind(targetId).first();
      }

      if (targetId) {
        await env.DB.prepare(
          'UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP WHERE id = ?'
        ).bind(targetId).run();
      } else {
        await env.DB.prepare(
          'UPDATE attendance_sessions SET is_active = 0, ended_at = CURRENT_TIMESTAMP WHERE is_active = 1'
        ).run();
      }

      let totalPresent = 0;
      let totalEnrolled = 0;
      let totalAbsent = 0;
      let courseName = sess ? sess.course_name : '';
      let section = sess ? sess.section : '';

      // Only when session is stopped properly, write attendees to permanent course_students roster
      if (targetId && courseName && section) {
        await env.DB.prepare(`
          INSERT INTO course_students (course_name, section, student_id, student_name)
          SELECT DISTINCT ?, ?, student_id, student_name
          FROM attendance_records
          WHERE session_id = ?
          ON CONFLICT(course_name, section, student_id) DO UPDATE SET
            student_name = excluded.student_name,
            updated_at = CURRENT_TIMESTAMP
        `).bind(courseName, section, targetId).run();
      }

      if (targetId) {
        const cntRow = await env.DB.prepare(
          'SELECT COUNT(*) as cnt FROM attendance_records WHERE session_id = ?'
        ).bind(targetId).first();
        if (cntRow) totalPresent = cntRow.cnt;
      }

      if (courseName && section) {
        const enrolledRow = await env.DB.prepare(
          'SELECT COUNT(*) as cnt FROM course_students WHERE course_name = ? AND section = ?'
        ).bind(courseName, section).first();
        if (enrolledRow) totalEnrolled = enrolledRow.cnt;
      }

      if (totalEnrolled > 0) {
        totalAbsent = Math.max(0, totalEnrolled - totalPresent);
      }

      return jsonResponse({
        success: true,
        message: `Attendance session closed (${totalPresent} students recorded).`,
        session_id: targetId,
        course_name: courseName,
        section: section,
        total_present: totalPresent,
        total_enrolled: totalEnrolled,
        total_absent: totalAbsent,
        attendance_percentage: totalEnrolled > 0 ? Math.round((totalPresent / totalEnrolled) * 100) : (totalPresent > 0 ? 100 : 0),
        export_url: targetId ? `/api/attendance/export?session_id=${targetId}` : null
      });
    }

    // Abort Session (discard accidental session without saving records)
    if (pathname === '/api/attendance/session/abort' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      let targetId = body.session_id;
      if (!targetId) {
        const row = await env.DB.prepare(
          'SELECT id FROM attendance_sessions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1'
        ).first();
        if (row) targetId = row.id;
      }

      if (targetId) {
        await env.DB.prepare('DELETE FROM attendance_records WHERE session_id = ?').bind(targetId).run();
        await env.DB.prepare('DELETE FROM attendance_tokens WHERE session_id = ?').bind(targetId).run();
        await env.DB.prepare('DELETE FROM attendance_sessions WHERE id = ?').bind(targetId).run();
      } else {
        await env.DB.prepare('DELETE FROM attendance_sessions WHERE is_active = 1').run();
      }

      return jsonResponse({
        success: true,
        message: 'Attendance session aborted and discarded.'
      });
    }

    // Delete Past Attendance Session (Column deletion from Ledger)
    if (pathname === '/api/attendance/session/delete' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const sessionId = (body.session_id || '').trim();
      if (!sessionId) {
        return jsonResponse({ success: false, error: 'Session ID is required.' }, 400);
      }

      await env.DB.prepare('DELETE FROM attendance_records WHERE session_id = ?').bind(sessionId).run();
      await env.DB.prepare('DELETE FROM attendance_tokens WHERE session_id = ?').bind(sessionId).run();
      await env.DB.prepare('DELETE FROM attendance_sessions WHERE id = ?').bind(sessionId).run();

      return jsonResponse({
        success: true,
        message: 'Class session and all associated attendance records deleted successfully.'
      });
    }

    // -------------------------------------------------------------------------
    // Student WebAuthn Challenge & Registration Status
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/student/webauthn-challenge' && method === 'GET') {
      let studentId = (url.searchParams.get('student_id') || '').trim().toUpperCase();
      if (!studentId) {
        return jsonResponse({ success: false, error: 'Student ID (USN) is required.' }, 400);
      }
      if (!isValidUsn(studentId)) {
        return jsonResponse({ success: false, error: 'Student ID (USN) must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).' }, 400);
      }

      let credRow = await env.DB.prepare(
        'SELECT credential_id, public_key, algorithm FROM student_credentials WHERE student_id = ?'
      ).bind(studentId).first();

      let updatedStudentId = null;
      if (!credRow) {
        // Check if studentId was renamed to a new USN by lecturer
        try {
          const renameRow = await env.DB.prepare(
            'SELECT value FROM app_settings WHERE key = ?'
          ).bind(`usn_rename:${studentId}`).first();
          if (renameRow && renameRow.value) {
            const targetId = renameRow.value.trim().toUpperCase();
            const targetCred = await env.DB.prepare(
              'SELECT credential_id, public_key, algorithm FROM student_credentials WHERE student_id = ?'
            ).bind(targetId).first();
            if (targetCred) {
              credRow = targetCred;
              studentId = targetId;
              updatedStudentId = targetId;
            }
          }
        } catch (e) {}
      }

      let studentName = null;
      if (credRow) {
        try {
          const nameRow = await env.DB.prepare(
            'SELECT student_name FROM course_students WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1'
          ).bind(studentId).first();
          if (nameRow && nameRow.student_name) {
            studentName = nameRow.student_name;
          } else {
            const recNameRow = await env.DB.prepare(
              'SELECT student_name FROM attendance_records WHERE student_id = ? ORDER BY id DESC LIMIT 1'
            ).bind(studentId).first();
            if (recNameRow && recNameRow.student_name) {
              studentName = recNameRow.student_name;
            }
          }
        } catch (e) {}
      }

      const challengeBytes = await createSignedChallenge(studentId, env);
      const challengeB64 = bufferToBase64(challengeBytes);

      // Only exclude credentials belonging to this specific student (keeps excludeCredentials <= 1, well within the browser limit of 64)
      const excludeCredentials = credRow ? [credRow.credential_id] : [];

      return jsonResponse({
        success: true,
        student_id: studentId,
        student_name: studentName,
        updated_student_id: updatedStudentId,
        registered: !!credRow,
        credential_id: credRow ? credRow.credential_id : null,
        challenge: challengeB64,
        exclude_credentials: excludeCredentials
      });
    }

    // Check credential owner (for anti-proxy resident passkey probe)
    if (pathname === '/api/attendance/student/check-credential' && method === 'GET') {
      const credId = (url.searchParams.get('credential_id') || '').trim();
      if (!credId) {
        return jsonResponse({ success: false, error: 'Credential ID is required.' }, 400);
      }
      const row = await env.DB.prepare(
        `SELECT sc.student_id, cs.student_name 
         FROM student_credentials sc 
         LEFT JOIN course_students cs ON sc.student_id = cs.student_id 
         WHERE sc.credential_id = ?`
      ).bind(credId).first();

      if (row) {
        return jsonResponse({
          success: true,
          found: true,
          student_id: row.student_id,
          student_name: row.student_name || ''
        });
      } else {
        return jsonResponse({ success: true, found: false });
      }
    }

    // -------------------------------------------------------------------------
    // Student Direct Hardware Device Binding (outside or inside class hours)
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/student/bind-device' && method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch (e) {}

      const studentId = (body.student_id || '').trim().toUpperCase();
      const studentName = (body.student_name || '').trim();
      const webauthn = body.webauthn || {};
      const hardwareHash = (body.hardware_hash || '').trim();
      const devInfo = (body.device_info || '').trim();

      if (!studentId || !studentName) {
        return jsonResponse({ success: false, error: 'Student ID (USN) and Full Name are required.' }, 400);
      }
      if (!isValidUsn(studentId)) {
        return jsonResponse({ success: false, error: 'Student ID must be a valid 10-character college USN (e.g. 1TD24CS001).' }, 400);
      }
      if (!webauthn || !webauthn.credential_id || !webauthn.public_key) {
        return jsonResponse({ success: false, error: 'Biometric screen lock verification is required to bind this phone.' }, 400);
      }

      // Validate public key format (P-256 SPKI)
      try {
        await crypto.subtle.importKey(
          'spki',
          base64ToBuffer(webauthn.public_key),
          { name: 'ECDSA', namedCurve: 'P-256' },
          false,
          ['verify']
        );
      } catch (err) {
        return jsonResponse({
          success: false,
          error: 'Invalid hardware device public key format.'
        }, 400);
      }

      // WebAuthn clientData is strictly mandatory to prevent software emulation
      if (!webauthn.clientData) {
        return jsonResponse({ success: false, error: 'Hardware WebAuthn clientData is required.' }, 400);
      }

      let clientDataObj;
      try {
        const clientDataStr = new TextDecoder().decode(base64ToBuffer(webauthn.clientData));
        clientDataObj = JSON.parse(clientDataStr);
      } catch (err) {
        return jsonResponse({ success: false, error: 'Invalid WebAuthn clientDataJSON format.' }, 400);
      }

      if (clientDataObj.type !== 'webauthn.create') {
        return jsonResponse({ success: false, error: 'WebAuthn registration type mismatch.' }, 403);
      }

      // Verify origin matches the service host
      if (clientDataObj.origin) {
        try {
          const originHost = new URL(clientDataObj.origin).hostname.toLowerCase();
          const serverHost = url.hostname.toLowerCase();
          if (originHost !== serverHost && originHost !== 'localhost') {
            return jsonResponse({ success: false, error: 'WebAuthn origin verification failed.' }, 403);
          }
        } catch (e) {
          return jsonResponse({ success: false, error: 'Malformed clientData origin.' }, 400);
        }
      }

      let decodedChallengeStr = '';
      try {
        let b64 = String(clientDataObj.challenge).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4 !== 0) b64 += '=';
        decodedChallengeStr = atob(b64);
      } catch (e) {
        return jsonResponse({ success: false, error: 'Malformed biometric challenge encoding.' }, 400);
      }

      const isChallengeValid = await verifySignedChallenge(decodedChallengeStr, studentId, env);
      if (!isChallengeValid) {
        return jsonResponse({
          success: false,
          error: 'Biometric registration challenge expired or invalid. Please try again.'
        }, 403);
      }

      // Check if student already has a registered device in student_credentials
      const existing = await env.DB.prepare(
        'SELECT credential_id FROM student_credentials WHERE student_id = ?'
      ).bind(studentId).first();

      if (existing) {
        return jsonResponse({
          success: false,
          already_bound: true,
          error: `Student ${studentId} is already bound to a registered device. To bind a new phone, ask your course instructor to reset your device lock.`
        }, 403);
      }

      // Anti-Proxy: Check if this physical passkey is already bound to another student
      const hardwareDeviceId = webauthn.credential_id;
      const existingOwner = await env.DB.prepare(
        'SELECT student_id FROM student_credentials WHERE credential_id = ? AND student_id != ?'
      ).bind(hardwareDeviceId, studentId).first();

      if (existingOwner) {
        return jsonResponse({
          success: false,
          device_already_used: true,
          error: `Proxy Blocked: This physical phone is already registered to student ${existingOwner.student_id}. Each phone may only be bound to one student.`
        }, 403);
      }

      // Register passkey in student_credentials
      await env.DB.prepare(
        `INSERT INTO student_credentials (student_id, credential_id, public_key, algorithm)
         VALUES (?, ?, ?, -7)
         ON CONFLICT(student_id) DO UPDATE SET
           credential_id = excluded.credential_id,
           public_key = excluded.public_key,
           updated_at = CURRENT_TIMESTAMP`
      ).bind(studentId, hardwareDeviceId, webauthn.public_key).run();

      // Ensure student name is populated in course_students
      await env.DB.prepare(
        `INSERT INTO course_students (course_name, section, student_id, student_name)
         VALUES ('General', '', ?, ?)
         ON CONFLICT(course_name, section, student_id) DO UPDATE SET
           student_name = excluded.student_name`
      ).bind(studentId, studentName).run();

      return jsonResponse({
        success: true,
        student_id: studentId,
        student_name: studentName,
        message: `Device successfully bound to Student ID ${studentId}.`
      });
    }

    // -------------------------------------------------------------------------
    // Lecturer Reset Student Device Binding (Biometric / Passkey hardware lock)
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/student/reset-device' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const studentId = (body.student_id || '').trim().toUpperCase();
      if (!studentId) {
        return jsonResponse({ success: false, error: 'Student ID (USN) is required.' }, 400);
      }

      await env.DB.prepare(
        'DELETE FROM student_credentials WHERE student_id = ?'
      ).bind(studentId).run();

      await env.DB.prepare(
        'UPDATE attendance_records SET device_id = NULL WHERE student_id = ?'
      ).bind(studentId).run();

      return jsonResponse({
        success: true,
        message: `Hardware device binding reset for student ${studentId}. They may now bind a new device.`
      });
    }

    // -------------------------------------------------------------------------
    // Lecturer Full Student Device List & Search (with hardware lock status)
    // -------------------------------------------------------------------------

    if ((pathname === '/api/attendance/students' || pathname === '/api/attendance/students/search') && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      const q = (url.searchParams.get('q') || '').trim();
      let query = `
        WITH all_known AS (
          SELECT student_id, student_name, course_name, section FROM course_students
          UNION
          SELECT r.student_id, r.student_name, s.course_name, s.section 
          FROM attendance_records r
          LEFT JOIN attendance_sessions s ON r.session_id = s.id
          UNION
          SELECT student_id, student_id as student_name, '' as course_name, '' as section FROM student_credentials
        ),
        deduped AS (
          SELECT student_id, 
                 MAX(CASE WHEN student_name != student_id AND student_name != '' THEN student_name ELSE student_id END) as student_name,
                 MAX(course_name) as course_name,
                 MAX(section) as section
          FROM all_known
          WHERE student_id IS NOT NULL AND student_id != ''
          GROUP BY student_id
        )
        SELECT d.student_id, d.student_name, COALESCE(d.course_name, 'General') as course_name, COALESCE(d.section, '') as section,
               CASE WHEN c.student_id IS NOT NULL THEN 1 ELSE 0 END as has_device_lock,
               c.created_at as locked_at,
               c.credential_id
        FROM deduped d
        LEFT JOIN student_credentials c ON d.student_id = c.student_id
      `;

      let params = [];
      if (q) {
        query += ` WHERE d.student_id LIKE ? OR d.student_name LIKE ? OR c.credential_id LIKE ? OR d.course_name LIKE ? OR d.section LIKE ?`;
        params.push('%' + q + '%', '%' + q + '%', '%' + q + '%', '%' + q + '%', '%' + q + '%');
      }
      query += ` ORDER BY d.student_id ASC`;

      let stmt = env.DB.prepare(query);
      if (params.length > 0) {
        stmt = stmt.bind(...params);
      }
      const { results } = await stmt.all();

      return jsonResponse({
        success: true,
        students: results || []
      });
    }

    // -------------------------------------------------------------------------
    // Student Check-in Endpoint (WebAuthn Hardware Biometric Verification)
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/checkin' && method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return jsonResponse({ success: false, error: 'Invalid JSON payload.' }, 400);
      }

      const sessionId = (body.session_id || '').trim();
      const token = (body.token || body.t || '').trim();
      const sId = (body.student_id || '').trim().toUpperCase();
      let sName = (body.student_name || '').trim();
      const clientDeviceId = (body.device_id || '').trim();
      const hardwareHash = (body.hardware_hash || '').trim();
      const devInfo = (body.device_info || 'Mobile Client').trim();
      const webauthn = body.webauthn || null;

      if (!sId || !sName) {
        return jsonResponse({ success: false, error: 'Both Student ID (USN) and Full Name are required.' }, 400);
      }
      if (!isValidUsn(sId)) {
        return jsonResponse({ success: false, error: 'Student ID (USN) must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).' }, 400);
      }

      if (!body.is_standalone) {
        return jsonResponse({
          success: false,
          error: 'Attendance must be submitted through the installed official Attendance App.'
        }, 403);
      }

      if (!token) {
        return jsonResponse({ success: false, error: 'Valid QR code token is required.' }, 400);
      }

      // Check Session Active
      let sess;
      if (sessionId) {
        sess = await env.DB.prepare(
          'SELECT id, course_name, section, is_active FROM attendance_sessions WHERE id = ?'
        ).bind(sessionId).first();
      } else {
        sess = await env.DB.prepare(
          'SELECT id, course_name, section, is_active FROM attendance_sessions WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1'
        ).first();
      }

      if (!sess) {
        return jsonResponse({ success: false, error: 'Attendance session not found or has ended.' }, 404);
      }

      if (!sess.is_active) {
        return jsonResponse({ success: false, error: 'This attendance session has already ended.' }, 400);
      }

      const activeSessionId = sess.id;
      const courseName = sess.course_name;
      const section = sess.section || 'Section A';

      // 1. Token Validity Check
      const now = Date.now() / 1000;
      const tokenRow = await env.DB.prepare(
        'SELECT expires_at FROM attendance_tokens WHERE session_id = ? AND token = ? ORDER BY id DESC LIMIT 1'
      ).bind(activeSessionId, token).first();

      if (!tokenRow) {
        return jsonResponse({
          success: false,
          error: 'Invalid QR code token. Please scan the live QR code on the screen.'
        }, 400);
      }

      // Dynamic grace period buffer (default 2.0s extra, adjustable from 0 upwards)
      const gracePeriod = await getGracePeriodSeconds(env);
      if (now > (tokenRow.expires_at + gracePeriod)) {
        return jsonResponse({
          success: false,
          error: 'QR code token expired. Screenshots cannot be used. Scan the live screen.'
        }, 400);
      }

      // 2. Duplicate Student Check
      const existingStudent = await env.DB.prepare(
        'SELECT id FROM attendance_records WHERE session_id = ? AND student_id = ?'
      ).bind(activeSessionId, sId).first();

      if (existingStudent) {
        return jsonResponse({
          success: false,
          already_checked_in: true,
          error: `Student '${sId}' has already checked in for this session.`
        }, 400);
      }

      // 3. Hardware WebAuthn Verification & Anti-Proxy Binding
      if (!webauthn || !webauthn.credential_id) {
        return jsonResponse({
          success: false,
          error: 'Hardware screen lock / biometric verification is required.'
        }, 400);
      }

      const credRow = await env.DB.prepare(
        'SELECT credential_id, public_key, algorithm FROM student_credentials WHERE student_id = ?'
      ).bind(sId).first();

      const hardwareDeviceId = webauthn.credential_id;
      const primaryDeviceId = clientDeviceId || hardwareDeviceId;
      const isNewRegistration = !credRow;

      if (isNewRegistration) {
        // First-time device registration for this student
        if (!webauthn.public_key) {
          return jsonResponse({
            success: false,
            error: 'Public key missing for initial device registration.'
          }, 400);
        }

        try {
          await crypto.subtle.importKey(
            'spki',
            base64ToBuffer(webauthn.public_key),
            { name: 'ECDSA', namedCurve: 'P-256' },
            false,
            ['verify']
          );
        } catch (err) {
          return jsonResponse({
            success: false,
            error: 'Invalid hardware device public key format.'
          }, 400);
        }

        // Check if this physical passkey is already bound to another student in credentials
        const existingCredBinding = await env.DB.prepare(
          'SELECT student_id FROM student_credentials WHERE credential_id = ? AND student_id != ?'
        ).bind(hardwareDeviceId, sId).first();

        if (existingCredBinding) {
          return jsonResponse({
            success: false,
            device_already_used: true,
            error: `Proxy attendance blocked: This physical phone is already bound to student '${existingCredBinding.student_id}'. To prevent proxy attendance, each phone is bound to one student. If you changed phones, request your lecturer to reset your device lock.`
          }, 403);
        }

        // Verify challenge freshness on registration
        if (!webauthn.clientData) {
          return jsonResponse({
            success: false,
            error: 'Hardware WebAuthn clientData is required.'
          }, 400);
        }

        try {
          const clientDataStr = new TextDecoder().decode(base64ToBuffer(webauthn.clientData));
          const clientDataObj = JSON.parse(clientDataStr);
          if (clientDataObj.type !== 'webauthn.create') {
            return jsonResponse({
              success: false,
              error: 'WebAuthn registration type mismatch.'
            }, 403);
          }
          if (clientDataObj.origin) {
            const originHost = new URL(clientDataObj.origin).hostname.toLowerCase();
            const serverHost = url.hostname.toLowerCase();
            if (originHost !== serverHost && originHost !== 'localhost') {
              return jsonResponse({ success: false, error: 'WebAuthn origin mismatch.' }, 403);
            }
          }
          let b64 = String(clientDataObj.challenge).replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4 !== 0) b64 += '=';
          const decodedChallengeStr = atob(b64);
          const isChallengeValid = await verifySignedChallenge(decodedChallengeStr, sId, env);
          if (!isChallengeValid) {
            return jsonResponse({
              success: false,
              error: 'Biometric registration challenge expired or invalid. Please scan again.'
            }, 403);
          }
        } catch (err) {
          return jsonResponse({
            success: false,
            error: 'Invalid WebAuthn registration clientData.'
          }, 400);
        }
      } else {
        // Existing registered student: enforce hardware device binding
        if (credRow.credential_id !== hardwareDeviceId) {
          return jsonResponse({
            success: false,
            device_mismatch: true,
            error: `Device mismatch: This student account (${sId}) is cryptographically bound to another phone. If you switched phones, request your lecturer to reset your device lock.`
          }, 403);
        }

        // Verify cryptographic assertion
        if (!webauthn.authData || !webauthn.clientData || !webauthn.signature) {
          return jsonResponse({
            success: false,
            error: 'Missing cryptographic screen lock signature.'
          }, 400);
        }

        // Parse clientDataJSON and verify signed challenge freshness & student binding
        let clientDataObj;
        try {
          const clientDataStr = new TextDecoder().decode(base64ToBuffer(webauthn.clientData));
          clientDataObj = JSON.parse(clientDataStr);
        } catch (err) {
          return jsonResponse({
            success: false,
            error: 'Invalid WebAuthn clientDataJSON format.'
          }, 400);
        }

        if (clientDataObj.type !== 'webauthn.get') {
          return jsonResponse({
            success: false,
            error: 'WebAuthn assertion type mismatch.'
          }, 403);
        }

        if (clientDataObj.origin) {
          try {
            const originHost = new URL(clientDataObj.origin).hostname.toLowerCase();
            const serverHost = url.hostname.toLowerCase();
            if (originHost !== serverHost && originHost !== 'localhost') {
              return jsonResponse({ success: false, error: 'WebAuthn check-in origin mismatch.' }, 403);
            }
          } catch (e) {}
        }

        let decodedChallengeStr = '';
        try {
          let b64 = String(clientDataObj.challenge).replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4 !== 0) b64 += '=';
          decodedChallengeStr = atob(b64);
        } catch (e) {
          return jsonResponse({
            success: false,
            error: 'Malformed biometric challenge encoding.'
          }, 400);
        }

        const isChallengeValid = await verifySignedChallenge(decodedChallengeStr, sId, env);
        if (!isChallengeValid) {
          return jsonResponse({
            success: false,
            error: 'Biometric challenge expired or invalid. Please scan again with your registered phone.'
          }, 403);
        }

        try {
          const pubKey = await crypto.subtle.importKey(
            'spki',
            base64ToBuffer(credRow.public_key),
            { name: 'ECDSA', namedCurve: 'P-256' },
            false,
            ['verify']
          );

          const authDataBytes = new Uint8Array(base64ToBuffer(webauthn.authData));
          const clientDataBuf = base64ToBuffer(webauthn.clientData);
          const clientDataHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataBuf));

          // Verify User Presence (bit 0 = 0x01) and User Verification (bit 2 = 0x04)
          const flags = authDataBytes[32];
          if ((flags & 0x01) === 0) {
            return jsonResponse({
              success: false,
              error: 'User presence flag not confirmed by hardware authenticator.'
            }, 403);
          }
          if ((flags & 0x04) === 0) {
            return jsonResponse({
              success: false,
              error: 'Screen lock / biometric verification was not confirmed by device.'
            }, 403);
          }

          const signedData = new Uint8Array(authDataBytes.length + clientDataHash.length);
          signedData.set(authDataBytes, 0);
          signedData.set(clientDataHash, authDataBytes.length);

          const rawSig = derToRawSignature(base64ToBuffer(webauthn.signature));
          const isValid = await crypto.subtle.verify(
            { name: 'ECDSA', hash: { name: 'SHA-256' } },
            pubKey,
            rawSig,
            signedData
          );

          if (!isValid) {
            return jsonResponse({
              success: false,
              error: 'Biometric / Screen Lock cryptographic signature verification failed.'
            }, 403);
          }
        } catch (err) {
          return jsonResponse({
            success: false,
            error: 'Signature validation error: ' + (err.message || 'Verification rejected')
          }, 403);
        }
      }

      // 4. Anti-Proxy Single Submission Check per Physical Device in this Session
      const existingDevice = await env.DB.prepare(
        `SELECT student_id, student_name FROM attendance_records 
         WHERE session_id = ? AND (device_id = ? OR device_id = ?)`
      ).bind(activeSessionId, primaryDeviceId, hardwareDeviceId).first();

      if (existingDevice && existingDevice.student_id !== sId) {
        return jsonResponse({
          success: false,
          device_already_used: true,
          error: `Proxy attendance blocked: This physical device has already submitted attendance for '${existingDevice.student_name}' (${existingDevice.student_id}) in this class. Only one submission per device is permitted.`
        }, 400);
      }

      // 4b. Permanent 1-Phone-1-Student Hardware Binding Check across all sessions
      const existingOwner = await env.DB.prepare(
        `SELECT student_id, student_name FROM attendance_records 
         WHERE (device_id = ? OR device_id = ?) AND student_id != ? 
         ORDER BY id DESC LIMIT 1`
      ).bind(primaryDeviceId, hardwareDeviceId, sId).first();

      if (existingOwner) {
        return jsonResponse({
          success: false,
          device_already_used: true,
          error: `Proxy attendance blocked: This physical phone is already bound to '${existingOwner.student_name}' (${existingOwner.student_id}). To prevent proxy attendance, each phone is bound to one student. If you changed phones, request your lecturer to reset your device lock.`
        }, 403);
      }

      // 5. Master Roster Check & Check-in Insertion (Only after ALL checks pass!)
      if (isNewRegistration) {
        await env.DB.prepare(
          `INSERT INTO student_credentials (student_id, credential_id, public_key, algorithm)
           VALUES (?, ?, ?, -7)
           ON CONFLICT(student_id) DO UPDATE SET
             credential_id = excluded.credential_id,
             public_key = excluded.public_key,
             updated_at = CURRENT_TIMESTAMP`
        ).bind(sId, hardwareDeviceId, webauthn.public_key).run();
      }

      const rosterEntry = await env.DB.prepare(
        'SELECT student_name FROM course_students WHERE course_name = ? AND section = ? AND student_id = ?'
      ).bind(courseName, section, sId).first();

      if (rosterEntry && rosterEntry.student_name) {
        sName = rosterEntry.student_name;
      } else {
        await env.DB.prepare(
          `INSERT INTO course_students (course_name, section, student_id, student_name)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(course_name, section, student_id) DO NOTHING`
        ).bind(courseName, section, sId, sName).run();
      }

      const fullDevInfo = hardwareHash ? `${devInfo} [${hardwareHash}]` : devInfo;

      // Record check-in with atomic race-condition constraint protection
      try {
        await env.DB.prepare(
          `INSERT INTO attendance_records (session_id, student_id, student_name, device_info, device_id)
           VALUES (?, ?, ?, ?, ?)`
        ).bind(activeSessionId, sId, sName, fullDevInfo, primaryDeviceId).run();
      } catch (err) {
        if (err.message && (err.message.includes('UNIQUE') || err.message.includes('idx_records_session_device'))) {
          return jsonResponse({
            success: false,
            device_already_used: true,
            error: 'Proxy attendance blocked: This physical device has already submitted attendance in this class.'
          }, 400);
        }
        throw err;
      }

      const istFormattedTime = formatIST(new Date());

      return jsonResponse({
        success: true,
        message: `Attendance verified for ${sName} (${sId}).`,
        student_id: sId,
        student_name: sName,
        course_name: courseName,
        timestamp: istFormattedTime
      });
    }

    // -------------------------------------------------------------------------
    // Lecturer Edit Student USN & Name
    // -------------------------------------------------------------------------

    if ((pathname === '/api/attendance/student/update' || pathname === '/api/attendance/student/update-name') && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const oldId = (body.old_student_id || body.student_id || '').trim().toUpperCase();
      const newId = (body.new_student_id || body.student_id || oldId).trim().toUpperCase();
      const courseName = (body.course_name || '').trim();
      const section = (body.section || 'Section A').trim();
      const newName = (body.new_name || '').trim();

      if (!oldId || !newId) {
        return jsonResponse({ success: false, error: 'Student ID (USN) is required.' }, 400);
      }
      if (!isValidUsn(newId)) {
        return jsonResponse({ success: false, error: 'Student ID (USN) must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).' }, 400);
      }
      if (!newName) {
        return jsonResponse({ success: false, error: 'Student name cannot be empty.' }, 400);
      }

      if (oldId !== newId) {
        // Changing USN: check if newId exists
        const existing = await env.DB.prepare(
          'SELECT student_id FROM course_students WHERE course_name = ? AND section = ? AND student_id = ?'
        ).bind(courseName, section, newId).first();

        if (existing) {
          // Merge: delete old roster entry, reassign records to newId
          await env.DB.prepare(
            'DELETE FROM course_students WHERE course_name = ? AND section = ? AND student_id = ?'
          ).bind(courseName, section, oldId).run();

          await env.DB.prepare(
            `UPDATE course_students SET student_name = ?, updated_at = CURRENT_TIMESTAMP
             WHERE course_name = ? AND section = ? AND student_id = ?`
          ).bind(newName, courseName, section, newId).run();
        } else {
          // Update master roster primary key
          await env.DB.prepare(
            `UPDATE course_students SET student_id = ?, student_name = ?, updated_at = CURRENT_TIMESTAMP
             WHERE course_name = ? AND section = ? AND student_id = ?`
          ).bind(newId, newName, courseName, section, oldId).run();
        }

        // Update past attendance records
        await env.DB.prepare(
          `UPDATE attendance_records
           SET student_id = ?, student_name = ?
           WHERE student_id = ? AND session_id IN (
             SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
           )`
        ).bind(newId, newName, oldId, courseName, section).run();

        // Transfer student biometric credentials / passkey binding if oldId had one
        const existingCred = await env.DB.prepare(
          'SELECT student_id FROM student_credentials WHERE student_id = ?'
        ).bind(newId).first();
        if (existingCred) {
          await env.DB.prepare('DELETE FROM student_credentials WHERE student_id = ?').bind(oldId).run();
        } else {
          await env.DB.prepare(
            'UPDATE student_credentials SET student_id = ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?'
          ).bind(newId, oldId).run();
        }

        // Persist USN alias mapping so student's phone automatically updates on next visit
        try {
          await env.DB.prepare(
            `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`
          ).bind(`usn_rename:${oldId}`, newId).run();
        } catch (e) {}
      } else {
        // Name-only update
        await env.DB.prepare(
          `INSERT INTO course_students (course_name, section, student_id, student_name)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(course_name, section, student_id)
           DO UPDATE SET student_name = excluded.student_name, updated_at = CURRENT_TIMESTAMP`
        ).bind(courseName, section, newId, newName).run();

        await env.DB.prepare(
          `UPDATE attendance_records
           SET student_name = ?
           WHERE student_id = ? AND session_id IN (
             SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
           )`
        ).bind(newName, newId, courseName, section).run();
      }

      return jsonResponse({
        success: true,
        message: `Updated student ${oldId} to '${newId}' - '${newName}'.`,
        old_student_id: oldId,
        student_id: newId,
        student_name: newName,
        course_name: courseName,
        section: section
      });
    }

    // Delete Student from Course Roster & Remove Course Attendance Records (Row deletion from Ledger)
    if (pathname === '/api/attendance/course-student/delete' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const courseName = (body.course_name || '').trim();
      const section = (body.section || '').trim();
      const studentId = (body.student_id || '').trim().toUpperCase();

      if (!courseName || !studentId) {
        return jsonResponse({ success: false, error: 'Course name and Student ID (USN) are required.' }, 400);
      }

      // 1. Delete from course_students
      await env.DB.prepare(
        'DELETE FROM course_students WHERE course_name = ? AND section = ? AND student_id = ?'
      ).bind(courseName, section, studentId).run();

      // 2. Delete any attendance records for this student in sessions belonging to this course & section
      await env.DB.prepare(
        `DELETE FROM attendance_records
         WHERE student_id = ? AND session_id IN (
           SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
         )`
      ).bind(studentId, courseName, section).run();

      return jsonResponse({
        success: true,
        message: `Student ${studentId} removed from ${courseName} ${section} roster.`
      });
    }

    // Lecturer Manual Entry during Live Attendance
    if (pathname === '/api/attendance/manual-checkin' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const sessionId = (body.session_id || '').trim();
      const sId = (body.student_id || '').trim().toUpperCase();
      const sName = (body.student_name || '').trim();

      if (!sessionId || !sId || !sName) {
        return jsonResponse({ success: false, error: 'Session ID, Student USN, and Name are required.' }, 400);
      }
      if (!isValidUsn(sId)) {
        return jsonResponse({ success: false, error: 'Student ID (USN) must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).' }, 400);
      }

      const sess = await env.DB.prepare(
        'SELECT course_name, section, is_active FROM attendance_sessions WHERE id = ?'
      ).bind(sessionId).first();

      if (!sess) {
        return jsonResponse({ success: false, error: 'Session not found.' }, 404);
      }

      // Add to course_students master roster
      // Record attendance for this session (will be committed to course_students upon session completion)
      await env.DB.prepare(
        `INSERT INTO course_students (course_name, section, student_id, student_name)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(course_name, section, student_id)
         DO UPDATE SET student_name = excluded.student_name, updated_at = CURRENT_TIMESTAMP`
      ).bind(sess.course_name, sess.section, sId, sName).run();

      // Record attendance for this session
      await env.DB.prepare(
        `INSERT INTO attendance_records (session_id, student_id, student_name, device_info)
         VALUES (?, ?, ?, 'Manual Lecturer Entry')
         ON CONFLICT(session_id, student_id)
         DO UPDATE SET student_name = excluded.student_name`
      ).bind(sessionId, sId, sName).run();

      return jsonResponse({
        success: true,
        message: `Student ${sId} (${sName}) marked present manually.`,
        student_id: sId,
        student_name: sName
      });
    }

    // Add Student to Class Roster in Attendance Storage (even if never marked once)
    if (pathname === '/api/classes/students/add' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const courseName = (body.course_name || '').trim();
      const section = (body.section || 'Section A').trim();
      const sId = (body.student_id || '').trim().toUpperCase();
      const sName = (body.student_name || '').trim();

      if (!courseName || !section || !sId || !sName) {
        return jsonResponse({ success: false, error: 'Course name, section, student USN, and name are required.' }, 400);
      }
      if (!isValidUsn(sId)) {
        return jsonResponse({ success: false, error: 'Student USN must be exactly 10 alphanumeric characters (e.g. 1BY24CS001).' }, 400);
      }

      await env.DB.prepare(
        `INSERT INTO course_students (course_name, section, student_id, student_name)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(course_name, section, student_id)
         DO UPDATE SET student_name = excluded.student_name, updated_at = CURRENT_TIMESTAMP`
      ).bind(courseName, section, sId, sName).run();

      return jsonResponse({
        success: true,
        message: `Added student ${sId} (${sName}) to roster for ${courseName} - ${section}.`,
        student_id: sId,
        student_name: sName,
        course_name: courseName,
        section: section
      });
    }

    // Bulk Add Students to Class Roster
    if (pathname === '/api/classes/students/bulk-add' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const courseName = (body.course_name || '').trim();
      const section = (body.section || 'Section A').trim();
      const students = Array.isArray(body.students) ? body.students : [];

      if (!courseName || !section) {
        return jsonResponse({ success: false, error: 'Course name and section are required.' }, 400);
      }
      if (students.length === 0) {
        return jsonResponse({ success: false, error: 'At least one student must be provided.' }, 400);
      }

      const validStudents = [];
      const invalidRows = [];

      for (let i = 0; i < students.length; i++) {
        const item = students[i];
        const sId = (item.student_id || '').trim().toUpperCase();
        const sName = (item.student_name || '').trim();

        if (!isValidUsn(sId)) {
          invalidRows.push({ row: i + 1, student_id: sId, student_name: sName, error: 'Invalid USN (must be 10 alphanumeric characters)' });
          continue;
        }
        if (!sName) {
          invalidRows.push({ row: i + 1, student_id: sId, student_name: sName, error: 'Student name is missing' });
          continue;
        }

        validStudents.push({ student_id: sId, student_name: sName });
      }

      if (validStudents.length === 0) {
        return jsonResponse({ success: false, error: 'No valid students found to import.', invalid_rows: invalidRows }, 400);
      }

      // Batch insert into course_students in chunks of 80 to respect D1 limits
      const stmts = validStudents.map(st => {
        return env.DB.prepare(
          `INSERT INTO course_students (course_name, section, student_id, student_name)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(course_name, section, student_id)
           DO UPDATE SET student_name = excluded.student_name, updated_at = CURRENT_TIMESTAMP`
        ).bind(courseName, section, st.student_id, st.student_name);
      });

      for (let i = 0; i < stmts.length; i += 80) {
        const slice = stmts.slice(i, i + 80);
        await env.DB.batch(slice);
      }

      return jsonResponse({
        success: true,
        message: `Successfully imported ${validStudents.length} student(s) into ${courseName} - ${section}.`,
        imported_count: validStudents.length,
        skipped_count: invalidRows.length,
        invalid_rows: invalidRows
      });
    }

    // Cloudflare Workers AI License Agreement Endpoint
    if (pathname === '/api/attendance/ai-agree') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }
      try {
        const res = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', { prompt: 'agree' });
        return jsonResponse({ success: true, message: 'License accepted and model activated!', response: res });
      } catch (err) {
        return jsonResponse({ success: false, error: err.message || String(err) });
      }
    }

    // Cloudflare Workers AI Vision Sheet Scanner (Private Edge Inference)
    if (pathname === '/api/attendance/ai-scan-sheet' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      if (!env.AI) {
        return jsonResponse({ success: false, error: 'Workers AI binding is not configured on this worker.' }, 500);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const rawBase64 = (body.image || '').trim();
      if (!rawBase64) {
        return jsonResponse({ success: false, error: 'Image data is required.' }, 400);
      }

      try {
        const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        const binaryString = atob(cleanBase64);
        const imageBytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          imageBytes[i] = binaryString.charCodeAt(i);
        }

        const promptText = 'You are an expert document and table analysis AI. Analyze the attached college attendance roster.\n' +
          'CRITICAL RULE: Process the table STRICTLY row by row from top to bottom. Use the Serial/Row Number (Sl. No. or index: 1, 2, 3...) to anchor every single row.\n\n' +
          'For each horizontal row, extract:\n' +
          '1. "row_num": The integer row index or serial number (e.g. 1, 2, 3...).\n' +
          '2. "student_id": The 10-character USN (starts with "1", e.g. "1TD24CS001", "1BY24CS001"). If the USN on this specific row is faint, missing, or obscured, set student_id to "". NEVER borrow or shift the USN from another row!\n' +
          '3. "student_name": The student full name on that same row (only letters and spaces).\n\n' +
          'Every row in the table must preserve its exact horizontal alignment.\n' +
          'Return strictly a JSON array without markdown:\n' +
          '[{"row_num": 1, "student_id": "1TD24CS001", "student_name": "Asha Verma"}]';

        let aiResponse;
        try {
          aiResponse = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', {
            prompt: promptText,
            image: [...imageBytes],
            max_tokens: 3000,
            temperature: 0.1
          });
        } catch (aiErr) {
          const errStr = String(aiErr);
          if (errStr.includes('5016') || errStr.toLowerCase().includes('agree')) {
            console.log('Accepting Meta Llama 3.2 license by submitting agree...');
            await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', { prompt: 'agree' });
            // Retry inference after agreement
            aiResponse = await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', {
              prompt: promptText,
              image: [...imageBytes],
              max_tokens: 3000,
              temperature: 0.1
            });
          } else {
            throw aiErr;
          }
        }

        let rawReply = '';
        let extractedStudents = [];

        // Check if aiResponse or aiResponse.response is already an array
        if (Array.isArray(aiResponse)) {
          extractedStudents = aiResponse;
        } else if (aiResponse && Array.isArray(aiResponse.response)) {
          extractedStudents = aiResponse.response;
        } else if (aiResponse && typeof aiResponse.response === 'string') {
          rawReply = aiResponse.response;
        } else if (typeof aiResponse === 'string') {
          rawReply = aiResponse;
        } else if (aiResponse && typeof aiResponse.response === 'object' && aiResponse.response !== null) {
          try {
            rawReply = JSON.stringify(aiResponse.response);
          } catch (e) {
            rawReply = String(aiResponse.response);
          }
        } else if (aiResponse) {
          try {
            rawReply = JSON.stringify(aiResponse);
          } catch (e) {
            rawReply = String(aiResponse);
          }
        }

        // If not already parsed as array, parse from rawReply string
        if (!Array.isArray(extractedStudents) || extractedStudents.length === 0) {
          if (typeof rawReply === 'string' && rawReply) {
            const jsonMatch = rawReply.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
              try {
                const parsed = JSON.parse(jsonMatch[0]);
                if (Array.isArray(parsed)) {
                  extractedStudents = parsed;
                }
              } catch (e) {}
            }

            // If JSON regex did not match or parse, try line-by-line regex
            if (!Array.isArray(extractedStudents) || extractedStudents.length === 0) {
              const lines = rawReply.split('\n');
              for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const uMatch = line.match(/\b(1[0-9A-Z]{9})\b/);
                if (uMatch) {
                  const u = uMatch[1];
                  let n = line.replace(u, '').replace(/[^A-Za-z ]/g, ' ').replace(/\s+/g, ' ').trim();
                  if (n.length >= 2) {
                    extractedStudents.push({ student_id: u, student_name: n });
                  }
                }
              }
            }
          }
        }

        // Clean & sanitize each student record (preserving row-by-row alignment)
        const cleanedList = [];
        for (let i = 0; i < extractedStudents.length; i++) {
          const item = extractedStudents[i];
          if (!item || typeof item !== 'object') continue;
          const rawId = (item.student_id || item.studentId || item.usn || item.USN || '').toString().trim().toUpperCase();
          const rawName = (item.student_name || item.studentName || item.name || item.Name || '').toString().trim();

          let cleanId = rawId.replace(/[^0-9A-Z]/g, '');
          if (cleanId.length === 10 && (cleanId.charAt(0) === 'I' || cleanId.charAt(0) === 'L' || cleanId.charAt(0) === '|')) {
            cleanId = '1' + cleanId.slice(1);
          }

          let cleanName = rawName.replace(/[^A-Za-z ]/g, ' ').replace(/\s+/g, ' ').trim();
          cleanName = cleanName.split(' ').map(w => {
            if (w.length === 1) return w.toUpperCase();
            return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
          }).join(' ');

          // Keep row even if USN was faint/missing so cascade slip never affects lower rows
          if (cleanName.length >= 2 || cleanId.length === 10) {
            cleanedList.push({
              row_num: item.row_num || (i + 1),
              student_id: (cleanId.length === 10 && cleanId.charAt(0) === '1') ? cleanId : (cleanId.length === 10 ? cleanId : ''),
              student_name: cleanName
            });
          }
        }

        return jsonResponse({
          success: true,
          count: cleanedList.length,
          students: cleanedList,
          raw_response: rawReply
        });
      } catch (err) {
        console.error('Workers AI vision error:', err);
        return jsonResponse({
          success: false,
          error: 'Workers AI error: ' + (err.message || String(err))
        }, 500);
      }
    }

    // -------------------------------------------------------------------------
    // In-Website Matrix Data Endpoint
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/matrix/data' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      const courseName = (url.searchParams.get('course_name') || '').trim();
      const section = (url.searchParams.get('section') || '').trim();

      if (!courseName || !section) {
        return jsonResponse({
          success: true,
          course_name: '',
          section: '',
          sessions: [],
          students: [],
          matrix: {},
          attendance_percentages: {}
        });
      }

      // 1. Fetch all sessions
      const { results: sessions } = await env.DB.prepare(
        `SELECT id, created_at FROM attendance_sessions
         WHERE course_name = ? AND section = ?
         ORDER BY created_at ASC`
      ).bind(courseName, section).all();

      // 2. Fetch master roster
      let { results: students } = await env.DB.prepare(
        `SELECT student_id, student_name FROM course_students
         WHERE course_name = ? AND section = ?
         ORDER BY student_id ASC`
      ).bind(courseName, section).all();

      if (!students || students.length === 0) {
        const { results: fallback } = await env.DB.prepare(
          `SELECT DISTINCT student_id, student_name FROM attendance_records
           WHERE session_id IN (
             SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
           )
           ORDER BY student_id ASC`
        ).bind(courseName, section).all();
        students = fallback || [];
      }

      // 3. Map check-ins
      const sessionIds = (sessions || []).map((s) => s.id);
      const checkinMap = {};
      sessionIds.forEach((id) => { checkinMap[id] = new Set(); });

      if (sessionIds.length > 0) {
        const placeholders = sessionIds.map(() => '?').join(',');
        const { results: records } = await env.DB.prepare(
          `SELECT session_id, student_id FROM attendance_records
           WHERE session_id IN (${placeholders})`
        ).bind(...sessionIds).all();

        (records || []).forEach((r) => {
          if (checkinMap[r.session_id]) {
            checkinMap[r.session_id].add(r.student_id);
          }
        });
      }

      const totalSessions = sessions.length;
      const formattedSessions = (sessions || []).map((s) => ({
        id: s.id,
        created_at: s.created_at,
        date_ist: formatIST(s.created_at)
      }));

      const formattedStudents = (students || []).map((st) => {
        let attended = 0;
        const attObj = {};
        (sessions || []).forEach((s) => {
          if (checkinMap[s.id] && checkinMap[s.id].has(st.student_id)) {
            attObj[s.id] = 'P';
            attended++;
          } else {
            attObj[s.id] = 'A';
          }
        });
        const pct = totalSessions > 0 ? ((attended / totalSessions) * 100).toFixed(1) + '%' : '0.0%';
        return {
          student_id: st.student_id,
          student_name: st.student_name,
          attendance: attObj,
          attended_count: attended,
          total_classes: totalSessions,
          percentage: pct
        };
      });

      return jsonResponse({
        success: true,
        course_name: courseName,
        section: section,
        total_sessions: totalSessions,
        sessions: formattedSessions,
        students: formattedStudents
      });
    }

    // 1-Click Toggle Attendance Mark
    if (pathname === '/api/attendance/matrix/toggle' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}

      const sessionId = (body.session_id || '').trim();
      const studentId = (body.student_id || '').trim().toUpperCase();
      const action = (body.action || 'P').trim(); // 'P' or 'A'

      if (!sessionId || !studentId) {
        return jsonResponse({ success: false, error: 'Session ID and Student ID required.' }, 400);
      }

      if (action === 'P') {
        // Get student name from course_students
        const st = await env.DB.prepare(
          'SELECT student_name FROM course_students WHERE student_id = ? LIMIT 1'
        ).bind(studentId).first();
        const sName = st ? st.student_name : studentId;

        await env.DB.prepare(
          `INSERT OR IGNORE INTO attendance_records (session_id, student_id, student_name, device_info)
           VALUES (?, ?, ?, 'Manual Lecturer Toggle')`
        ).bind(sessionId, studentId, sName).run();
      } else {
        // Remove check-in
        await env.DB.prepare(
          'DELETE FROM attendance_records WHERE session_id = ? AND student_id = ?'
        ).bind(sessionId, studentId).run();
      }

      return jsonResponse({ success: true, action: action, student_id: studentId });
    }

    // Save Batch Attendance Changes from Edit Mode
    if (pathname === '/api/attendance/matrix/save' && method === 'POST') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return jsonResponse({ success: false, error: 'Unauthorized.' }, 401);
      }

      let body = {};
      try { body = await request.json(); } catch (e) {}
      const changes = Array.isArray(body.changes) ? body.changes : [];

      const statements = [];
      for (const item of changes) {
        const sessId = (item.session_id || '').trim();
        const stId = (item.student_id || '').trim().toUpperCase();
        const act = (item.action || '').trim().toUpperCase();
        if (!sessId || !stId) continue;

        if (act === 'P') {
          statements.push(
            env.DB.prepare(
              `INSERT OR IGNORE INTO attendance_records (session_id, student_id, student_name, device_info)
               VALUES (?, ?, COALESCE((SELECT student_name FROM course_students WHERE student_id = ? LIMIT 1), ?), 'Manual Lecturer Edit')`
            ).bind(sessId, stId, stId, stId)
          );
        } else if (act === 'A') {
          statements.push(
            env.DB.prepare(
              'DELETE FROM attendance_records WHERE session_id = ? AND student_id = ?'
            ).bind(sessId, stId)
          );
        }
      }

      if (statements.length > 0) {
        await env.DB.batch(statements);
      }

      return jsonResponse({ success: true, count: statements.length });
    }

    // -------------------------------------------------------------------------
    // CSV Session Export
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/export' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return new Response('Unauthorized.', { status: 401 });
      }

      let sessionId = url.searchParams.get('session_id');
      if (!sessionId) {
        const courseName = (url.searchParams.get('course_name') || '').trim();
        const section = (url.searchParams.get('section') || '').trim();
        if (courseName && section) {
          const latestSess = await env.DB.prepare(
            `SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ? ORDER BY created_at DESC LIMIT 1`
          ).bind(courseName, section).first();
          if (latestSess) {
            sessionId = latestSess.id;
          }
        }
      }

      if (!sessionId) {
        return new Response('Missing session_id parameter.', { status: 400 });
      }

      const sess = await env.DB.prepare(
        'SELECT course_name, section, created_at FROM attendance_sessions WHERE id = ?'
      ).bind(sessionId).first();

      const course = sess ? sess.course_name : 'Course';
      const section = sess ? sess.section : 'Section A';

      const { results: rows } = await env.DB.prepare(
        `SELECT student_id, student_name, device_info, checked_in_at
         FROM attendance_records
         WHERE session_id = ?
         ORDER BY checked_in_at ASC`
      ).bind(sessionId).all();

      const lines = [];
      lines.push(`# Attendance Roster,Course: ${escapeCsv(course)},Section: ${escapeCsv(section)}`);
      lines.push('Student ID,Student Name,Check-in Timestamp (IST),Status,Device Info');

      (rows || []).forEach((r) => {
        lines.push([
          escapeCsv(r.student_id),
          escapeCsv(r.student_name),
          escapeCsv(formatIST(r.checked_in_at)),
          'Verified Present',
          escapeCsv(r.device_info)
        ].join(','));
      });

      const csvContent = lines.join('\r\n');
      const filename = `attendance_${course.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.csv`;

      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`
        }
      });
    }

    // -------------------------------------------------------------------------
    // Subject Matrix CSV Export (Cumulative Semester Matrix)
    // -------------------------------------------------------------------------

    if (pathname === '/api/attendance/export/matrix' && method === 'GET') {
      const isAuth = await isLecturerAuthenticated(request, env);
      if (!isAuth) {
        return new Response('Unauthorized.', { status: 401 });
      }

      const courseName = (url.searchParams.get('course_name') || '').trim();
      const section = (url.searchParams.get('section') || '').trim();

      if (!courseName || !section) {
        return new Response('No class specified for export.', { status: 400 });
      }

      const { results: sessions } = await env.DB.prepare(
        `SELECT id, created_at FROM attendance_sessions
         WHERE course_name = ? AND section = ?
         ORDER BY created_at ASC`
      ).bind(courseName, section).all();

      let { results: students } = await env.DB.prepare(
        `SELECT student_id, student_name FROM course_students
         WHERE course_name = ? AND section = ?
         ORDER BY student_id ASC`
      ).bind(courseName, section).all();

      if (!students || students.length === 0) {
        const { results: fallback } = await env.DB.prepare(
          `SELECT DISTINCT student_id, student_name FROM attendance_records
           WHERE session_id IN (
             SELECT id FROM attendance_sessions WHERE course_name = ? AND section = ?
           )
           ORDER BY student_id ASC`
        ).bind(courseName, section).all();
        students = fallback || [];
      }

      const sessionIds = (sessions || []).map((s) => s.id);
      const checkinMap = {};
      sessionIds.forEach((id) => { checkinMap[id] = new Set(); });

      if (sessionIds.length > 0) {
        const placeholders = sessionIds.map(() => '?').join(',');
        const { results: records } = await env.DB.prepare(
          `SELECT session_id, student_id FROM attendance_records
           WHERE session_id IN (${placeholders})`
        ).bind(...sessionIds).all();

        (records || []).forEach((r) => {
          if (checkinMap[r.session_id]) {
            checkinMap[r.session_id].add(r.student_id);
          }
        });
      }

      const totalSessions = sessions.length;
      const lines = [];
      lines.push(`# Attendance Subject Matrix Report,Course: ${escapeCsv(courseName)},Section: ${escapeCsv(section)}`);

      const headers = ['#', 'USN', 'Student Name'];
      sessions.forEach((s, idx) => {
        headers.push(`Class ${idx + 1} (${formatIST(s.created_at)})`);
      });
      headers.push('Attended Classes', 'Total Classes', 'Attendance %');
      lines.push(headers.map(escapeCsv).join(','));

      (students || []).forEach((st, sIdx) => {
        const row = [sIdx + 1, st.student_id, st.student_name];
        let attended = 0;

        sessions.forEach((s) => {
          if (checkinMap[s.id] && checkinMap[s.id].has(st.student_id)) {
            row.push('P');
            attended++;
          } else {
            row.push('A');
          }
        });

        const pct = totalSessions > 0 ? ((attended / totalSessions) * 100).toFixed(1) + '%' : '0.0%';
        row.push(attended, totalSessions, pct);
        lines.push(row.map(escapeCsv).join(','));
      });

      const csvContent = lines.join('\r\n');
      const filename = `matrix_${courseName.replace(/[^a-zA-Z0-9]/g, '_')}_${section.replace(/[^a-zA-Z0-9]/g, '_')}.csv`;

      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`
        }
      });
    }

    return new Response('Not Found', { status: 404 });
  }
};
