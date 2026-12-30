# CrazyGames Publishing Details — Iceberg Crew

## Portal & Status
- **Developer Portal:** `https://developer.crazygames.com/`
- **Account Owner:** `SutharLabs`
- **Status:** Build ready (portal submissions paused until **Jan 10**)
- **SDK:** CrazyGames SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`, included in `games/floe-keeper/index.html`)

## How to Build the Submission ZIP
```powershell
powershell -ExecutionPolicy Bypass -File games/floe-keeper/package-crazygames.ps1
```
Output: `release/iceberg-crew-crazygames.zip` (`index.html` at root).

## Listing Metadata
- **Title:** `Iceberg Crew`
- **Category / Genre:** `Puzzle` / `Physics`
- **Short description:** `Carve the ice. Keep the crew afloat! 100 physics slicing levels across Top View & Side View.`
- **Controls:** Mouse drag / Touch swipe (start in open water, slice across ice, release in water)
- **Devices:** Desktop & Mobile (responsive viewport, touch-friendly)
- **Visual Assets:**
  - Landscape Cover (`1920 × 1080`): `roblox/assets/listing/roblox-thumbnail-1920x1080.png`
  - Square Icon (`512 × 512`): `roblox/assets/listing/roblox-icon-512x512.png`
  - Screenshots (×5): `branding/itchio-screenshots/`
- **Full Description:** Same as [ITCHIO.md](ITCHIO.md#listing-copy) — zero external links or off-platform CTAs.

## Pre-Submission Checklist
- Verify `release/iceberg-crew-crazygames.zip` loads cleanly inside CrazyGames QA Tool.
- Confirm `gameplayStart()`, `gameplayStop()`, `happytime()` debounce cleanly without console errors.
- Confirm no audio plays before first user gesture.
- Confirm responsive fit at both Desktop `16:9` and Mobile Portrait viewports.
