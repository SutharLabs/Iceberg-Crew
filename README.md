# Iceberg Crew

Iceberg Crew is a freehand ice-cutting puzzle by SutharWorks. Draw cuts above or below the waterline and keep the polar crew afloat. The web game and offline Android app share the same 50-level campaign. Roblox has its own Rojo project.

| Platform | Project | Distribution |
| --- | --- | --- |
| CrazyGames and browser | [games/floe-keeper](games/floe-keeper/) | [CrazyGames builds](builds/crazygames/) |
| Android | [android](android/) | [APK build and signing instructions](android/README.md) |
| Roblox | [roblox](roblox/) | [Rojo and Roblox Studio instructions](roblox/README.md) |

## Import the repository ZIP

Extract the contents into the root of your Iceberg Crew clone, next to its existing `.git` directory. The archive paths start at the repository root. After reviewing `git status --short`, stage `.github`, `.gitignore`, `README.md`, `games/floe-keeper`, `android`, `roblox`, and `builds` together. This gives you one commit containing the projects and the distribution files. [Build inventory and verification](builds/README.md)

## Run the web game locally

From the repository root, start a local server.

```powershell
py -m http.server 8765 --bind 127.0.0.1 --directory games/floe-keeper
```

Open [the local game](http://127.0.0.1:8765/) and follow the training guide.

## Rebuild for CrazyGames

```powershell
powershell -NoProfile -File games/floe-keeper/package-crazygames.ps1
powershell -NoProfile -File games/floe-keeper/package-crazygames.ps1 -FullLaunch
```

The first command writes `release/iceberg-crew-crazygames.zip` for Basic Launch with ads disabled. The second writes `release/iceberg-crew-crazygames-full-launch.zip` for Full Launch review with optional rewarded retry and revive.

## Rebuild for Android

Use JDK 17, Android SDK 34 with Build Tools 34.0.0, and Gradle 8.4. The sync command stages the current browser game and shared artwork as offline Android assets.

```powershell
powershell -NoProfile -File android/sync-offline-assets.ps1
gradle -p android assembleDebug --no-daemon
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. The same repository workflow builds a debug APK on a relevant push to `main` or from a manual run.
