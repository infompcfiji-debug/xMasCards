# Deploying the Ministry 3D Greeting Card Web App (Google Apps Script)

This folder (`gas-app/`) is a complete, standalone **Google Apps Script (GAS)** Web App that hosts your interactive **3D Folding Season's Greeting Cards** and includes a **Partner Dispatch Console** to generate shareable links and send personalized 3D card emails to partners.

## Files Included
- `Code.gs` — Web App router (`doGet`), link builder, single/batch email sender (`MailApp`), and optional Google Sheet dispatch logger.
- `Card3D.html` — Partner-facing 3D folding greeting card (all 4 themes, Vodafone font stack, zero-bleed 3D fold, Print/PDF support).
- `Admin.html` — Staff console (`?page=admin`) to generate personalized partner links, preview cards, and email single or multiple partners.
- `CoatOfArms.html` — Embedded base64 data URI of `Coat_of_arms_of_Fiji.svg` (no external image hosting needed).
- `appsscript.json` — GAS manifest (`Pacific/Fiji` timezone, anonymous public Web App access).

---

## Option A: Quick Deploy in Browser (2 Minutes)
1. Go to **[script.google.com](https://script.google.com)** and click **New project**.
2. Rename the project to **MPC 3D Season's Greeting Cards 2026–2027**.
3. Replace the default `Code.gs` contents with `gas-app/Code.gs`.
4. Click **+** next to **Files** → **HTML** and create four HTML files with these exact names (without `.html` extension in the prompt):
   - `Card3D` → paste `gas-app/Card3D.html`
   - `StaticCards` → paste `gas-app/StaticCards.html`
   - `Admin` → paste `gas-app/Admin.html`
   - `CoatOfArms` → paste `gas-app/CoatOfArms.html`
5. Click **Deploy** → **New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Click **Deploy** and authorize Gmail/MailApp permissions when prompted.
7. Copy your live **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## Option B: Deploy via `clasp` CLI
```powershell
cd c:\Users\sameer\Downloads\xMasCards\gas-app
clasp create --type webapp --title "MPC 3D Greeting Cards 2026-2027"
clasp push
clasp deploy --description "Initial production release"
```

---

## How to Send 3D Cards to Partners
- **Open the Partner Dispatch Console**:
  Append `?page=admin` to your deployed Web App URL:
  `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?page=admin`
- **Open the Static Cards Studio (Print & 300 DPI PNG Export)**:
  Append `?page=static` to your deployed Web App URL:
  `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?page=static`
- **Direct Shareable Partner Link Format** (for WhatsApp, Teams, Outlook, or LinkedIn):
  `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?to=Partner+Name&theme=crimson-tower&lock=1`
  - `to=` — Partner name or organization displayed inside the 3D card
  - `theme=` — `crimson-tower` | `alabaster-botanical` | `midnight-pine` | `royal-crimson`
  - `note=` — Optional custom holiday message
  - `lock=1` — Locks the chosen 3D theme so partners see only the theme you selected
- **Optional Logging**: Paste a Google Sheet ID into `CONFIG.LOG_SHEET_ID` in `Code.gs` to automatically log every dispatched card (Timestamp, Partner Name, Email, Theme, Card Link, Status).
