# Administrator Configuration Guide — SKSJ Annual Dinner 2026 Digital Photobooth

Edit [`public/config.js`](../public/config.js) to customise event details, frame defaults, or optional Google Drive archiving without touching application code.

---

## 1. Event & Photobooth Settings (`public/config.js`)

| Section | Key | Purpose | Default |
|---|---|---|---|
| `event` | `name` / `shortName` | Event title on frames & share sheet | `'Annual Dinner SKSJ 2026'` / `'SKSJ 2026'` |
| `event` | `organisation` | School name | `'Sekolah Kebangsaan Subang Jaya'` |
| `event` | `headline` | Main display title | `'A Night to Remember'` |
| `event` | `tagline` | Primary heartfelt line | `'Good company. Beautiful memories.'` |
| `event` | `warmSubline` | Supporting welcome line | `'Tonight, we celebrate us.'` |
| `event` | `keepsakeNote` | Warm line shown beneath preview photo | `'A keepsake from our evening together.'` |
| `event` | `date` / `time` / `venue` | Gala schedule & hotel venue | `'29 November 2026'`, `'6:30 PM – 10:00 PM'`, `'Nipah @ EQ Plaza'` |
| `photobooth` | `defaultFrame` | Initial frame (`'midnight-noir'` or `'timeless-ivory'`) | `'midnight-noir'` |
| `photobooth` | `defaultLayout` | Initial format (`'portrait-4-5'`, `'landscape-3-2'`, `'photostrip-3'`) | `'portrait-4-5'` |
| `photobooth` | `defaultCountdown` | Countdown timer in seconds | `3` |
| `photobooth` | `photoQuality` | JPEG export quality (`0.80` – `0.98`) | `0.94` |

---

## 2. Optional Google Drive Event Collection Setup

By default, photos stay **100% on each guest's phone** (`googleDrive.enabled: false`).

To enable the optional **"Add to Our Memories"** button so consenting guests can contribute to a private event Google Drive folder:
1. Create a **Private** folder in Google Drive and copy its Folder ID from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
2. Open [script.google.com](https://script.google.com) → **New project** → paste [`google-apps-script/Code.gs`](../google-apps-script/Code.gs).
3. Replace `PASTE_YOUR_PRIVATE_DRIVE_FOLDER_ID_HERE` with your Folder ID.
4. Click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*) and copy the `.../exec` URL.
5. In `public/config.js`, set `enabled: true` and paste `uploadEndpoint: 'https://script.google.com/macros/s/.../exec'`.
6. Run `.\tools\autopush.cmd "Enable Google Drive memories"` — GitHub Actions automatically updates the live site within ~30 seconds.
