# SKSJ Annual Dinner 2026 — Digital Photobooth

**A Night to Remember** · *Good company. Beautiful memories.*

An exclusive, luxury editorial Progressive Web App (PWA) Digital Photobooth created for **Annual Dinner SKSJ 2026** (**Sekolah Kebangsaan Subang Jaya**), hosted on **Sunday, 29 November 2026 (6:30 PM – 10:00 PM)** at **Nipah @ EQ Plaza**.

Designed with the restrained visual elegance of a five-star black-tie gala, high-fashion print editorials, and archival stationery — engineered for fast performance on ordinary smartphones over hotel Wi-Fi.

---

## Highlights & Capabilities

### Luxury Editorial Design System
- **Palette**: Obsidian Black (`#101110`), Charcoal (`#1C1D1B`), Champagne Gold (`#D9BD8C`), Warm Ivory (`#F4E8D3`), Muted Stone (`#A39B8D`), Deep Emerald (`#12372B`), and Royal Bordeaux (`#461F2C`).
- **Locally Hosted Typography**: Self-hosted Latin WOFF2/WOFF subsets of **Cormorant Garamond** and **Inter** — zero external font CDN latency and full offline typography integrity.
- **Bespoke Visual Assets**: Optimised editorial architectural hero backdrop, genuine French archival cotton paper texture, verified zero-alpha-interior Cartier-inspired Art Deco corner filigree, and subtle golden-hour perimeter light warmth combined with precision Canvas vector typography.

### Six Individually Crafted Frame Collections
Each collection features its own architectural geometry, border language, surface texture, and editorial typography:
1. **01 — Midnight Noir**: Obsidian couture matte, champagne-gold hairlines, corner L-accents, diamond clasp.
2. **02 — Timeless Ivory**: Tactile archival cotton paper surface, blind-debossed letterpress plate mark, museum gallery matte.
3. **03 — Emerald Society**: Deep velvet emerald, bespoke Art Deco corner filigree, stepped chamfered gold rails.
4. **04 — Royal Bordeaux**: Nocturnal burgundy velvet, European concave-notched double fillet, warm ivory typography.
5. **05 — The Editorial**: High-fashion magazine grid with asymmetric footer typography, expansive photographic space, and a dedicated asymmetric 3:2 editorial spread.
6. **06 — Golden Hour**: Warm espresso-bronze matte, brushed satin champagne borders, subtle medium-format perimeter optical warmth.

### Seven Export Formats & Hi-Res Mode
- **Portrait 4:5** (`1080 × 1350`, Hi-Res `2160 × 2700`)
- **Story 9:16** (`1080 × 1920`, Hi-Res `1620 × 2880`)
- **Square 1:1** (`1080 × 1080`, Hi-Res `2160 × 2160`)
- **Landscape 3:2** (`1800 × 1200`, Hi-Res `2700 × 1800`)
- **Polaroid** (`1080 × 1320`, Hi-Res `2160 × 2640`)
- **Classic 3-Shot Photostrip** (`720 × 2160`, Hi-Res `1080 × 3240`)
- **Classic 4-Shot Photostrip** (`720 × 2400`, Hi-Res `1080 × 3600`)

### Camera, Filters, Photostrip & Export
- Live front/rear camera switching, natural 4:3 sensor constraints, mirror toggle synced between preview and export, `Off / 3s / 5s / 10s` cinematic countdown, shutter flash, pinch-to-zoom, drag-to-reposition, 90° rotation, and gallery upload fallback with EXIF orientation support.
- **Classic Photostrip Mode**: Automatic sequential 3- or 4-shot capture with live progress HUD, thumbnail tray, and individual frame retake/replacement.
- **Seven Photographic Presets**: *Original*, *Editorial Warm*, *Classic Noir*, *Vintage Film*, *Soft Champagne*, *Timeless Portrait*, and *Cinematic Evening*, plus progressive-disclosure sliders for Brightness, Contrast, Warmth, Saturation, and subtle Film Grain.
- **Export & Native Sharing**: High-quality JPEG or lossless PNG export, meaningful sequential filenames (`SKSJ-Annual-Dinner-2026-Midnight-Noir-001.jpg`), Native Web Share API (`navigator.share` with file attachment for WhatsApp/Instagram/AirDrop), and automatic download fallback.
- **Privacy-First Optional Google Drive Archive**: Disabled by default. When enabled by the event coordinator, requires an explicit guest consent checkbox before uploading to a private Drive folder via hardened Google Apps Script ([`google-apps-script/Code.gs`](google-apps-script/Code.gs)).
- **Offline-Ready PWA**: Installable Web App Manifest, custom luxury app icons, and subpath-safe versioned Service Worker (`public/sw.js`).

---

## Project Structure

```text
├── index.html                        # Application shell & semantic screens
├── vite.config.js                    # Relative-path GitHub Pages Vite config
├── public/
│   ├── config.js                     # Runtime Administrator Event Configuration
│   ├── manifest.webmanifest          # PWA Web App Manifest
│   ├── sw.js                         # Versioned offline shell Service Worker
│   ├── .nojekyll                     # GitHub Pages static marker
│   └── assets/
│       ├── icons/                    # PWA icons, favicon & Open Graph card
│       ├── ornaments/                # Verified transparent Art Deco filigree
│       └── textures/                 # Editorial hero, cotton paper & perimeter glow
├── src/
│   ├── main.js                       # Entry point & locally bundled Latin fonts
│   ├── styles/                       # Modular luxury design tokens & screen CSS
│   ├── frames/
│   │   ├── layouts.js                # 7 format dimensions & slot geometry
│   │   ├── collections.js            # 6 bespoke luxury frame designs
│   │   └── renderer.js               # Live transparent overlay & Hi-Res compositor
│   └── js/
│       ├── app.js                    # Core photobooth state & UX controller
│       ├── camera.js                 # Stream lifecycle, fallback & EXIF image loader
│       ├── filters.js                # 7 film presets + fine-tune grading engine
│       ├── gestures.js               # Pointer/touch pan & pinch-to-zoom
│       ├── export.js                 # JPEG/PNG export, Web Share API & haptics
│       ├── driveUpload.js            # Explicit-consent Drive uploader & offline queue
│       └── config.js                 # Runtime config merger
├── google-apps-script/
│   └── Code.gs                       # Hardened optional private Google Drive receiver
├── tools/
│   ├── process_assets.py             # Asset optimisation & alpha transparency verifier
│   ├── generate-brand-assets.mjs     # PWA icons & OG card generator
│   ├── generate-promo-kit.mjs        # Confirmed-URL QR, WhatsApp card & A4 display generator
│   └── verify-e2e.mjs                # Automated Playwright E2E & responsive QA suite
├── docs/
│   ├── ADMIN_GUIDE.md                # Administrator customisation & Drive guide
│   ├── DEPLOYMENT.md                 # GitHub Pages & QR promotional kit guide
│   └── TESTING_REPORT.md             # Automated & visual QA verification report
└── .github/workflows/deploy.yml      # GitHub Pages CI/CD deployment workflow
```

---

## Local Development & Verification

```powershell
# Install dependencies
npm install

# Run local development server
npm run dev

# Build optimised production bundle into dist/
npm run build

# Run full automated Playwright E2E & visual QA suite against dist/
npm run test:e2e
```

---

## Documentation

- [Administrator Configuration Guide](docs/ADMIN_GUIDE.md)
- [GitHub Pages Deployment & QR Promotional Kit Guide](docs/DEPLOYMENT.md)
- [Automated & Visual Quality Assurance Report](docs/TESTING_REPORT.md)

---

*Built exclusively for Sekolah Kebangsaan Subang Jaya — Annual Dinner SKSJ 2026. Inspired functionally by standard browser-based event photobooths; all visual identity, typography, architecture, and frame collections are entirely original.*
