# Iceberg Crew playtest

This report covers the earlier 11-level web build and the Playable Arcade Android wrapper. See [the current build inventory](../../builds/README.md) for the 50-level web release and the standalone Android project.

The playtest covered the three training lessons and all 11 campaign levels in Chrome. The checks used mouse strokes, emulated phone touch, and keyboard cuts. The percentages below are the values shown in the HUD for the tested routes. Other cut paths can produce different results.

| Stage | Result | Gameplay and visual review |
| --- | --- | --- |
| Training 1 · First Slice | Cleared in 1 cut | The dashed guide produced a legal cut with mouse and touch. A keyboard-only clear also advanced the lesson after reload. |
| Training 2 · Keep It Steady | Cleared in 2 cuts | The guide switched to the opposite edge after the first cut. Keeping both animals afloat across the two cuts worked on desktop and a narrow phone viewport. |
| Training 3 · Make It Tip | Completed the intended breakup | The gold route triggers the crack, brace, slide and splash sequence, then finishes training. |
| 1 · First Drift | 22% in 1 cut, steady | An outer-edge cut reached the goal in one stroke. Water-only and crew-separating gestures left the cut budget intact. |
| 2 · Narrow Passage | 27% in 1 cut, steady | The tested curve left room around the penguin and fox. |
| 3 · Three Together | 32% in 1 cut, steady | The outer route left all three animals on the same sheet and met the higher trim goal. |
| 4 · Windward Edge | 35% in 1 cut, wobbly | A close but valid cut cleared the goal. A separate notch too close to the bear was rejected and spent no stroke. The result copy now accommodates a close call. |
| 5 · Long Blue | 37% in 2 cuts, steady | Two controlled cuts cleared the higher goal with all three animals afloat. |
| 6 · Tide Turn | 40% in 2 cuts, steady | The route passed with tide offset and the bear’s larger share of the load. |
| 7 · Last Light | 43% in 2 cuts, steady | The tested trims kept the four-animal group on one piece. |
| 8 · Open Water | 47% in 2 cuts, steady | The safe route advanced directly to the underside campaign. An unsafe route reached breakup and restart. Five smaller safe cuts exhausted the visible budget. |
| 9 · First Shavings | 20% in 1 cut, steady | The authored curve removed one offcut. A deep notch between the crew triggered a shelf failure after the bridge fix. |
| 10 · Thin Crossing | 28% in 2 cuts, thin | Clearing each lower lobe worked while preserving the natural shelf under the seal. Thin support stayed visible after the cuts. |
| 11 · Blue Ice Basin | 34% in 2 cuts, thin | The two pockets cleared the level. A separate deep cut exercised the four-animal breakup and revised camera framing. |

## Fixes from the playtest

- **Underside support.** The game now checks thickness along the span between the animals as well as directly beneath each one. It scales the minimum to the original profile at naturally thin sections. The initial First Shavings notch removed about 32% and left a bridge only 0.08 units thick while both animals still had ice beneath them. That same cut now exposes the weak area and triggers breakup.
- **Surface balance.** The four species have different weights and need different amounts of clearance from the cut. The Windward Edge bear repro spent a cut before the fix. The current build explains the clearance problem at the board and leaves the sheet intact.
- **Breakup framing.** The underside camera pulls back while the ice separates. The animal landings spread out and alternate slightly in depth so the crew and splashes are easier to see in Blue Ice Basin.
- **Controls and feedback.** The HUD shows the cut budget and distinguishes steady ice from a wobbly shelf. Rejected gestures have an on-board explanation. Short phone layouts keep the footer controls within reach and give touch buttons 44-pixel targets. All boards accept keyboard cuts, and result dialogs keep keyboard focus within the available actions.
- **Progress.** Clearing a stage saves the next unlocked stage before the player presses the result button. Restarting a level keeps the furthest campaign unlock recorded on the Android game shelf.

The rewarded revive and score boost were exercised with a local SDK stub. Revive restored a real checkpoint, the score boost lasted one retry, and an ad error left the normal controls available. Phone interaction was checked with Chrome emulation. The Android APK is available for physical-device testing.

## APK asset simulation

A separate Chrome phone simulation opened the Playable Arcade shelf directly from the APK's bundled files. Touch cuts cleared First Drift and First Shavings, a dangerous Open Water cut played through the breakup, restart restored the board, and the Level 2 unlock persisted after reload. Web Audio produced output for the cut, ice impact, animal calls and splashes. The same breakup was silent with Sound off.

The simulation exposed a footer message that outlasted the cut animation. The finish state now reads **Goal reached** on a clear. The animal renderer also uses simpler sphere meshes for smaller on-screen parts. At 390 × 844 in Windows Chrome with SwiftShader, Open Water's breakup lasted about 3.4 seconds. It produced 21–22 animation callbacks before the renderer change and 32 after it. These are software-rendering observations from one machine. Android WebView frame pacing and phone speaker playback remain device-test items.

## Mobile layout follow-up

The portrait board now runs edge to edge and fills the viewport below the top controls. The toolbar, instructions, goal and balance are above the board. On short landscape screens, the HUD and toolbar share a row. The ice camera caps its vertical scale on tall phones, and the First Shavings guide starts and ends farther inside the screen to leave room for system edge gestures.

| Chrome touch viewport | Previous surface board | Updated surface board |
| --- | ---: | ---: |
| 320 × 568 | 255 px | 356 px |
| 390 × 844 | 430 px | 632 px |
| 430 × 932 | 470 px | 720 px |
| 844 × 390 | 189 px | 261 px |

The updated board reached the viewport bottom at each size with the controls visible and at least 44 px tall. The 568 × 320 landscape viewport also fit the controls above its 194 px board.

## Portrait camera follow-up

The surface camera now tapers the far edge of the sheet, shows more of the front wall, and places the water horizon near the top of the board. The animal renderer uses a lower elevation in both portrait views. Pointer input is mapped back to the original cutting plane so the balance and support rules use the same puzzle geometry.

At 390 × 844, the First Drift ice face grew from about 315 × 305 px to 336 × 395 px, and the First Shavings face grew from about 320 × 303 px to 328 × 393 px. The animals' rendered scale rose from about 28 px to 41 px in First Drift and from 44 px to 56 px in First Shavings.

Touch play cleared training at 320 × 568, First Drift at 390 × 844, and First Shavings at 430 × 932. The touch paths began and ended in visible water. A deliberately deep Open Water cut played the fracture, fall, and splash sequence and reset cleanly on retry. Emulation verified the browser view. A physical Android check remains pending.
