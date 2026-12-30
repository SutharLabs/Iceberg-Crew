# Roblox Publishing Details — Iceberg Crew (`SutharLabs`)

Full copy-paste listing copy, Content Maturity answers, and asset upload list live in **[roblox/ROBLOX_LISTING_MATERIALS.md](../../roblox/ROBLOX_LISTING_MATERIALS.md)**.

## Quick Reference
- **Account / Creator:** `SutharLabs`
- **Place File:** `builds/roblox/iceberg-crew-roblox.rbxl` (50 synced Top View levels, custom icons, single-swoosh knife audio, Android-matched UI)
- **Source Code (Rojo):** `roblox/src/` (`Levels.luau`, `CutGeometry.luau`, `GameService.server.luau`, `GameClient.client.luau`)
- **Experience Icon (`512 × 512`):** `roblox/assets/listing/roblox-icon-512x512.png`
- **Main Thumbnail (`1920 × 1080`):** `roblox/assets/listing/roblox-thumbnail-1920x1080.png`
- **8K Master Thumbnail (`7680 × 4320`):** `roblox/assets/listing/roblox-thumbnail-8k-7680x4320.png`
- **Custom Icons to Upload (`rbxassetid://`):** `roblox/assets/icons/`
- **Custom Audio to Upload (`rbxassetid://`):** `roblox/assets/sounds/`

## One-Time Studio Publish Steps
1. Open `builds/roblox/iceberg-crew-roblox.rbxl` in **Roblox Studio** (signed in as **`SutharLabs`**).
2. Click **File → Publish to Roblox** → **Create new game...** (`Iceberg Crew`, Genre: `Puzzle`, Devices: `Desktop`, `Mobile`, `Tablet`).
3. Upload icon, thumbnail, and copy description/maturity answers from [roblox/ROBLOX_LISTING_MATERIALS.md](../../roblox/ROBLOX_LISTING_MATERIALS.md) inside [Creator Dashboard](https://create.roblox.com/dashboard/creations).
4. Upload local WAV/PNG assets via **Creator Dashboard → Development Items**, swap their `rbxassetid://` IDs into `SoundService.IcebergAudio` and `GameClient`, re-publish, and switch visibility to **Public**.
