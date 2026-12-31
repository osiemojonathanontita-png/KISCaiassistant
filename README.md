# KISC Home Assistant on Render

## 1. GitHub
Create a PRIVATE repository and upload everything in this folder, keeping the `public` folder.
Do not upload the Arduino sketch: it contains your Wi-Fi password.

## 2. Render
New > Web Service > choose the repository. Name it `kisc-home-assistant`.

Requirements
- Runtime: Node 18 or newer (no external packages)
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/healthz`

Environment variables (values for the first two are in KEYS_PRIVATE.txt)
- `DASH_PASSWORD`: dashboard password, username `admin`
- `DEVICE_KEY`: must match the ESP32 sketch
- `YOUTUBE_API_KEY`: optional, see below

The weather forecast needs no key.

Optional, for YouTube results inside the page: in Google Cloud Console enable
"YouTube Data API v3", create an API key, and add it on Render as `YOUTUBE_API_KEY`.
Without it, searches open on YouTube in a new tab, and pasted video links still play inside the page.

## 3. ESP32
See REQUIREMENTS.txt in the ESP32 zip. Set `CLOUD_URL` to the address Render shows.
"Cloud check-in failed: 401" means the two keys differ.

## 4. Use
Open the address in Chrome, allow the microphone, and say "Ann, turn on the library".
The page must stay open with the screen on. While hands-free is on, the browser sends
what the microphone hears to its speech service, so tell people in the room.

For the most natural female voice, use Microsoft Edge, or pick another under Assistant > Voice.
