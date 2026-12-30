# YouTube Playables Publishing Details — Iceberg Crew

## Build Artifact (Ready in Repo)
- **Tracked Build ZIP:** `builds/youtube/iceberg-crew-youtube.zip` (`~1.03 MB`, well under YouTube's `30 MB` initial bundle limit)
- **Local Release Copy:** `release/iceberg-crew-youtube.zip`
- **Rebuild Command:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File youtube-playables/package-youtube.ps1
  ```

## Files Included in This Target
- `youtube-playables/yt-playables-adapter.js` — Lightweight **YouTube Playables SDK (`ytgame` v1)** wrapper:
  - Signals `ytgame.game.firstFrameReady()` & `ytgame.game.gameReady()`
  - Hooks `onAudioEnabledChange`, `onPause`, `onResume`
  - Exposes `sendScore`, `saveData`, and `loadData` helpers (gracefully no-ops outside YouTube)
- `youtube-playables/package-youtube.ps1` — Strips CrazyGames SDK, injects `https://www.youtube.com/game_api/v1` + adapter first inside `<head>`, and builds the zip with `index.html` at root.

## Listing Metadata
- **Title:** `Iceberg Crew`
- **Developer / Publisher:** `SutharLabs`
- **Category:** `Puzzle`
- **Description:** Copy from [ITCHIO.md](ITCHIO.md#listing-copy) (zero external URLs or off-platform CTAs).
- **Orientation:** Responsive (supports both Portrait & Landscape)
- **Visual Assets:**
  - Landscape Thumbnail (`1920 × 1080`): `roblox/assets/listing/roblox-thumbnail-1920x1080.png`
  - Square Icon (`512 × 512`): `roblox/assets/listing/roblox-icon-512x512.png`
  - Screenshots (×5): `branding/itchio-screenshots/`

## Submission Steps (YouTube Playables Portal)
1. Access the **YouTube Playables Developer Portal** (via invite/partner access at [developers.google.com/youtube/gaming/playables](https://developers.google.com/youtube/gaming/playables)).
2. Create a new Playable titled **`Iceberg Crew`** under **`SutharLabs`**.
3. Upload `builds/youtube/iceberg-crew-youtube.zip`.
4. Verify in the **Playables Test Suite**:
   - `firstFrameReady()` and `gameReady()` fire cleanly
   - No external network calls outside `youtube.com/game_api/v1`
   - Audio respects YouTube's mute toggle
   - Responsive layout works on both mobile portrait and desktop landscape
5. Upload thumbnail, icon, screenshots, and description, then submit for Google/YouTube QA review.
