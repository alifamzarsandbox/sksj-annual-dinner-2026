# Testing & Visual Quality Assurance Report

**Application**: SKSJ Annual Dinner 2026 — Digital Photobooth  
**Build Tool**: Vite 6.4.6 (`base: './'`)  
**Automated Test Runner**: Playwright Core + Local Google Chrome (Headless)  
**Test Environment**: Production `dist/` bundle served over HTTP under simulated GitHub Pages subpath (`/Majlis-SKSJ-2026/`) with Chrome simulated camera device (`--use-fake-device-for-media-stream`)

---

## 1. Automated Verification Matrix (34 / 34 Passed)

| Category | Verification Check | Result | Notes / Measured Output |
|---|---|---|---|
| **Responsive Layout** | `360 × 800` (Compact Android) | PASS | Zero horizontal overflow, balanced editorial spacing |
| **Responsive Layout** | `390 × 844` (iPhone 14/15) | PASS | Zero horizontal overflow, thumb-ergonomic dock |
| **Responsive Layout** | `430 × 932` (iPhone Pro Max) | PASS | Zero horizontal overflow, balanced viewport stage |
| **Responsive Layout** | `768 × 1024` (Tablet Portrait) | PASS | Zero horizontal overflow, proportional stage |
| **Responsive Layout** | `1440 × 900` (Desktop Split) | PASS | Split-column preview gallery + live controls |
| **Simulated Camera** | Live stream startup across all 5 viewports | PASS | `1920 × 1440` natural 4:3 stream acquired |
| **Simulated Camera** | Camera flip (`user` ↔ `environment`) | PASS | Stream re-initialises cleanly without crash |
| **Simulated Camera** | Countdown cycle (`3s → 5s → 10s → Off → 3s`) | PASS | Exact state transitions |
| **Simulated Camera** | Live 3s countdown capture → Preview | PASS | ~3.4s elapsed including flash & preview compose |
| **Frame Collections** | `01 — Midnight Noir` JPEG export | PASS | `SKSJ-Annual-Dinner-2026-Midnight-Noir-*.jpg` (`1080 × 1350`) |
| **Frame Collections** | `02 — Timeless Ivory` JPEG export | PASS | Genuine archival cotton paper surface, matte recess |
| **Frame Collections** | `03 — Emerald Society` JPEG export | PASS | Verified transparent Art Deco corner filigree |
| **Frame Collections** | `04 — Royal Bordeaux` JPEG export | PASS | Concave-notched European gala double fillet |
| **Frame Collections** | `05 — The Editorial` JPEG export | PASS | Asymmetric magazine typography + left folio |
| **Frame Collections** | `06 — Golden Hour` JPEG export | PASS | Verified zero-alpha center glow (`center max alpha = 0`) |
| **Export Formats** | Hi-Res PNG export (`2160 × 2700`) | PASS | PNG IHDR header verified exact `2160 × 2700` |
| **Export Formats** | Polaroid keepsake format (`1080 × 1320`) | PASS | Filename includes `-Polaroid`, signature bottom chin |
| **Export Formats** | Landscape `3:2` Editorial Spread (`1800 × 1200`) | PASS | Dedicated right-column magazine colophon + Classic Noir |
| **Photostrip Mode** | Sequential 3-Shot vertical photostrip (`720 × 2160`) | PASS | Multi-slot assembly, individual slot selection & retake |
| **PWA & Subpath** | Service Worker registration under `/Majlis-SKSJ-2026/` | PASS | Registered cleanly with relative scope `./` |
| **PWA & Offline** | Offline reload (`context.setOffline(true)`) | PASS | Application shell loads from versioned SW cache |
| **Error & Fallback** | Camera permission denied (`NotAllowedError`) | PASS | Clear guidance + Upload from Gallery + Retry actions |
| **Privacy & Consent** | Optional Google Drive upload gate | PASS | Button disabled until explicit consent checkbox ticked |
| **Runtime Hygiene** | Console errors & uncaught page errors | PASS | `0` errors |
| **Asset Integrity** | HTTP 404 / failed requests under subpath | PASS | `0` failed requests |

---

## 2. Production Asset & Bundle Audit

| Asset | Dimensions / Type | Size | Verification |
|---|---|---|---|
| Production JS bundle | ES2020 minified | `72.6 KB` (`22.4 KB` gzip) | Single bundle, zero framework bloat |
| Production CSS bundle | Minified | `34.0 KB` (`7.2 KB` gzip) | Full luxury design system |
| Local Typography | Latin WOFF2 (`Cormorant Garamond` + `Inter`) | ~`230 KB` total cached | Zero external CDN dependencies |
| `hero-editorial.webp` | `1376 × 768` WebP | `26.9 KB` | Custom chiaroscuro editorial backdrop |
| `paper-ivory-texture.webp` | `1024 × 1024` WebP | `62.9 KB` | Archival cotton letterpress texture |
| `ornament-deco-corner.png` | `420 × 420` RGBA PNG | `23.2 KB` | Verified interior `alpha = 0` |
| `golden-hour-glow.webp` | `900 × 1125` RGBA WebP | `151.6 KB` | Verified center `alpha = 0` |
| PWA Icons & OG Card | `32px`, `180px`, `192px`, `512px`, `1200×630` | `0.8 – 73.1 KB` | Brand-consistent serif & hairline gold |

---

## 3. Iterative Visual QA Refinements Applied

Following direct visual inspection of rendered screenshots across viewports and all six exported collections, the following refinements were implemented and re-verified:
1. **Footer Breathing Margin (Midnight Noir, Emerald Society, Royal Bordeaux)**: Raised bottom typography baseline slightly (`0.77`–`0.78` of footer plinth) so `NIPAH @ EQ PLAZA` sits with balanced breathing room above outer hairline borders.
2. **Proportional Frame Drawer Thumbnails**: Upgraded lazy shelf thumbnails to supersampled `540 × 675 → 216 × 270` rendering so miniature collection previews preserve exact typographic proportions.
3. **Mobile Landing Hierarchy**: Eliminated orphan wrapping bullets in the mobile landing footer (`≤ 560px`) and applied balanced text wrapping on event schedule/dress code lines.
4. **Filter Iconography**: Replaced the studio filter icon with an editorial triple overlapping tonal-circle mark.
5. **Transition Polish**: Automatically dismiss transient loading toasts upon entering the Preview screen.

---

## 4. Scope Boundary: Automated vs. Real-Device Verification

- **Verified**: Desktop Chrome headless browser automation, simulated WebRTC camera streams (`1920 × 1440`), responsive layout emulation at 5 viewports, Canvas export dimensions/headers, subpath Service Worker offline shell caching, camera permission error UI, and consent gating.
- **Not Yet Real-Device Verified (Requires Physical Smartphones on Live HTTPS URL)**:
  - Physical **iPhone Safari** hardware camera switching, EXIF rotation on HEIC/iOS camera roll uploads, iOS native Share Sheet (`navigator.share` → Save Image / WhatsApp / Instagram Stories), and iOS "Add to Home Screen" standalone launch.
  - Physical **Android Chrome / Samsung Internet** front & rear lens switching, hardware haptic vibration feel, pinch-to-zoom ergonomics, and in-app browser redirect notice (WhatsApp/Instagram built-in webviews).
  - Live **Google Apps Script** round-trip upload to a real private Google Drive folder (only client-side consent gate & offline queueing were verified locally; live Apps Script deployment requires the administrator's Google account).

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the pre-event real-device verification checklist.
