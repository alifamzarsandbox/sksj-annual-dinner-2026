/**
 * Generates luxury Cartier-grade PWA icons and Open Graph social sharing artwork
 * using Playwright + locally bundled Cormorant Garamond & Inter typography.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'icons');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function fontDataUri(relPath) {
  const full = path.join(ROOT, 'node_modules', relPath);
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:font/woff2;base64,${b64}`;
}

function imageDataUri(relPath, mime) {
  const full = path.join(ROOT, relPath);
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:${mime};base64,${b64}`;
}

const serifLight = fontDataUri('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff2');
const serifLightItalic = fontDataUri('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-italic.woff2');
const serifRegular = fontDataUri('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2');
const serifMedium = fontDataUri('@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2');
const sansRegular = fontDataUri('@fontsource/inter/files/inter-latin-400-normal.woff2');
const sansMedium = fontDataUri('@fontsource/inter/files/inter-latin-500-normal.woff2');
const heroBackdrop = imageDataUri('public/assets/textures/hero-editorial.webp', 'image/webp');

const fontFaces = `
  @font-face { font-family: 'Cormorant Garamond'; font-weight: 300; font-style: normal; src: url('${serifLight}') format('woff2'); }
  @font-face { font-family: 'Cormorant Garamond'; font-weight: 300; font-style: italic; src: url('${serifLightItalic}') format('woff2'); }
  @font-face { font-family: 'Cormorant Garamond'; font-weight: 400; font-style: normal; src: url('${serifRegular}') format('woff2'); }
  @font-face { font-family: 'Cormorant Garamond'; font-weight: 500; font-style: normal; src: url('${serifMedium}') format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 400; font-style: normal; src: url('${sansRegular}') format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 500; font-style: normal; src: url('${sansMedium}') format('woff2'); }
`;

function iconHtml(size, maskable = false) {
  const pad = maskable ? Math.round(size * 0.16) : Math.round(size * 0.085);
  const innerPad = pad + Math.round(size * 0.032);
  const isTiny = size <= 48;
  return `<!doctype html><html><head><style>
    ${fontFaces}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${size}px; height: ${size}px; overflow: hidden;
      background: radial-gradient(circle at 32% 24%, #222320 0%, #101110 72%);
      display: flex; align-items: center; justify-content: center;
      position: relative;
    }
    .outer {
      position: absolute; inset: ${pad}px;
      border: ${Math.max(1, size * 0.006)}px solid rgba(217, 189, 140, 0.52);
    }
    .inner {
      position: absolute; inset: ${innerPad}px;
      border: ${Math.max(1, size * 0.003)}px solid rgba(217, 189, 140, 0.24);
    }
    .diamond {
      position: absolute;
      width: ${Math.max(4, size * 0.022)}px;
      height: ${Math.max(4, size * 0.022)}px;
      background: #D9BD8C;
      transform: rotate(45deg);
    }
    .d-top { top: ${pad - size * 0.011}px; left: calc(50% - ${size * 0.011}px); }
    .d-bot { bottom: ${pad - size * 0.011}px; left: calc(50% - ${size * 0.011}px); }
    .content {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; z-index: 2;
    }
    .mono {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-weight: ${isTiny ? 500 : 400};
      font-size: ${Math.round(size * (isTiny ? 0.5 : maskable ? 0.25 : 0.31))}px;
      letter-spacing: ${isTiny ? '0.02em' : '0.08em'};
      line-height: 0.96;
      color: #F4E8D3;
      padding-left: ${isTiny ? 0 : Math.round(size * 0.02)}px;
    }
    .rule {
      width: ${Math.round(size * (maskable ? 0.26 : 0.34))}px;
      height: ${Math.max(1, Math.round(size * 0.004))}px;
      background: linear-gradient(90deg, transparent, #D9BD8C, transparent);
      margin: ${Math.round(size * 0.04)}px 0;
    }
    .year {
      font-family: 'Inter', sans-serif;
      font-weight: 500;
      font-size: ${Math.round(size * (maskable ? 0.064 : 0.078))}px;
      letter-spacing: 0.32em;
      padding-left: 0.32em;
      color: #D9BD8C;
    }
  </style></head><body>
    ${isTiny ? '' : '<div class="outer"></div><div class="inner"></div><div class="diamond d-top"></div><div class="diamond d-bot"></div>'}
    <div class="content">
      <div class="mono">${isTiny ? 'S' : 'SKSJ'}</div>
      ${isTiny ? '' : '<div class="rule"></div><div class="year">2026</div>'}
    </div>
  </body></html>`;
}

function ogCardHtml() {
  return `<!doctype html><html><head><style>
    ${fontFaces}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1200px; height: 630px; overflow: hidden;
      background: #101110; position: relative;
      display: flex; align-items: center; justify-content: center;
      color: #F4E8D3;
    }
    .bg {
      position: absolute; inset: 0;
      background: url('${heroBackdrop}') center/cover no-repeat;
      opacity: 0.56;
    }
    .veil {
      position: absolute; inset: 0;
      background: linear-gradient(90deg, rgba(16,17,16,0.92) 0%, rgba(16,17,16,0.68) 55%, rgba(16,17,16,0.82) 100%);
    }
    .border {
      position: absolute; inset: 28px;
      border: 1px solid rgba(217, 189, 140, 0.36);
    }
    .inner {
      position: relative; z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      gap: 14px;
    }
    .top {
      font-family: 'Inter', sans-serif; font-size: 15px; font-weight: 500;
      letter-spacing: 0.34em; text-transform: uppercase; color: #D9BD8C;
    }
    h1 {
      font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 300;
      font-size: 92px; line-height: 0.96; letter-spacing: -0.02em; color: #F4E8D3;
    }
    h1 em { font-style: italic; color: #E8CFA2; }
    .div {
      width: 220px; height: 1px;
      background: linear-gradient(90deg, transparent, #D9BD8C, transparent);
      margin: 8px 0;
    }
    .meta {
      font-family: 'Inter', sans-serif; font-size: 16px;
      letter-spacing: 0.24em; text-transform: uppercase; color: #EFE5D5;
    }
    .tag {
      font-family: 'Cormorant Garamond', serif; font-style: italic;
      font-size: 28px; color: #A39B8D; margin-top: 6px;
    }
  </style></head><body>
    <div class="bg"></div><div class="veil"></div><div class="border"></div>
    <div class="inner">
      <div class="top">SKSJ / 2026 &nbsp;·&nbsp; THE ANNUAL GALA</div>
      <h1>A Night <em>to Remember</em></h1>
      <div class="div"></div>
      <div class="meta">ANNUAL DINNER SKSJ 2026 &nbsp;·&nbsp; 29 NOVEMBER 2026 &nbsp;·&nbsp; NIPAH @ EQ PLAZA</div>
      <div class="tag">Good company. Beautiful memories. — Digital Photobooth</div>
    </div>
  </body></html>`;
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
  try {
    const specs = [
      { file: 'favicon-32.png', size: 32, maskable: false },
      { file: 'apple-touch-icon.png', size: 180, maskable: false },
      { file: 'icon-192.png', size: 192, maskable: false },
      { file: 'icon-512.png', size: 512, maskable: false },
      { file: 'icon-maskable-512.png', size: 512, maskable: true },
    ];

    for (const s of specs) {
      const page = await browser.newPage({ viewport: { width: s.size, height: s.size }, deviceScaleFactor: 1 });
      await page.setContent(iconHtml(s.size, s.maskable), { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(OUT_DIR, s.file);
      await page.screenshot({ path: outPath, type: 'png' });
      await page.close();
      console.log(`[OK] ${s.file} (${s.size}x${s.size})`);
    }

    const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await ogPage.setContent(ogCardHtml(), { waitUntil: 'networkidle' });
    await ogPage.evaluate(() => document.fonts.ready);
    await ogPage.screenshot({ path: path.join(OUT_DIR, 'og-card.jpg'), type: 'jpeg', quality: 90 });
    await ogPage.close();
    console.log('[OK] og-card.jpg (1200x630)');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
