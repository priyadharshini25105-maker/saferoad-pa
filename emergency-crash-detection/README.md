# Emergency Crash Detection (frontend-only)

Static web app (HTML/CSS/JS) — no backend. Deploy on Netlify by drag & drop of this folder.

## Features
- First launch: asks trusted person name + phone (stored in browser)
- Rider name & vehicle number preset in `config.js`
- Start Ride / End Ride / Simulate Crash
- 10-second countdown, **I AM SAFE** cancels
- Auto-fetches live GPS location and nearest hospital (OpenStreetMap Overpass API)
- WhatsApp alert with Maps link + hospital details
- Emergency receiver preview with map

## Run
Open `index.html`, or `npx serve .` (GPS needs HTTPS/localhost).

## Notes
- Browser cannot send WhatsApp silently. Default opens a pre-filled WhatsApp chat; for fully automatic sending set `callMeBotApiKey` in `config.js` (trusted person must activate CallMeBot once), or add a small backend (Twilio) later.
- In in-app previews GPS may be blocked ("Geolocation disabled by permissions policy"); fallback location is used.
