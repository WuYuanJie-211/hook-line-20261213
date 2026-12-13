# Hook & Line: Deep Waters

[![best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/WuYuanJie-211/hook-line-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/WuYuanJie-211/hook-line-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A dawn-lake fishing game built for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200). One rule, learned in ten seconds: cast deep, hook on the dunk, and reel without snapping the line.

## How to play

- **Hold Space** (or mouse) to charge the cast, release to throw. Deeper water (up to 30 m) rolls rarer, richer fish.
- **Watch the bobber.** Little dips are teases — press Space only on the hard dunk, inside a 0.4–1.2 s hook window.
- **Reel against the tension bar.** Hold to reel, ease off in the red. Too much red snaps the line; too much slack shakes the fish free.
- **Sell the day.** Each day lasts 240 seconds. The catch log (L) shows every species, its best weight and its worth; repairs cost $500 (R). A fourth snap ends the run.

Seven species live in Deep Waters, from the ever-present Bluegill to the 12 kg Muskellunge:

| Species | Depth | Hook window | Base price |
| --- | --- | --- | --- |
| Bluegill | 0–5 m | 1.2 s | $8 |
| Perch | 3–8 m | 1.0 s | $12 |
| Crappie | 2–6 m | 0.8 s | $18 |
| Smallmouth Bass | 4–12 m | 0.7 s | $35 |
| Walleye | 8–18 m | 0.6 s | $65 |
| Northern Pike | 6–20 m | 0.5 s | $90 |
| Muskellunge | 12–30 m | 0.4 s | $250 |

Weather turns every minute — wind drifts your cast, storms halve the hook window — and one bonus species pays double for its first three catches each day. Your best day's earnings are kept in the browser as a personal best.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under `game/` and plays offline with no network requests. `main.ts` hands the entry in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json`.

## Layout

- `game/src/species.js` — the seven fish and their prices
- `game/src/state.js` — days, weather, casting, hooking and reeling rules
- `game/src/render.js` — the dawn lake, dock, fisher, HUD and catch log
- `game/src/fishart.js` — every fish drawn from code
- `game/src/shots.js` — the four screenshot scenes (`?shot=cast|bite|reel|log`)

MIT licensed. All art and sound are generated in code; there are no external assets.
