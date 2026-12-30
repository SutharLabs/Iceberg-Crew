# Facebook Instant Games (Meta) Publishing Details — Iceberg Crew

## Build Artifact (Ready in Repo)
- **Tracked Build ZIP:** `builds/facebook/iceberg-crew-facebook.zip`
- **Local Release Copy:** `release/iceberg-crew-facebook.zip`
- **Rebuild Command:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File facebook-instant/package-facebook.ps1
  ```

## Files Included in This Target
- `facebook-instant/fbapp-config.json` — Meta Instant Games manifest (`RICH_GAMEPLAY`, floating nav, mobile safe area)
- `facebook-instant/fb-instant-adapter.js` — Lightweight **FBInstant SDK v7.1** wrapper (`initializeAsync`, `setLoadingProgress`, `startGameAsync`, graceful local fallback)
- `facebook-instant/package-facebook.ps1` — Strips CrazyGames SDK, injects FBInstant SDK v7.1 + adapter + `fbapp-config.json`, and builds the zip with `index.html` at root.

## Meta Developer Dashboard Steps
1. Open **[developers.facebook.com](https://developers.facebook.com/)** → **My Apps** → **Create App**.
2. Choose **Games / Instant Games** and name it **`Iceberg Crew`**.
3. Under **Instant Games → Web Hosting**, upload `builds/facebook/iceberg-crew-facebook.zip` and push it to **Testing**.
4. Under **App Settings → Basic**:
   - **Display Name:** `Iceberg Crew`
   - **Category:** `Games → Puzzle`
   - **Privacy Policy URL:** `https://www.sutharlabs.com/privacy` *(required by Meta before review)*
   - **App Icon (`1024 × 1024` or `512 × 512`):** `roblox/assets/listing/roblox-icon-512x512.png`
5. Under **Instant Games → Details**, upload:
   - **Landscape Cover (`1920 × 1080`):** `roblox/assets/listing/roblox-thumbnail-1920x1080.png`
   - **Screenshots (×5):** `branding/itchio-screenshots/`
   - **Description:** Copy from [ITCHIO.md](ITCHIO.md#listing-copy)
6. Test via **Facebook Instant Games Sandbox** on both desktop & mobile Messenger/Facebook app.
7. Submit for **Meta App Review** (optional later: add `FBInstant.getInterstitialAdAsync` / `getRewardedVideoAsync` for Meta Audience Network monetization).
