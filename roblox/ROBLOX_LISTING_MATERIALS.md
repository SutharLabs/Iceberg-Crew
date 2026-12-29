# Iceberg Crew — Roblox Listing Materials (`SutharLabs`)

> Ready to copy-paste into the **Roblox Creator Dashboard** (`https://create.roblox.com/dashboard/creations`) under the **`SutharLabs`** account.
> **Policy note:** Contains **zero** off-platform links, external brand mentions, or download CTAs (compliant with Roblox Community Standards).

---

## 1. Basic Metadata

- **Experience Title:** `Iceberg Crew`
- **Short Tagline / Subtitle:** `Carve the ice. Keep the crew afloat!`
- **Developer / Creator:** `SutharLabs`
- **Primary Genre:** `Puzzle`
- **Subgenre:** `Physics / Strategy`
- **Max Players per Server:** `1` (solo puzzle experience; scales cleanly per player board)
- **Devices:** `Desktop`, `Mobile`, `Tablet`
- **Voice Chat / Camera:** Disabled (not needed)
- **Private Servers:** Optional (free)

---

## 2. Full Description (Copy-Paste Ready)

```text
Carve the ice. Keep the crew afloat! 🐧❄️

Iceberg Crew is a cozy yet clever physics slicing puzzle set across sunlit arctic waters. Drag straight across the floating iceberg from water to water to trim away excess ice — without tipping or splitting your adorable polar crew!

🧊 FEATURES
• 50 handcrafted & escalating Top View levels — from calm drift floes to shrinking storm icebergs under rising tide swell.
• Real Center-of-Mass & Buoyancy Physics — every slice shifts the balance! Polar bears weigh more than penguins, seals, and foxes, so plan each cut carefully.
• 4 Cute 3D Polar Crew Members — Penguin, Seal, Arctic Fox, and Polar Bear with lively reactions, happy victory hops, and splash physics when an iceberg capsizes.
• Crisp Frost Audio — tactile knife-swoosh slicing, ice creaks, splashes, cute animal calls, and celebratory fanfare.
• 3-Star Mastery & Persistent Best Scores — earn stars by finishing in fewer cuts while keeping the iceberg STEADY.

🎯 HOW TO PLAY
1. Start your drag in the open water.
2. Slice across an edge of the iceberg and release back in the water.
3. Hit the Trim Goal before running out of cuts — keep every animal afloat and balanced!

Can you earn 3 stars on all 50 icebergs? Play Iceberg Crew by SutharLabs!
```

---

## 3. Search Keywords / Tags

`iceberg`, `puzzle`, `slice`, `physics`, `cute`, `animals`, `penguin`, `polar bear`, `seal`, `arctic fox`, `balance`, `winter`, `snow`, `relaxing`, `casual`, `singleplayer`, `logic`, `brain`

---

## 4. Visual Store Assets (Included in Repo)

| Asset Type | Required Size | File Path |
| --- | --- | --- |
| **Experience Icon** | `512 × 512` PNG | `roblox/assets/listing/roblox-icon-512x512.png` |
| **Main Thumbnail (Roblox Upload, 16:9)** | `1920 × 1080` PNG | `roblox/assets/listing/roblox-thumbnail-1920x1080.png` |
| **8K Master Thumbnail (16:9)** | `7680 × 4320` PNG | `roblox/assets/listing/roblox-thumbnail-8k-7680x4320.png` |
| **Official Brand Logo** | `1200 × 400` PNG | `roblox/assets/icons/iceberg_crew_logo.png` |

*(Tip: Add 1–2 extra in-game screenshots captured from Roblox Studio Play mode — e.g. a glowing slice preview across the iceberg and the "Everyone afloat!" 3-star win screen — for higher click-through rate.)*

---

## 5. Content Maturity & Questionnaire Answers

- **Violence:** None (slapstick cartoon splashes into water only; zero blood/gore/combat)
- **Fear / Horror:** None
- **Crude Humor / Profanity:** None
- **Gambling / Paid Random Items:** None
- **Age Recommendation:** **All Ages / Minimal**

---

## 6. One-Time Asset Upload Checklist (For Public Players)

Local `rbxasset://` files play/display in Studio only. Before switching visibility from **Private** → **Public**, upload these via **Creator Dashboard → Creations → Development Items**:

### Audio (`roblox/assets/sounds/`)
- `iceberg_cut.wav` (knife swoosh slice)
- `iceberg_scrape.wav` (blade swoosh drag)
- `iceberg_crack.wav` (ice break)
- `iceberg_creak.wav` (ice creak)
- `iceberg_win.wav` (victory fanfare)
- `iceberg_fail.wav` (sympathetic fail chime)
- `iceberg_penguin.wav` & `iceberg_seal.wav` (cute animal reactions)

### Images (`roblox/assets/icons/`)
- `iceberg_crew_logo.png`
- `iceberg_icon_levels.png`, `iceberg_icon_sound_on.png`, `iceberg_icon_sound_off.png`, `iceberg_icon_undo.png`, `iceberg_icon_restart.png`, `iceberg_icon_next.png`, `iceberg_icon_close.png`

After uploading, paste each returned `rbxassetid://...` into `SoundService.IcebergAudio` and `GameClient` before your final publish.

---

## 7. Publishing Steps in Roblox Studio

1. Open `builds/roblox/iceberg-crew-roblox.rbxl` in **Roblox Studio** (signed in as **`SutharLabs`**).
2. Press **File → Publish to Roblox** → **Create new game...** (Name: `Iceberg Crew`, Genre: `Puzzle`, Devices: Desktop + Mobile + Tablet).
3. In **Creator Dashboard → Iceberg Crew**:
   - Upload `roblox-icon-512x512.png` and `roblox-thumbnail-1920x1080.png`.
   - Paste the **Description** from Section 2.
   - Complete the **Content Maturity** questionnaire (Section 5).
   - Set Audience visibility to **Public** when ready.
