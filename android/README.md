# Android debug APK

The Android app runs Iceberg Crew from bundled files. It uses the same campaign, wordmark, and penguin emblem as the browser build. The asset sync removes the CrazyGames SDK from the Android entry page.

## Build locally on Windows

Use JDK 17, Gradle 8.4, Android SDK Platform 34, and Android SDK Build Tools 34.0.0. Configure the SDK location for Gradle, then run these commands in PowerShell from the repository root.

```powershell
powershell -NoProfile -File android/sync-offline-assets.ps1
gradle -p android assembleDebug --no-daemon
```

The installable APK is `android/app/build/outputs/apk/debug/app-debug.apk`. Run the sync command again after changing game code or artwork. A first build may need to download Gradle dependencies. The installed game runs without a server or network connection.

## GitHub Actions build

The **Build Iceberg Crew Android APK** workflow builds on matching pushes to `main` and can be run from the repository's Actions tab. A successful run publishes the `iceberg-crew-debug-apk` artifact with `app-debug.apk` inside it.

## Signing and installs

The debug build uses `com.sutharlabs.icebergcrew.debug` and the repository's shared debug signing fixture so local and CI builds can update compatible test installs. Android also checks the version code. A default local build uses version code 101, while CI adds its run number to 100.

Keep the shared debug key for internal testing. A public Android release requires separate production signing and store configuration.
