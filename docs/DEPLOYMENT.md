# GitHub Pages Deployment & QR Promotional Kit Guide

## 1. Prerequisites
- A GitHub account and repository (e.g. `sksj-annual-dinner-2026-photobooth`).
- Camera access requires **HTTPS** — GitHub Pages automatically provides free HTTPS (`https://<username>.github.io/<repo>/`).

---

## 2. Publish to GitHub Pages (Recommended: Automatic Workflow)

This project already includes a tested GitHub Actions workflow at [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) and uses relative paths (`base: './'`) so it runs seamlessly on any repository subpath.

### Step-by-Step Commands
1. **Authenticate GitHub CLI** (or add your remote manually):
   ```powershell
   gh auth login
   ```
2. **Initialise Git, commit, and create the repository** (from the project root):
   ```powershell
   git init -b main
   git add .
   git commit -m "Release SKSJ Annual Dinner 2026 Digital Photobooth"
   gh repo create sksj-annual-dinner-2026 --public --source=. --remote=origin --push
   ```
   *(If you already created an empty GitHub repository in your browser, run instead:)*
   ```powershell
   git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
   git push -u origin main
   ```
3. **Enable GitHub Pages via GitHub Actions**:
   - Open your repository on GitHub → **Settings** → **Pages**.
   - Under **Build and deployment → Source**, select **GitHub Actions**.
   - Open the **Actions** tab to confirm the **Deploy SKSJ 2026 Photobooth to GitHub Pages** workflow succeeds.
   - Note your confirmed live URL, e.g.:
     `https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/`

---

## 3. Generate Official QR Codes & Gala Promotional Kit

Once your live GitHub Pages URL is confirmed and verified in a browser, run the bundled generator to produce scan-verified promotional materials with high contrast and generous quiet-zone spacing:

```powershell
node tools/generate-promo-kit.mjs --url "https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/"
```

This creates four production-ready files inside `promo/`:
1. `promo/sksj-2026-qr.svg` — Vector SVG QR code (Error Correction Level `H`).
2. `promo/sksj-2026-qr-hires.png` — 2048 × 2048 high-resolution PNG QR code.
3. `promo/sksj-2026-whatsapp-card.jpg` — 1080 × 1350 luxury WhatsApp & digital invitation card.
4. `promo/sksj-2026-a4-printable-display.png` — 2480 × 3508 (300 DPI) A4 table stand / ballroom easel print display.

---

## 4. Real-Device Pre-Event Verification Checklist

Before the gala evening on **29 November 2026**, open the live HTTPS URL on at least one **iPhone (Safari)** and one **Android phone (Chrome / Samsung Internet)** to verify:
- Front and rear camera live feed and mirror toggle.
- Smooth 3-second countdown and capture in hotel ambient lighting.
- Saving a photograph to Photos / Gallery and sharing directly via WhatsApp & Instagram.
- Scanning the printed A4 QR stand from 0.5m – 1.5m under dim dinner lighting.
- *(If Google Drive integration is enabled)* Confirming one consented test photograph arrives inside your private Google Drive folder.
