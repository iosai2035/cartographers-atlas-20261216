# The Cartographer's Atlas — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/iosai2035/cartographers-atlas-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/iosai2035/cartographers-atlas-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Ten plates from an expedition atlas — a harbour chart, a caravan map, an
observatory plate, a botanical engraving — each inked twice, and the copy is
never quite honest. A sail is repainted, a whale has sounded, a flag flies
reversed. Find every difference between the two plates before your hearts,
your clock, or your pride runs out.

![The atlas map](screenshots/1-cover.jpg)
![Mid-survey on the harbour chart](screenshots/2-play.jpg)
![Master survey on the lighthouse coast](screenshots/3-play.jpg)
![The results card, difference by difference](screenshots/4-results.jpg)

## How to play

- **Tap a difference in either plate** — it is ringed with a wax seal in
  *both*, with a bell note that climbs as your combo grows. The counter always
  shows how many you have found and **how many still hide**.
- **Three difficulties** — Apprentice (5 differences), Journeyman (7), Master
  Cartographer (9) — and **three modes**: Classic (five hearts), Relax (no
  penalty), Timed (race the survey clock; a wrong mark costs 5 seconds).
  A wrong mark shows a red ✕ and shakes the plate; a double-tap costs once.
- **Hint ladder** (🔭 or `H`): quadrant wash → narrow circle → exact ring,
  costing 15 / 30 / 60 points a rung, with a limited number of hints per plate.
- **Synced zoom** (buttons, mouse wheel, or `Z`) magnifies both plates
  together; drag to pan. Full keyboard play: arrows move the survey crosshair,
  `Enter` marks, `H` hint, `Z` zoom, `P` pause, `Esc` back to the atlas.
- **Published scoring**: 100 per find + 5 per second of par time left − 25 per
  wrong mark − hint costs, × difficulty (×1 / ×1.5 / ×2), floored at 0.
- The results card names every difference, its kind (repainted, resized, moved,
  detail flipped, vanished, newly inked) and the time you found it, awards
  1–3 stars, and saves best scores, stars and unlocked plates in
  `localStorage`. A **daily plate** (seeded by date) gives every cartographer
  the same survey each day. Sound is WebAudio oscillators — no audio files —
  with a mute toggle; `prefers-reduced-motion` is respected, and the plates
  stack on narrow screens.

## The answer key cannot be wrong

Every plate is **data**: parts with position, size, colour and facing on a
600×450 sheet (`game/src/scenes.js`). Panel B is derived from panel A by
applying recorded edits only (`game/src/model.js`), so the answer key is
correct by construction. `tools/verify.mjs` re-derives every plate at every
difficulty, diffs A/B independently, and asserts the diff equals the declared
edits exactly — no shared parts, no overlapping hit circles, all six change
kinds used, deterministic derivation:

```sh
node tools/verify.mjs   # 10 plates · 90 authored differences · ALL CHECKS PASSED
```

All art is drawn in code (`game/src/art.js`): parchment, graticule, contour
lines, hatching, dashed routes, compass roses, scale bars and ~55 part kinds.
No images, no fonts, no network requests — the game runs fully offline.

## Run it

```sh
node serve.ts                       # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

## Layout

- `game/index.html` — page shell and parchment styling
- `game/src/scenes.js` — the ten plates as data, 9 authored edits each
- `game/src/model.js` — derivation, hit circles, scoring, daily seed
- `game/src/art.js` — code-drawn cartography renderer
- `game/src/main.js` — atlas map, plate play, results, keyboard, persistence
- `game/src/audio.js` — WebAudio bells, thuds and page turns
- `tools/verify.mjs` — independent answer-key verifier
- `main.ts` / `serve.ts` — dossier builder / local static server
