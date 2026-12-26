# Iceberg Crew — Roblox Support (Rojo / Luau)

Roblox does **not** run HTML5/WebGL directly, so this folder provides a clean **Rojo-compatible Luau port** of **Iceberg Crew** sharing the same level layouts, species weights, cut geometry, and center-of-mass tilt physics as the browser/CrazyGames build.

## Directory Layout

| Path | Purpose |
| --- | --- |
| `default.project.json` | Rojo v7 project manifest (`IcebergCrew`). |
| `src/Shared/Levels.luau` | All 3 training lessons, 8 surface levels, 3 underside levels, and species mass/clearance constants. |
| `src/Shared/CutGeometry.luau` | Pure Luau polygon area, centroid, point-in-polygon, distance-to-edge, polygon split, and weighted Center of Mass / tilt physics. |
| `src/Server/GameService.server.luau` | Server-authoritative board builder, stylized 3D iceberg + cute polar animal crew, cut validation, undo, scoring, star ratings, and safe DataStore progress persistence. |
| `src/Client/GameClient.client.luau` | Mouse/touch freehand drag cutting across the ice plane, live cut preview feedback, level select UI, undo/restart/next controls, and smooth spring-damper tilt + buoyancy heave. |

## Build with Rojo

Install [Rojo](https://rojo.space/) (v7+), then from `roblox/`:

```powershell
# Build a standalone Roblox place file
rojo build -o IcebergCrew.rbxlx

# Or live-sync directly into an open Roblox Studio place
rojo serve
```

Open `IcebergCrew.rbxlx` in **Roblox Studio** and press **Play** (F5).

## Manual Setup (Without Rojo)

1. Create a new **Baseplate** place in Roblox Studio (you can delete the default Baseplate).
2. Under **ReplicatedStorage**, create a `Folder` named `Shared` and add ModuleScripts:
   - `Levels` (`src/Shared/Levels.luau`)
   - `CutGeometry` (`src/Shared/CutGeometry.luau`)
3. Under **ServerScriptService**, create a `Folder` named `Server` and add a Script:
   - `GameService` (`src/Server/GameService.server.luau`)
4. Under **StarterPlayer > StarterPlayerScripts**, add a LocalScript:
   - `GameClient` (`src/Client/GameClient.client.luau`)
5. Press **Play** to test. To enable persistent saves across sessions, publish the place and turn on **Game Settings > Security > Enable Studio Access to API Services**.

## Current Scope vs. Web Build

- **Included:** All 3 training lessons and 11 campaign level definitions, freehand drag cutting, exact polygon splitting, species weight & Center of Mass torque/tilt physics, Archimedes vertical buoyancy heave, live cut preview (`%` + lean direction), 1–3 star rating, one-step `Undo`, `Restart`, `Levels` selector, and server-side DataStore progress saving.
- **Next polish items for Studio:** Custom Blender/MeshPart imports for the 4 animals, ParticleEmitter water splashes on breakup/offcuts, uploaded SoundService audio assets, and Roblox GamePass/DevProduct monetization if desired.
