# Iceberg Crew build inventory

This snapshot includes the current project changes over GitHub base `8e1179c`.

| Build | File | Use |
| --- | --- | --- |
| CrazyGames Basic Launch | [iceberg-crew-crazygames.zip](crazygames/iceberg-crew-crazygames.zip) | Upload in the game-file field for Basic Launch. Ads are disabled. |
| CrazyGames Full Launch | [iceberg-crew-crazygames-full-launch.zip](crazygames/iceberg-crew-crazygames-full-launch.zip) | Rewarded retry and revive for Full Launch review. |
| Roblox place | [iceberg-crew-roblox.rbxl](roblox/iceberg-crew-roblox.rbxl) | Open in Roblox Studio. The standalone port has 11 campaign levels and three training lessons. |
| Android debug APK | [iceberg-crew-debug.apk](android/iceberg-crew-debug.apk) | Installable offline test build, package `com.sutharlabs.icebergcrew.debug`, version 1.0.0-debug, code 101. |

The two CrazyGames ZIPs contain 21 root-level runtime files each. Their only file-content difference is the reward flag in `index.html`. The web and Android game share 50 campaign levels.

The Roblox place builds from the included Rojo project. A Roblox Studio gameplay session and live DataStore verification are pending. [Roblox project instructions](../roblox/README.md)

The debug APK uses the project’s shared debug signer. The Android assets were checked against the web runtime. A physical-phone test and release signing are pending.

[Build checksums](SHA256SUMS.txt)
