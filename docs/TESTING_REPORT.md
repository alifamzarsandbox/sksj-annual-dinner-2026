# Testing & Visual Quality Assurance Report (Streamlined Senior-Friendly Edition)

**Application**: SKSJ Annual Dinner 2026 — Digital Photobooth  
**Live HTTPS URL**: https://alifamzarsandbox.github.io/sksj-annual-dinner-2026/  
**Build Tool**: Vite 6.4.6 (`base: './'`)  
**Bundle Footprint**: JS `42.8 KB` (`14.0 KB` gzip) · CSS `29.5 KB` (`6.5 KB` gzip)

---

## 1. Automated Verification Matrix (`npm run test:e2e`)

Tested against the compiled `dist/` bundle served over HTTP under GitHub Pages subpath (`/sksj-annual-dinner-2026/`) using Playwright Core + Chrome headless with simulated `1920 × 1440` camera stream:

| Category | Check | Result |
|---|---|---|
| **Responsive Viewports** | `360×800`, `390×844`, `430×932`, `768×1024`, `1440×900` (zero horizontal overflow + active camera) | PASS |
| **Simplified Scope** | Exactly 2 frames (`Midnight Noir`, `Timeless Ivory`) & zero filter UI | PASS |
| **Live Capture** | Live frame switching, Portrait/Group toggle, Flip Camera, 3s countdown → Preview | PASS |
| **Exports (3 Formats)** | Portrait (`1080×1350`), Group Wide (`1800×1200`), 3-Shot Photo Strip (`760×2240`) in both frames | PASS |
| **PWA & Offline** | Service Worker v2 registration under subpath + offline reload | PASS |
| **Error & Privacy** | Friendly camera permission fallback + Drive upload locked until explicit consent | PASS |
| **Runtime Hygiene** | Zero console/page errors & zero HTTP 404 requests | PASS |

---

## 2. Automated vs. Real-Device Boundary
- **Automated Verification**: Covers headless Chrome desktop/emulated mobile layouts, simulated WebRTC camera feed, Canvas exports, subpath Service Worker caching, fallback UI, and consent gating.
- **Physical Smartphone Verification Recommended**: Before 29 November 2026, open https://alifamzarsandbox.github.io/sksj-annual-dinner-2026/ on a physical iPhone (Safari) and Android phone (Chrome) to verify real front/rear lenses, WhatsApp native sharing, and scanning the printed QR stand in `promo/`.
