/**
 * Captures high-resolution (2x Retina) real UI screenshots of the production SKSJ 2026
 * Digital Photobooth build + exact DOM button bounding boxes for the 30-second video tutorial.
 *
 * Uses prepped headroom-safe real photos from `tools/tutorial-assets/prepped/` (derived from `sample/`):
 *  - portrait-main.jpg  -> Camera portrait live preview, countdown, keepsake, Timeless Ivory center card
 *  - portrait-alt.jpg   -> Midnight Noir Portrait Outro card
 *  - group-wide.jpg     -> Studio Group (Wide 3:2) screen & Group keepsake
 *  - strip-1/2/3.jpg    -> 3 distinct real shots inside the Midnight Navy 3-Shot Photo Strip
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'tools', 'tutorial-assets');
const PREPPED_DIR = path.join(OUT_DIR, 'prepped');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SUBPATH = '/sksj-annual-dinner-2026';

const portraitMain = path.join(PREPPED_DIR, 'portrait-main.jpg');
const portraitAlt = path.join(PREPPED_DIR, 'portrait-alt.jpg');
const groupWide = path.join(PREPPED_DIR, 'group-wide.jpg');
const strip1 = path.join(PREPPED_DIR, 'strip-1.jpg');
const strip2 = path.join(PREPPED_DIR, 'strip-2.jpg');
const strip3 = path.join(PREPPED_DIR, 'strip-3.jpg');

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

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      if (reqUrl === '/__cam_portrait.jpg') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        fs.createReadStream(portraitMain).pipe(res);
        return;
      }
      if (reqUrl === '/__cam_group.jpg') {
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        fs.createReadStream(groupWide).pipe(res);
        return;
      }
      if (!reqUrl.startsWith(SUBPATH)) {
        res.writeHead(404);
        res.end('Not found');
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
      resolve({ server, baseUrl: `http://127.0.0.1:${port}${SUBPATH}/`, origin: `http://127.0.0.1:${port}` });
    });
  });
}

async function rectNorm(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2) / window.innerWidth,
      y: (r.top + r.height / 2) / window.innerHeight,
      w: r.width / window.innerWidth,
      h: r.height / window.innerHeight,
      left: r.left / window.innerWidth,
      top: r.top / window.innerHeight,
    };
  }, selector);
}

async function run() {
  const { server, baseUrl, origin } = await startServer();
  console.log(`Capturing real UI tutorial assets from ${baseUrl}`);

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });

  try {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      acceptDownloads: true,
    });
    const page = await ctx.newPage();

    // Inject canvas-driven camera MediaStream that can switch between Portrait and Group sample photos!
    await page.addInitScript(({ portraitUrl, groupUrl }) => {
      window.__TUTORIAL_CAM_MODE__ = 'portrait';
      const imgs = {};
      const loadImg = (key, url) =>
        new Promise((resolve, reject) => {
          if (imgs[key] && imgs[key].complete) return resolve(imgs[key]);
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imgs[key] = img;
            resolve(img);
          };
          img.onerror = reject;
          img.src = url;
        });

      const fakeGetUserMedia = async () => {
        await Promise.all([loadImg('portrait', portraitUrl), loadImg('group', groupUrl)]);
        const canvas = document.createElement('canvas');
        canvas.width = 1440;
        canvas.height = 1200;
        const c = canvas.getContext('2d');

        const draw = () => {
          const mode = window.__TUTORIAL_CAM_MODE__ === 'group' ? 'group' : 'portrait';
          const img = imgs[mode];
          if (!img) return;
          // Match exact target aperture aspect cleanly (Group 1648x776 = 2.123:1, Portrait 948x798 = 1.188:1)
          const targetW = mode === 'group' ? 2124 : 1188;
          const targetH = 1000;
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = (canvas.width - dw) / 2;
          const dy = (canvas.height - dh) / 2;
          c.drawImage(img, dx, dy, dw, dh);
        };
        draw();
        const timer = setInterval(draw, 80);
        const stream = canvas.captureStream(30);
        const track = stream.getVideoTracks()[0];
        if (track) {
          const origStop = track.stop.bind(track);
          track.stop = () => {
            clearInterval(timer);
            origStop();
          };
          track.getSettings = () => ({ facingMode: 'environment', width: 1188, height: 1000 });
        }
        return stream;
      };

      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: fakeGetUserMedia,
          enumerateDevices: async () => [
            { kind: 'videoinput', deviceId: 'front', label: 'Front Camera' },
            { kind: 'videoinput', deviceId: 'rear', label: 'Rear Camera' },
          ],
        },
        configurable: true,
      });
    }, { portraitUrl: `${origin}/__cam_portrait.jpg`, groupUrl: `${origin}/__cam_group.jpg` });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);

    const buttons = {};

    // 1. Landing Screen
    buttons.enterBoothBtn = await rectNorm(page, '#enterBoothBtn');
    buttons.enterStripBtn = await rectNorm(page, '#enterStripBtn');
    buttons.landingGallery = await rectNorm(page, '.landing-gallery-link');
    await page.screenshot({ path: path.join(OUT_DIR, '01-landing.png') });

    // 2. Studio — Midnight Noir (Portrait)
    await page.click('#enterBoothBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.waitForFunction(() => {
      const v = document.getElementById('liveVideo');
      return v && v.videoWidth > 0 && v.readyState >= 2;
    }, null, { timeout: 8000 });
    await page.waitForTimeout(600);

    buttons.frameNoir = await rectNorm(page, '[data-frame-choice="midnight-noir"]');
    buttons.frameIvory = await rectNorm(page, '[data-frame-choice="timeless-ivory"]');
    buttons.frameNavy = await rectNorm(page, '[data-frame-choice="midnight-navy"]');
    buttons.orientPortrait = await rectNorm(page, '[data-orient-choice="portrait-4-5"]');
    buttons.orientGroup = await rectNorm(page, '[data-orient-choice="landscape-3-2"]');
    buttons.modeStrip = await rectNorm(page, '#modeStripBtn');
    buttons.shutterBtn = await rectNorm(page, '#shutterBtn');
    buttons.flipCamBtn = await rectNorm(page, '#flipCamBtn');
    await page.screenshot({ path: path.join(OUT_DIR, '02-studio-noir.png') });

    // 3. Studio — Timeless Ivory (Portrait)
    await page.click('[data-frame-choice="timeless-ivory"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, '03-studio-ivory.png') });

    // 4. Studio — Midnight Navy (Portrait)
    await page.click('[data-frame-choice="midnight-navy"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, '04-studio-navy.png') });

    // 5. Studio — Midnight Navy (Group Wide 3:2 using the real 5-cikgu landscape group photo!)
    await page.evaluate(() => {
      window.__TUTORIAL_CAM_MODE__ = 'group';
    });
    await page.click('[data-orient-choice="landscape-3-2"]');
    await page.waitForTimeout(550);
    await page.screenshot({ path: path.join(OUT_DIR, '05-studio-navy-group.png') });

    // Back to Portrait Navy for Countdown 3, 2, 1 screenshots
    await page.evaluate(() => {
      window.__TUTORIAL_CAM_MODE__ = 'portrait';
    });
    await page.click('[data-orient-choice="portrait-4-5"]');
    await page.waitForTimeout(450);

    for (const n of ['3', '2', '1']) {
      await page.evaluate((num) => {
        const ov = document.getElementById('countdownOverlay');
        const el = document.getElementById('countdownNum');
        const sub = document.getElementById('countdownSub');
        ov.classList.remove('hidden');
        el.textContent = num;
        sub.textContent = num === '1' ? 'Smile!' : 'Get ready...';
      }, n);
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(OUT_DIR, `06-countdown-${n}.png`) });
    }
    await page.evaluate(() => {
      document.getElementById('countdownOverlay').classList.add('hidden');
    });

    // 6. Preview — Midnight Navy (Portrait Main, clean without toast)
    await page.setInputFiles('#galleryFileInput', portraitMain);
    await page.waitForSelector('#screen-preview.active');
    // Explicitly enforce Portrait 4:5 (in case upload auto-switched on landscape-aspect crop)
    await page.click('[data-preview-orient="portrait-4-5"]');
    await page.waitForTimeout(550);
    await page.evaluate(() => {
      const t = document.getElementById('appToast');
      if (t) t.classList.remove('show');
    });
    await page.waitForTimeout(200);

    buttons.savePhotoBtn = await rectNorm(page, '#savePhotoBtn');
    buttons.shareMomentBtn = await rectNorm(page, '#shareMomentBtn');
    buttons.previewFrameNoir = await rectNorm(page, '[data-preview-frame="midnight-noir"]');
    buttons.previewFrameIvory = await rectNorm(page, '[data-preview-frame="timeless-ivory"]');
    buttons.previewFrameNavy = await rectNorm(page, '[data-preview-frame="midnight-navy"]');
    await page.screenshot({ path: path.join(OUT_DIR, '07-preview-navy.png') });

    // Trigger Save Photo to capture authentic saved toast + Midnight Navy Portrait keepsake
    const [dlNavy] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await dlNavy.saveAs(path.join(OUT_DIR, 'keepsake-navy-portrait.jpg'));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_DIR, '08-preview-saved.png') });

    // Export Timeless Ivory Portrait keepsake (Portrait Main — champagne baju Melayu!)
    await page.click('[data-preview-frame="timeless-ivory"]');
    await page.waitForTimeout(380);
    const [dlIvory] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await dlIvory.saveAs(path.join(OUT_DIR, 'keepsake-ivory-portrait.jpg'));

    // Export Midnight Noir Portrait keepsake using Portrait Alt (cikgu & child!)
    await page.click('#previewBackBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.click('[data-frame-choice="midnight-noir"]');
    await page.waitForTimeout(250);
    await page.setInputFiles('#galleryFileInput', portraitAlt);
    await page.waitForSelector('#screen-preview.active');
    await page.click('[data-preview-orient="portrait-4-5"]');
    await page.waitForTimeout(450);
    const [dlNoir] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await dlNoir.saveAs(path.join(OUT_DIR, 'keepsake-noir-portrait.jpg'));

    // Export Midnight Navy 3-Shot Strip using 3 DISTINCT real photos from sample/!
    await page.click('#previewBackBtn');
    await page.waitForSelector('#screen-studio.active');
    await page.click('#modeStripBtn');
    await page.click('[data-frame-choice="midnight-navy"]');
    await page.waitForTimeout(350);
    for (const photoFile of [strip1, strip2, strip3]) {
      await page.setInputFiles('#galleryFileInput', photoFile);
      await page.waitForTimeout(420);
    }
    await page.waitForSelector('#screen-preview.active', { timeout: 8000 });
    await page.waitForTimeout(480);
    const [dlStrip] = await Promise.all([page.waitForEvent('download'), page.click('#savePhotoBtn')]);
    await dlStrip.saveAs(path.join(OUT_DIR, 'keepsake-navy-strip.jpg'));

    fs.writeFileSync(path.join(OUT_DIR, 'buttons.json'), JSON.stringify(buttons, null, 2));
    console.log('Successfully captured all real-sample tutorial screens, keepsakes, and button coordinates!');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('CAPTURE FAILED:', err);
  process.exit(1);
});
