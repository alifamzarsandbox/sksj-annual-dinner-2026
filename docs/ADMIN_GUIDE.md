# Administrator Configuration Guide — SKSJ Annual Dinner 2026 Digital Photobooth

This photobooth is architected so event coordinators can customise event text, available frames, photo quality, and optional Google Drive archiving from a single file — **without editing application source code or rebuilding** (for static deployments).

---

## 1. Quick Configuration (`public/config.js`)

After deployment (or before building), edit [`public/config.js`](../public/config.js) (copied directly to `dist/config.js` on build):

| Section | Key | Purpose | Default |
|---|---|---|---|
| `event` | `name` | Full event name used in share metadata | `'Annual Dinner SKSJ 2026'` |
| `event` | `shortName` | Compact label rendered on frames & titles | `'SKSJ 2026'` |
| `event` | `monogram` | Landing masthead monogram | `'SKSJ / 2026'` |
| `event` | `organisation` | School / host organisation name | `'Sekolah Kebangsaan Subang Jaya'` |
| `event` | `headline` | Main creative headline | `'A Night to Remember'` |
| `event` | `tagline` | Primary editorial tagline | `'Good company. Beautiful memories.'` |
| `event` | `date` / `fullDate` | Displayed on landing & all 6 frame collections | `'29 November 2026'` |
| `event` | `time` | Event evening schedule | `'6:30 PM – 10:00 PM'` |
| `event` | `venue` | Hotel / ballroom venue | `'Nipah @ EQ Plaza'` |
| `event` | `dressCode` | Dress code line on landing | `'Classy Elegant'` |
| `event` | `filePrefix` | Prefix for exported photo filenames | `'SKSJ-Annual-Dinner-2026'` |
| `photobooth` | `availableFrames` | Array of active frame collection IDs | All 6 collections |
| `photobooth` | `availableLayouts` | Array of active aspect ratios & strips | All 7 formats |
| `photobooth` | `defaultFrame` | Initial selected collection | `'midnight-noir'` |
| `photobooth` | `defaultLayout` | Initial selected format | `'portrait-4-5'` |
| `photobooth` | `defaultCountdown` | Initial countdown timer (`0`, `3`, `5`, `10`) | `3` |
| `photobooth` | `photostripGapSeconds` | Automatic delay between sequential strip shots | `3` |
| `photobooth` | `photoQuality` | JPEG export quality (`0.70` – `0.98`) | `0.93` |
| `photobooth` | `allowHighResMode` | Show the optional `Hi-Res` export toggle | `true` |

### Valid Frame Collection IDs
- `'midnight-noir'` — Collection 01: Midnight Noir
- `'timeless-ivory'` — Collection 02: Timeless Ivory
- `'emerald-society'` — Collection 03: Emerald Society
- `'royal-bordeaux'` — Collection 04: Royal Bordeaux
- `'the-editorial'` — Collection 05: The Editorial
- `'golden-hour'` — Collection 06: Golden Hour

### Valid Layout Format IDs
- `'portrait-4-5'` — Instagram Portrait (1080 × 1350 / Hi-Res 2160 × 2700)
- `'story-9-16'` — Instagram & WhatsApp Story (1080 × 1920 / Hi-Res 1620 × 2880)
- `'square-1-1'` — Square (1080 × 1080 / Hi-Res 2160 × 2160)
- `'landscape-3-2'` — Landscape Group Portrait (1800 × 1200 / Hi-Res 2700 × 1800)
- `'polaroid'` — Premium Polaroid Format (1080 × 1320 / Hi-Res 2160 × 2640)
- `'photostrip-3'` — Classic 3-Shot Vertical Strip (720 × 2160 / Hi-Res 1080 × 3240)
- `'photostrip-4'` — Classic 4-Shot Vertical Strip (720 × 2400 / Hi-Res 1080 × 3600)

---

## 2. Optional Google Drive Event Collection Setup

By default, **all photography stays 100% private on each guest's device** (`googleDrive.enabled: false`). No photographs are ever uploaded silently.

To enable the optional **"Add to Our Memories"** consent workflow:

1. **Create a Private Folder in Google Drive** (e.g. *SKSJ Annual Dinner 2026 — Memories*).
   - Keep sharing **Restricted / Private** — never set the folder to "Anyone with the link can edit".
   - Copy the Folder ID from its URL: `https://drive.google.com/drive/folders/<FOLDER_ID>`.
2. **Deploy the Apps Script Receiver**:
   - Visit [script.google.com](https://script.google.com) using the Google account that owns the folder.
   - Click **New project** and paste the complete contents of [`google-apps-script/Code.gs`](../google-apps-script/Code.gs).
   - Replace `PASTE_YOUR_PRIVATE_DRIVE_FOLDER_ID_HERE` with your `<FOLDER_ID>`.
   - *(Optional)* Set a short `EVENT_PASSCODE` string (e.g. `'SKSJ2026'`) for extra anti-abuse protection.
   - Click **Deploy → New deployment → Select type: Web app**:
     - **Execute as:** `Me`
     - **Who has access:** `Anyone`
   - Authorize Drive permission when prompted and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
3. **Enable in `public/config.js`**:
   ```js
   googleDrive: {
     enabled: true,
     uploadEndpoint: 'https://script.google.com/macros/s/YOUR_DEPLOYED_ID/exec',
     eventPasscode: '', // Must match Code.gs if used
     maxUploadMB: 12,
     galleryVisible: false, // Keep private by default; set true + galleryUrl only if sharing a view-only album
     galleryUrl: '',
   }
   ```
4. Commit & push your change (GitHub Actions automatically redeploys within ~1 minute).

---

## 3. Reusing for Future School Programmes

To reuse this photobooth for future annual dinners, graduations, or appreciation nights:
1. Update the text fields under `event` in `public/config.js`.
2. Optionally swap the texture files in `public/assets/textures/` or icons in `public/assets/icons/`.
3. Update `public/manifest.webmanifest` (`name`, `short_name`) and bump `CACHE_VERSION` inside `public/sw.js` so returning devices refresh cached assets cleanly.
