# Iceberg Crew — Roblox Support (Rojo / Luau)

This folder contains the standalone 11-level Luau edition of **Iceberg Crew**. The game uses straight water-to-water mouse or touch drags, stylized 3D animals, and an ice balance model based on species weights and the center of mass.

## Directory Layout

| Path | Purpose |
| --- | --- |
| `default.project.json` | Rojo v7 project manifest (`IcebergCrew`). |
| `src/Shared/Levels.luau` | Eight surface campaign boards, three boards adapted from underside levels, training definitions, and species masses and clearances. |
| `src/Shared/CutGeometry.luau` | Polygon measurements, straight cuts across the board, and center-of-mass stability and tilt. |
| `src/Server/GameService.server.luau` | Board construction, cut validation, undo, scoring, stars, and Roblox DataStore progression. |
| `src/Client/GameClient.client.luau` | Mouse and touch input, Undo, Restart and Next controls, and local tilt and buoyancy animation. |

## Build with Rojo

Install [Rojo](https://rojo.space/) (v7+), then from `roblox/`:

```powershell
# Build a binary Roblox place file
rojo build -o IcebergCrew.rbxl

# Optional XML place file for inspection
rojo build -o IcebergCrew.rbxlx

# Or live-sync directly into an open Roblox Studio place
rojo serve
```

Open either place file in **Roblox Studio** and press **Play** (F5) for a single-player test. The campaign starts at Level 1 for a fresh player, advances when the current board is cleared, and ends at Level 11. On a subsequent join, the game resumes at the player's furthest unlocked level when the Roblox save is available.

## Manual Setup (Without Rojo)

1. Create a new **Baseplate** place in Roblox Studio (you can delete the default Baseplate).
2. Under **ReplicatedStorage**, create a `Folder` named `Shared` and add ModuleScripts:
   - `Levels` (`src/Shared/Levels.luau`)
   - `CutGeometry` (`src/Shared/CutGeometry.luau`)
3. Under **ServerScriptService**, create a `Folder` named `Server` and add a Script:
   - `GameService` (`src/Server/GameService.server.luau`)
4. Under **StarterPlayer > StarterPlayerScripts**, add a LocalScript:
   - `GameClient` (`src/Client/GameClient.client.luau`)
5. Press **Play** to test locally. For a persistence test, use a separate published test experience and enable **Experience Settings > Security > Enable Studio Access to API Services** there. Roblox Studio disables DataStore access by default. The game remains playable for the current session when a cloud save is unavailable.

## Roblox and web scope

- Roblox uses 11 campaign boards, one board plane, a simplified balance simulation, and server-side unlock, star and best-score saves. The table includes three practice layouts for future use. The current HUD opens the campaign.
- Boards share the same scene coordinates for all players. This port is intended for single-player Studio testing.
- The web edition has 50 levels, a separate side-view camera and shelf-support rules, curved cuts, and separate local saves. Those systems stay in the web and Android editions.
- [Rojo place-build instructions](https://rojo.space/docs/v7/getting-started/new-game/) · [Roblox DataStore documentation](https://create.roblox.com/docs/cloud-services/data-stores)
