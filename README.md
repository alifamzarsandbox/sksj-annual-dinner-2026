# SKSJ Annual Dinner 2026 — Digital Photobooth

**A Night to Remember** · *Good company. Beautiful memories.* · *Tonight, we celebrate us.*  
*Team BKGK SK Subang Jaya 2026*

A warm, effortless, luxury editorial Progressive Web App (PWA) Digital Photobooth created for **Annual Dinner SKSJ 2026** (**Sekolah Kebangsaan Subang Jaya**), hosted on **Sunday, 29 November 2026 (6:30 PM – 10:00 PM)** at **Nipah @ EQ Plaza**.

Thoughtfully designed for guests and teachers of all ages — authentic **SKSJ school crest**, two bespoke **ArtCraft VectorCraft** luxury frame themes, large clear controls, zero filters or technical clutter, and instant high-resolution keepsakes.

---

## Live Application & Promotional Kit
- **Live Photobooth (HTTPS)**: https://alifamzarsandbox.github.io/sksj-annual-dinner-2026/
- **QR Codes, WhatsApp Card & A4 Printable Stand**: Ready in [`promo/`](promo/)
- **Editable ArtCraft VectorCraft Master Files**: Stored in [`artcraft/`](artcraft/) (`*.vectorcraft` & `*.svg`)

---

## Curated Experience

### Three Signature ArtCraft Frame Themes (With Official SKSJ Crest)
Switch effortlessly in a single tap on both the live camera and preview screens:
1. **Midnight Noir** — Satin obsidian black with Malay geometric gold lattice filigree, official SKSJ school crest header, brushed champagne-gold rounded bezels, laurel-flanked *Annual Dinner SKSJ 2026* typography, and sweeping satin gold silk ribbons.
2. **Timeless Ivory** — Warm archival ivory cotton satin with hand-drawn golden *Bunga Raya* (Hibiscus) botanical artwork, official SKSJ school crest header, brushed champagne-gold rounded bezels, warm dark espresso serif typography, and sweeping champagne silk ribbons.
3. **Midnight Navy** — Deep royal midnight navy satin with delicate golden *Bunga Raya* line-art, official SKSJ school crest header, brushed champagne-gold rounded bezels, laurel-flanked *Annual Dinner SKSJ 2026* typography, and sweeping satin gold silk ribbons.

### Three Essential Formats
- **Portrait** (`1080 × 1350`) — Ideal for phone keepsakes, WhatsApp, and Instagram.
- **Group Photo** (`1800 × 1200`) — Wide landscape frame for table & colleague group portraits.
- **3-Shot Photo Strip** (`760 × 2240`) — Classic vertical 3-pose photo strip with automatic 3-second countdown and individual 1-tap frame retakes (`Retake 1 / 2 / 3`).

---

## Local Commands

```powershell
python tools/build_artcraft_frames.py  # Rebuild all 6 ArtCraft .vectorcraft masters & RGBA WebP frames
npm run dev                            # Start local development server
npm run build                          # Build optimised production bundle into dist/
npm run test:e2e                       # Run Playwright E2E & responsive visual QA against dist/
npm run push                           # Stage, commit, and auto-push to GitHub (auto-deploys Pages)
```

---

## Documentation
- [Administrator Configuration Guide](docs/ADMIN_GUIDE.md)
- [GitHub Pages Deployment & QR Promotional Kit Guide](docs/DEPLOYMENT.md)
- [Automated & Visual Quality Assurance Report](docs/TESTING_REPORT.md)
