# Iceberg Crew

HTML5 prototype for browser portals and Android WebView. Draw a freehand cut across a floating ice sheet, trim enough ice to meet the goal, and keep the animals on a stable floe.

## Play

Open `index.html` in a modern browser or serve this directory with `py -m http.server 8765 --bind 127.0.0.1` and visit `http://127.0.0.1:8765/`. In the first eight levels, curve across the ice from water to water and keep the animals on one stable piece.

Levels 9–11 use a low side camera that shows the upper shelf and the submerged face of a continuous 3D ice sheet. Draw a freehand curve from water to water across the front face. The resulting piece breaks away with a fresh ice surface along your cut. Leave enough ice under each animal and a thick connection between them. Amber marks appear where support is thin. Choose **Try underside** for direct access without advancing your campaign. Devices without WebGL can play the same levels with a 2D side profile.

On the keyboard, focus the board and use the arrow keys to move. Hold Shift for smaller steps. Space starts or finishes a cut. Escape cancels a cut in progress.

Iceberg Crew opens with three practice lessons for the first cut, balancing two cuts, and recognizing ice that is about to break. Choose **Skip training** to go straight to the campaign or **Training** to replay the lessons. Training and campaign progress are saved separately. Existing progress from Floe Crew and Floe Keeper carries over.

Run `./package-crazygames.ps1` from this directory to create the repository's `release/iceberg-crew-crazygames.zip` with `index.html` at the archive root. The submission handoff's `START-HERE.md` contains the listing, artwork and upload checklist.

## CrazyGames ads

The web build loads the official CrazyGames HTML5 SDK v3. Rewarded ads are optional and appear only on run result screens: one can brace a failed run, and one can double a retry's score. A successful ad is required before the reward is granted. Offers are hidden for ten minutes after a rewarded ad. If the SDK is missing or an ad is unavailable, the regular restart path remains available.

The default web ZIP is prepared for Basic Launch with the reward offers hidden. Use `./package-crazygames.ps1 -FullLaunch` to export a separate rewarded build for portal Preview and Full Launch QA after invitation.

## Android

The same HTML and game rules can run in Android WebView. The CrazyGames SDK is removed from the offline Android copy. Native Android rewarded ads need a platform ad adapter and the owner's app/ad configuration before they can show; this prototype does not embed an Android ad network or production ad identifiers.

## Current scope

- Freehand cuts, curved edges that follow the swipe, a drifting offcut, and a balance meter that reflects the remaining floe.
- Eleven campaign levels, three training lessons, local unlock and best-score saves, and retry and next-level controls.
- CrazyGames SDK v3 rewarded-ad hooks for revive and score-boost retry.
- Procedural ice material with a chipped coastline, frost, trapped bubbles, fractures, and layered cut faces.
- Four sculpted WebGL models with feather, fur, skin and eye materials. The animals startle when ice breaks and brace when the floe rocks. Canvas illustrations keep the game playable if WebGL is unavailable.
- A severe tilt fractures the remaining floe along the ice outline. The animals try to grip, slide off the fragments, and splash into the water before the retry screen appears. Original Web Audio effects follow the action after a touch, mouse, or keyboard interaction. They include ice scrapes, cut snaps, smaller offcut splashes, heavier iceberg impacts, and calls for all four animal species. The Sound button persists the player's preference.

The game uses simplified balance rules. The visible break and drift are animated. Physical Android testing and CrazyGames portal QA are pending.
