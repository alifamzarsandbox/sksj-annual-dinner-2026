/**
 * ============================================================================
 * SKSJ ANNUAL DINNER 2026 — OPTIONAL PRIVATE GOOGLE DRIVE ARCHIVE RECEIVER
 * ============================================================================
 * Deploy once using the event administrator's Google account:
 *   1. Create a PRIVATE folder in Google Drive (e.g. "SKSJ Annual Dinner 2026 — Memories").
 *      Do NOT share this folder publicly with edit access.
 *   2. Copy the folder ID from its URL: https://drive.google.com/drive/folders/<FOLDER_ID>
 *   3. Visit https://script.google.com -> New project -> paste this file.
 *   4. Update FOLDER_ID below (and optionally EVENT_PASSCODE).
 *   5. Click Deploy -> New deployment -> Type: Web app
 *        - Execute as: Me (your account owns the private folder)
 *        - Who has access: Anyone (guests do not need Google login; script only
 *          accepts validated JPEG/PNG uploads into the designated folder)
 *   6. Copy the generated Web App URL (https://script.google.com/macros/s/.../exec)
 *      into public/config.js -> googleDrive.uploadEndpoint and set enabled: true.
 */

const CONFIG = {
  // REQUIRED: Paste your private Google Drive destination folder ID here
  FOLDER_ID: 'PASTE_YOUR_PRIVATE_DRIVE_FOLDER_ID_HERE',

  // OPTIONAL: If set to a non-empty string, must match config.js -> googleDrive.eventPasscode
  EVENT_PASSCODE: '',

  // Maximum allowed decoded image size (bytes) — 12 MB
  MAX_BYTES: 12 * 1024 * 1024,

  // Abuse protection: max uploads allowed per 10-minute rolling window across the event
  MAX_UPLOADS_PER_10_MIN: 180,

  // Allowed image MIME types
  ALLOWED_MIMES: ['image/jpeg', 'image/png'],
};

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'SKSJ Annual Dinner 2026 — Digital Photobooth Archive',
    configured: CONFIG.FOLDER_ID !== 'PASTE_YOUR_PRIVATE_DRIVE_FOLDER_ID_HERE',
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Missing request payload.' });
    }

    if (!CONFIG.FOLDER_ID || CONFIG.FOLDER_ID === 'PASTE_YOUR_PRIVATE_DRIVE_FOLDER_ID_HERE') {
      return jsonResponse({ ok: false, error: 'Destination Google Drive folder is not configured.' });
    }

    const body = JSON.parse(e.postData.contents);

    // 1. Optional passcode verification
    if (CONFIG.EVENT_PASSCODE && String(body.passcode || '') !== CONFIG.EVENT_PASSCODE) {
      return jsonResponse({ ok: false, error: 'Invalid event access code.' });
    }

    // 2. Duplicate upload protection using clientUploadId (stored for 6 hours)
    const cache = CacheService.getScriptCache();
    const uploadId = sanitizeToken(body.clientUploadId);
    if (uploadId) {
      const dupKey = 'dup_' + uploadId;
      if (cache.get(dupKey)) {
        return jsonResponse({ ok: true, duplicate: true, message: 'Already archived.' });
      }
    }

    // 3. Global rate-limit protection against automated upload abuse
    const rateKey = 'rate_window_' + Math.floor(Date.now() / (10 * 60 * 1000));
    const currentCount = parseInt(cache.get(rateKey) || '0', 10);
    if (currentCount >= CONFIG.MAX_UPLOADS_PER_10_MIN) {
      return jsonResponse({
        ok: false,
        error: 'The event archive is receiving heavy traffic. Please retry in a moment.',
      });
    }

    // 4. Decode and validate image size
    const base64Data = String(body.data || '');
    if (!base64Data) {
      return jsonResponse({ ok: false, error: 'No image data supplied.' });
    }
    const bytes = Utilities.base64Decode(base64Data);
    if (!bytes || bytes.length < 128 || bytes.length > CONFIG.MAX_BYTES) {
      return jsonResponse({ ok: false, error: 'Image size is outside permitted bounds.' });
    }

    // 5. Server-side magic-byte signature validation (JPEG or PNG only)
    const isJpeg = (bytes[0] & 0xff) === 0xff && (bytes[1] & 0xff) === 0xd8;
    const isPng =
      (bytes[0] & 0xff) === 0x89 &&
      (bytes[1] & 0xff) === 0x50 &&
      (bytes[2] & 0xff) === 0x4e &&
      (bytes[3] & 0xff) === 0x47;

    if (!isJpeg && !isPng) {
      return jsonResponse({ ok: false, error: 'Only valid JPEG or PNG photographs are accepted.' });
    }

    const verifiedMime = isPng ? 'image/png' : 'image/jpeg';
    const ext = isPng ? '.png' : '.jpg';

    // 6. Generate safe, collision-proof unique filename
    const rawBase = String(body.filename || 'SKSJ-Annual-Dinner-2026')
      .replace(/\.[^.]+$/, '')
      .replace(/[^A-Za-z0-9._-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 88);
    const stamp = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'HHmmss');
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const finalName = rawBase + '-' + stamp + '-' + rand + ext;

    // 7. Save cleanly into private destination folder
    const folder = DriveApp.getFolderById(CONFIG.FOLDER_ID);
    const blob = Utilities.newBlob(bytes, verifiedMime, finalName);
    const created = folder.createFile(blob);

    // Record rate count and duplicate token
    cache.put(rateKey, String(currentCount + 1), 660);
    if (uploadId) {
      cache.put('dup_' + uploadId, created.getId(), 21600);
    }

    return jsonResponse({
      ok: true,
      id: created.getId(),
      name: finalName,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: String((err && err.message) || err || 'Unexpected server error.'),
    });
  }
}

function sanitizeToken(val) {
  if (!val) return '';
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(val));
  return digest
    .slice(0, 12)
    .map(function (b) {
      return ('0' + ((b + 256) % 256).toString(16)).slice(-2);
    })
    .join('');
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
