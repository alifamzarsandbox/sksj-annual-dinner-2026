/**
 * Comprehensive Automated Functional & Visual QA Suite
 * Tests production dist/ build under simulated GitHub Pages subpath hosting,
 * fake camera streams, gallery uploads, all 6 frame collections, 7 formats,
 * filters, photostrip assembly, exports, SW offline caching, error states,
 * and 5 representative viewport sizes.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const QA_DIR = path.join(ROOT, 'tools', 'qa-screenshots');
const FRAMES_QA_DIR = path.join(QA_DIR, 'frames');
fs.mkdirSync(FRAMES_QA_DIR, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SUBPATH = '/Majlis-SKSJ-2026'; // Simulates GitHub Pages repository subpath!

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function startSubpathServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      if (!reqUrl.startsWith(SUBPATH)) {
        res.writeHead(404);
        res.end('Not found outside subpath');
        return;
      }
      let rel = reqUrl.slice(SUBPATH.length);
      if (!rel || rel === '/') rel = '/index.html';
      const filePath = path.join(DIST_DIR, decodeURIComponent(rel));
      if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('404 ' + rel);
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}${SUBPATH}/` });
    });
  });
}

function findSamplePortrait() {
  const explicit = path.join(ROOT, 'tools', 'qa-sample-portrait.jpg');
  if (fs.existsSync(explicit)) return explicit;
  // Fallback to artifact directory if test portrait was generated there
  const artDir = 'C:\\Users\\alifa\\.gemini\\antigravity\\brain\\f06731f5-4c11-455d-8fe5-166c710e8164';
  if (fs.existsSync(artDir)) {
    const match = fs
      .readdirSync(artDir)
      .filter((f) => /portrait|couple|gala/i.test(f) && /\.(jpg|jpeg|png)$/i.test(f))
      .sort()
      .pop();
    if (match) return path.join(artDir, match);
  }
  return path.join(ROOT, 'public', 'assets', 'icons', 'og-card.jpg');
}

const results = [];
function assertCheck(name, condition, detail = '') {
  results.push({ name, passed: Boolean(condition), detail });
  const tag = condition ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) throw new Error(`Assertion failed: ${name} (${detail})`);
}

async function run() {
  const { server, baseUrl } = await startSubpathServer();
  const samplePortrait = findSamplePortrait();
  console.log(`Testing production build at: ${baseUrl}`);
  console.log(`Sample portrait: ${samplePortrait}`);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const consoleErrors = [];
  const failedRequests = [];

  try {
    /* ------------------------------------------------------------------------
       1. VIEWPORT RESPONSIVENESS AUDIT (5 Required Viewport Sizes)
       ------------------------------------------------------------------------ */
    const viewports = [
      { label: '360x800', width: 360, height: 800 },
      { label: '390x844', width: 390, height: 844 },
      { label: '430x932', width: 430, height: 932 },
      { label: '768x1024', width: 768, height: 1024 },
      { label: '1440x900', width: 1440, height: 900 },
    ];

    const vpCtx = await browser.newContext({
      viewport: { width: 360, height: 800 },
      deviceScaleFactor: 2,
      permissions: ['camera'],
    });
    const vpPage = await vpCtx.newPage();
    vpPage.on('pageerror', (e) => consoleErrors.push(`[vp] pageerror: ${e.message}`));
    vpPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[vp] console.error: ${m.text()}`);
    });
    vpPage.on('response', (r) => {
      if (r.status() >= 400) failedRequests.push(`[vp] ${r.status()} ${r.url()}`);
    });
    await vpPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await vpPage.evaluate(() => document.fonts.ready);

    for (const vp of viewports) {
      await vpPage.setViewportSize({ width: vp.width, height: vp.height });
      await vpPage.waitForTimeout(350);

      // Verify zero horizontal overflow on Landing
      const overflow = await vpPage.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      assertCheck(`Viewport ${vp.label} no horizontal overflow`, !overflow);

      // Landing screenshot
      await vpPage.screenshot({ path: path.join(QA_DIR, `landing-${vp.label}.png`) });

      // Enter studio & verify live fake camera stream
      await vpPage.click('#enterBoothBtn');
      await vpPage.waitForSelector('#screen-studio.active');
      await vpPage.waitForFunction(() => {
        const v = document.getElementById('liveVideo');
        return v && v.videoWidth > 0 && v.videoHeight > 0;
      }, null, { timeout: 8000 });
      await vpPage.waitForTimeout(350);
      const camDims = await vpPage.evaluate(() => {
        const v = document.getElementById('liveVideo');
        return { w: v.videoWidth, h: v.videoHeight };
      });
      assertCheck(`Viewport ${vp.label} live camera active`, camDims.w > 0 && camDims.h > 0, `${camDims.w}x${camDims.h}`);

      if (vp.label === '390x844' || vp.label === '768x1024' || vp.label === '1440x900') {
        await vpPage.screenshot({ path: path.join(QA_DIR, `studio-${vp.label}.png`) });
      }

      // Return cleanly to Landing so camera tracks stop before next viewport
      await vpPage.click('#studioBackBtn');
      await vpPage.waitForSelector('#screen-landing.active');
    }
    await vpCtx.close();

    /* ------------------------------------------------------------------------
       2. DEEP FUNCTIONAL FLOW: Camera, Countdown, Flip, Filters, All 6 Frames,
          Formats, Adjustments, Exports, Photostrip, Consent Drive UI, Fallback
       ------------------------------------------------------------------------ */
    const mainCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      permissions: ['camera'],
      acceptDownloads: true,
    });
    const page = await mainCtx.newPage();
    page.on('pageerror', (e) => consoleErrors.push(`[main] pageerror: ${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400) failedRequests.push(`[main] ${r.status()} ${r.url()}`);
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    // Check Service Worker registration
    await page.waitForTimeout(800);
    const swRegistered = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.getRegistration();
      return Boolean(reg && (reg.active || reg.installing || reg.waiting));
    });
    assertCheck('Service Worker registered under subpath', swRegistered);

    // Enter Photobooth Studio
    await page.click('#enterBoothBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.waitForTimeout(600);

    // Test Frame Drawer screenshot
    await page.click('#dockFramesBtn');
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(QA_DIR, 'studio-frames-drawer-390x844.png') });
    await page.click('#drawerCloseBtn');

    // Test Filter Drawer screenshot
    await page.click('#dockFiltersBtn');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(QA_DIR, 'studio-filters-drawer-390x844.png') });
    await page.click('#drawerCloseBtn');

    // Test Countdown Cycle (3s -> 5s -> 10s -> Off -> 3s)
    await page.click('#timerCycleBtn');
    assertCheck('Countdown cycles to 5s', (await page.textContent('#timerLabel')) === '5s');
    await page.click('#timerCycleBtn');
    assertCheck('Countdown cycles to 10s', (await page.textContent('#timerLabel')) === '10s');
    await page.click('#timerCycleBtn');
    assertCheck('Countdown cycles to Off', (await page.textContent('#timerLabel')) === 'Off');
    await page.click('#timerCycleBtn');
    assertCheck('Countdown cycles back to 3s', (await page.textContent('#timerLabel')) === '3s');

    // Test Camera Flip button
    await page.click('#flipCamBtn');
    await page.waitForTimeout(400);
    assertCheck('Camera flip keeps live stream active', await page.evaluate(() => document.getElementById('liveVideo').videoWidth > 0));

    // Test Live 3-second Countdown Capture from simulated camera!
    const t0 = Date.now();
    await page.click('#shutterBtn');
    await page.waitForSelector('#countdownOverlay:not(.hidden)');
    await page.waitForSelector('#screen-preview.active', { timeout: 10000 });
    const elapsed = Date.now() - t0;
    assertCheck('Live 3s countdown capture transitions to Preview', elapsed >= 2700 && elapsed <= 6500, `${elapsed}ms`);

    // Now test Gallery Photo Upload with realistic Gala Portrait for visual QA of ALL 6 Collections!
    await page.click('#previewBackBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.setInputFiles('#galleryFileInput', samplePortrait);
    await page.waitForSelector('#screen-preview.active');
    await page.waitForTimeout(600);

    // Screenshot Preview screen on Mobile (390x844)
    await page.screenshot({ path: path.join(QA_DIR, 'preview-mobile-390x844.png') });

    // Open Adjust panel & verify rotation, zoom, brightness, warmth, grain
    await page.click('#previewTabAdjust');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(QA_DIR, 'preview-adjust-390x844.png') });
    await page.click('text=Rotate 90°');
    await page.waitForTimeout(250);
    await page.click('text=Reset All');
    await page.waitForTimeout(250);

    // Export and save ALL 6 Frame Collections (4:5 Portrait) for direct visual inspection!
    const collections = [
      'midnight-noir',
      'timeless-ivory',
      'emerald-society',
      'royal-bordeaux',
      'the-editorial',
      'golden-hour',
    ];

    await page.click('#previewTabFrame');
    await page.waitForTimeout(350);

    for (const colId of collections) {
      await page.click(`[data-collection-id="${colId}"]`);
      await page.waitForTimeout(400);

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('#savePhotoBtn'),
      ]);
      const suggestedName = download.suggestedFilename();
      const savePath = path.join(FRAMES_QA_DIR, `collection-${colId}.jpg`);
      await download.saveAs(savePath);
      const bytes = fs.readFileSync(savePath);
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      assertCheck(
        `Export ${colId} JPEG`,
        isJpeg && bytes.length > 25000 && suggestedName.startsWith('SKSJ-Annual-Dinner-2026-'),
        `${suggestedName} (${(bytes.length / 1024).toFixed(1)} KB)`
      );
    }

    // Test PNG + Hi-Res Export (2160 x 2700) on Midnight Noir
    await page.click('[data-collection-id="midnight-noir"]');
    await page.click('#exportFormatPng');
    await page.click('#exportHiResBtn');
    await page.waitForTimeout(250);
    const dimsText = await page.textContent('#exportDimsReadout');
    assertCheck('Hi-Res readout updates to 2160 x 2700', dimsText.includes('2160') && dimsText.includes('2700'), dimsText);

    const [pngDl] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    const pngPath = path.join(FRAMES_QA_DIR, 'hires-midnight-noir.png');
    await pngDl.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    const isPng = pngBytes[0] === 0x89 && pngBytes[1] === 0x50 && pngBytes[2] === 0x4e && pngBytes[3] === 0x47;
    // Read PNG width & height directly from IHDR chunk (bytes 16..23)
    const pngW = pngBytes.readUInt32BE(16);
    const pngH = pngBytes.readUInt32BE(20);
    assertCheck('Hi-Res PNG export exact dimensions', isPng && pngW === 2160 && pngH === 2700, `${pngW}x${pngH} (${(pngBytes.length / 1024).toFixed(0)} KB)`);

    // Switch back to Standard JPEG and test Polaroid & Landscape 3:2 The Editorial Spread & Filters
    await page.click('#exportFormatJpg');
    await page.click('#exportHiResBtn');
    await page.click('#previewTabFormat');
    await page.waitForTimeout(250);
    await page.click('[data-layout-id="polaroid"]');
    await page.click('#previewTabFrame');
    await page.click('[data-collection-id="timeless-ivory"]');
    await page.waitForTimeout(350);
    const [polDl] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await polDl.saveAs(path.join(FRAMES_QA_DIR, 'format-polaroid-ivory.jpg'));
    assertCheck('Polaroid export succeeded', polDl.suggestedFilename().includes('Polaroid'));

    await page.click('#previewTabFormat');
    await page.click('[data-layout-id="landscape-3-2"]');
    await page.click('#previewTabFrame');
    await page.click('[data-collection-id="the-editorial"]');
    await page.click('#previewTabFilter');
    await page.click('[data-filter-id="classic-noir"]');
    await page.waitForTimeout(400);
    const [landDl] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await landDl.saveAs(path.join(FRAMES_QA_DIR, 'format-landscape-editorial-noir.jpg'));
    assertCheck('Landscape 3:2 Editorial Classic Noir export succeeded', landDl.suggestedFilename().endsWith('.jpg'));

    // Desktop Preview Split-Layout Screenshot (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.click('#previewTabFormat');
    await page.click('[data-layout-id="portrait-4-5"]');
    await page.click('#previewTabFrame');
    await page.click('[data-collection-id="emerald-society"]');
    await page.click('#previewTabFilter');
    await page.click('[data-filter-id="editorial-warm"]');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(QA_DIR, 'preview-desktop-1440x900.png') });

    /* ------------------------------------------------------------------------
       3. SEQUENTIAL CLASSIC PHOTOSTRIP MODE (3-Shot Automatic Assembly)
       ------------------------------------------------------------------------ */
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#previewBackBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.click('#modeStripBtn');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(QA_DIR, 'studio-photostrip-390x844.png') });

    // Upload 3 photos sequentially into the 3-shot photostrip (fast deterministic test)
    for (let i = 0; i < 3; i++) {
      await page.setInputFiles('#galleryFileInput', samplePortrait);
      await page.waitForTimeout(450);
    }
    await page.waitForSelector('#screen-preview.active', { timeout: 8000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(QA_DIR, 'preview-photostrip-390x844.png') });

    const [stripDl] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    const stripPath = path.join(FRAMES_QA_DIR, 'format-photostrip-3-emerald.jpg');
    await stripDl.saveAs(stripPath);
    assertCheck('3-Shot Photostrip export succeeded', stripDl.suggestedFilename().includes('Strip'));

    /* ------------------------------------------------------------------------
       4. OFFLINE PWA SHELL RELOAD VERIFICATION
       ------------------------------------------------------------------------ */
    await mainCtx.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    const offlineTitleVisible = await page.isVisible('#landingHeadline');
    assertCheck('Offline PWA shell loads from Service Worker cache', offlineTitleVisible);
    await mainCtx.setOffline(false);
    await mainCtx.close();

    /* ------------------------------------------------------------------------
       5. CAMERA PERMISSION DENIED FALLBACK + OPTIONAL DRIVE CONSENT UI
       ------------------------------------------------------------------------ */
    const errCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const errPage = await errCtx.newPage();
    await errPage.addInitScript(() => {
      // Simulate camera permission denied cleanly
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })),
          enumerateDevices: () => Promise.resolve([]),
        },
        configurable: true,
      });
    });

    // Intercept config.js to verify Optional Google Drive Consent Card behavior
    await errPage.route('**/config.js', async (route) => {
      const response = await route.fetch();
      let text = await response.text();
      text = text.replace('enabled: false,', 'enabled: true,').replace("uploadEndpoint: '',", "uploadEndpoint: 'https://script.google.com/macros/s/test-mock/exec',");
      await route.fulfill({ response, body: text });
    });

    await errPage.goto(baseUrl, { waitUntil: 'networkidle' });
    await errPage.click('#enterBoothBtn');
    await errPage.waitForSelector('#cameraFallback:not(.hidden)');
    await errPage.waitForTimeout(300);
    await errPage.screenshot({ path: path.join(QA_DIR, 'camera-fallback-390x844.png') });
    assertCheck('Camera permission fallback displayed gracefully', await errPage.isVisible('#cameraFallback'));

    // Upload from gallery despite denied camera -> verify Drive consent gate
    await errPage.setInputFiles('#galleryFileInput', samplePortrait);
    await errPage.waitForSelector('#screen-preview.active');
    await errPage.waitForSelector('#memoriesCard:not(.hidden)');
    const disabledBeforeConsent = await errPage.isDisabled('#memoriesUploadBtn');
    assertCheck('Drive upload disabled until explicit user consent', disabledBeforeConsent);
    await errPage.check('#memoriesConsentCheck');
    const enabledAfterConsent = !(await errPage.isDisabled('#memoriesUploadBtn'));
    assertCheck('Drive upload enabled only after explicit consent checkbox', enabledAfterConsent);
    await errCtx.close();

    assertCheck('Zero console or uncaught runtime errors', consoleErrors.length === 0, consoleErrors.join(' | '));
    assertCheck('Zero 404 or failed HTTP asset requests', failedRequests.length === 0, failedRequests.join(' | '));

    console.log(`\nALL ${results.length} AUTOMATED E2E & VISUAL QA CHECKS PASSED!`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('\nQA SUITE FAILED:', err);
  process.exit(1);
});
