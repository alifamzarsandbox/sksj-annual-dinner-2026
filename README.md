# SKSJ Annual Dinner 2026 — Digital Photobooth

**A Night to Remember** · *Good company. Beautiful memories.* · *Tonight, we celebrate us.*

A warm, effortless, luxury editorial Progressive Web App (PWA) Digital Photobooth created for **Annual Dinner SKSJ 2026** (**Sekolah Kebangsaan Subang Jaya**), hosted on **Sunday, 29 November 2026 (6:30 PM – 10:00 PM)** at **Nipah @ EQ Plaza**.

Thoughtfully streamlined for guests and teachers of all ages — large readable controls, zero filters or technical clutter, genuine natural smiles, and instant keepsakes.

---

## Live Application
- **Live Photobooth (HTTPS)**: https://alifamzarsandbox.github.io/sksj-annual-dinner-2026/
- **QR & Printable Promotional Kit**: Ready in [`promo/`](promo/)

---

## Curated Experience

### Two Signature Classy Frame Designs
Switch effortlessly in a single tap on both the live camera and preview screens:
1. **Midnight Noir** — Deep obsidian black with champagne-gold hairline borders and editorial serif typography.
2. **Timeless Ivory** — Warm French archival cotton paper texture with fine letterpress bevels and classic nostalgia.

### Three Essential Formats
- **Portrait** (`1080 × 1350`) — Ideal for phone keepsakes, WhatsApp, and Instagram.
- **Group Photo** (`1800 × 1200`) — Wide landscape frame for table & colleague group portraits.
- **3-Shot Photo Strip** (`760 × 2240`) — Classic vertical photo strip with automatic 3-second countdown between poses and individual 1-tap frame retakes (`Retake 1 / 2 / 3`).

### Built for Effortless Warmth
- **Zero Filters & Zero Technical Settings**: Preserves authentic faces, natural skin tones, and real smiles without confusing sliders or format menus.
- **Large Labeled Buttons**: Clear text labels (`Take a Photo`, `3-Shot Photo Strip`, `Gallery`, `Take Photo`, `Flip Camera`, `Save Photo`, `Share Moment`) comfortable for guests of all ages.
- **Privacy-First**: All processing runs locally on each guest's phone. Optional Google Drive event archiving ([`google-apps-script/Code.gs`](google-apps-script/Code.gs)) is off by default and requires explicit guest consent when enabled.
- **Fast & Offline-Ready**: Self-hosted Latin fonts (`Cormorant Garamond` & `Inter`), lightweight bundle, and versioned PWA Service Worker (`public/sw.js`).

---

## Local Commands

```powershell
npm run dev        # Start local development server
npm run build      # Build optimised production bundle into dist/
npm run test:e2e   # Run Playwright E2E & responsive visual QA against dist/
npm run push       # Stage, commit, and auto-push to GitHub (triggers live Pages deploy)
```

---

## Documentation
- [Administrator Configuration Guide](docs/ADMIN_GUIDE.md)
- [GitHub Pages Deployment & QR Promotional Kit Guide](docs/DEPLOYMENT.md)
- [Automated & Visual Quality Assurance Report](docs/TESTING_REPORT.md)
