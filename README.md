# Iceberg Crew source

Iceberg Crew is a browser puzzle by SutharWorks. The complete game is in `games/floe-keeper`.

## Import

For the existing Playable repo, copy `games/floe-keeper` into the matching location. For a dedicated repository, retain this archive's directory layout.

## Run locally

From the repo root on Windows, serve the game directory and open the loopback URL in a browser.

```powershell
py -m http.server 8765 --bind 127.0.0.1 --directory games/floe-keeper
```

Open http://127.0.0.1:8765/ and follow the training guide.

## Build for CrazyGames

```powershell
powershell -NoProfile -File games/floe-keeper/package-crazygames.ps1
```

Upload the generated `release/iceberg-crew-crazygames.zip` in the CrazyGames game-file field. This build defaults to Basic Launch. The separate submission handoff includes store media and the listing guide.

The optional `-FullLaunch` switch builds a separate ZIP for later monetization review.
