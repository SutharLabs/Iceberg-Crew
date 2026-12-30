# Iceberg Crew — Publishing Hub (`SutharLabs`)

One-stop index for **every store, portal, build artifact, listing copy, and visual asset** in this repository.

> **Developer / Publisher:** `SutharLabs` · **Website:** `https://www.sutharlabs.com` · **Contact:** `developer@sutharlabs.com`

---

## Platform Matrix

| Platform | Status | Build / Artifact | Publishing Guide | Store / Live URL |
| --- | --- | --- | --- | --- |
| **itch.io** (HTML5) | **Live (Public)** | `release/iceberg-crew-itchio.zip` (`1.03 MB`) | [docs/publishing/ITCHIO.md](docs/publishing/ITCHIO.md) | https://sutharlabs.itch.io/iceberg-crew |
| **Roblox** (Luau / Studio) | **Place saved, ready to publish** | `builds/roblox/iceberg-crew-roblox.rbxl` | [docs/publishing/ROBLOX.md](docs/publishing/ROBLOX.md) · [roblox/ROBLOX_LISTING_MATERIALS.md](roblox/ROBLOX_LISTING_MATERIALS.md) | Create on https://create.roblox.com/dashboard/creations |
| **CrazyGames** (HTML5 / SDK v3) | **Ready (submissions paused until Jan 10)** | `games/floe-keeper/package-crazygames.ps1` → `release/iceberg-crew-crazygames.zip` | [docs/publishing/CRAZYGAMES.md](docs/publishing/CRAZYGAMES.md) | https://developer.crazygames.com/ |
| **Facebook Instant Games** (Meta) | **Build ready for Meta upload** | `builds/facebook/iceberg-crew-facebook.zip` (also `release/`) | [docs/publishing/FACEBOOK_INSTANT_GAMES.md](docs/publishing/FACEBOOK_INSTANT_GAMES.md) | https://developers.facebook.com/ |
| **YouTube Playables** (Google) | **Build ready for portal upload** | `builds/youtube/iceberg-crew-youtube.zip` (also `release/`) | [docs/publishing/YOUTUBE_PLAYABLES.md](docs/publishing/YOUTUBE_PLAYABLES.md) | https://developers.google.com/youtube/gaming/playables |
| **Android** (Offline WebView APK) | **CI automated via GitHub Actions** | `.github/workflows/build-apk.yml` (`com.sutharlabs.icebergcrew.debug`) | `android/` (`sync-offline-assets.ps1`) | GitHub Actions Artifacts |

---

## Shared Branding & Store Assets

| Asset | Path | Specs |
| --- | --- | --- |
| **Key-Art Thumbnail (1080p upload)** | `roblox/assets/listing/roblox-thumbnail-1920x1080.png` | `1920 × 1080` PNG |
| **Key-Art Thumbnail (8K master)** | `roblox/assets/listing/roblox-thumbnail-8k-7680x4320.png` | `7680 × 4320` PNG |
| **Square Experience / App Icon** | `roblox/assets/listing/roblox-icon-512x512.png` | `512 × 512` PNG |
| **Official Brand Logo** | `roblox/assets/icons/iceberg_crew_logo.png` | `1200 × 400` PNG |
| **SutharLabs Profile Avatar** | `branding/sutharlabs/sutharlabs-avatar-512.png` | `512 × 512` PNG |
| **SutharLabs Profile Banner** | `branding/sutharlabs/sutharlabs-banner.png` | `1920 × 480` PNG |
| **SutharLabs Profile Background** | `branding/sutharlabs/sutharlabs-background.png` | `1920 × 1080` PNG |
| **Curated Gameplay Screenshots (×5)** | `branding/itchio-screenshots/` | Top View, Side View, Mobile, 3D, Win Popup |

---

## Game Configuration & Cross-Platform Parity

- Single source of truth for species mass/clearance, physics stiffness/tilt, and scoring: **`shared/game-config.json`**
- Parity check script:
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/check-parity.ps1
  ```
- **Web / Android / itch.io / Facebook Instant Games:** **100 levels** (**50 Top View** + **50 Side View**, numbered `1–50` per mode, top-bar toggle)
- **Roblox:** **50 Top View levels** (synced with Web/Android: shrinking ice area, rising tide, species mass, and scoring)
