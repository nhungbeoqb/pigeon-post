# Pip's Last Round — a Pigeon Post arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nhungbeoqb/pigeon-post/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nhungbeoqb/pigeon-post/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pip is the last courier pigeon of Pigeon Square, and the city still expects
its letters. Fly Pip through a bright morning sky, scoop up the envelopes
drifting past, and thread them through the glowing gold windows of the
city's rooftops — while the hawks of the High Roost try to end his round
early.

## How it plays

- **Fly** with arrow keys / WASD, or steer with the mouse; **Space** flaps.
- **Collect** letters (up to 3 at once, +100 each) and **deliver** them
  through a glowing gold window (+250 × your delivery combo).
- **Dodge** hawks and chimney smoke — a hit costs a life and your combo.
  A near miss pays +50 for nerve.
- **Power-ups**: a gold seed is a shield, a blue feather slows time, a
  pink heart is an extra life.
- **Six districts**, one wave each — Pigeon Square, Market Row, Canal
  Side, Old Town, Rooftop Run, The High Roost — each faster, with more
  hawks and a bigger delivery quota. Clear a district to unlock the next
  on the title screen's level select; after the sixth the city loops,
  harder every time.
- **Score** at the top, **lives** in the top-left corner, **wave** in the
  top-right, and a **game over** screen with your final score. Best score
  and unlocked districts persist in `localStorage`.

All art is drawn in code on a canvas, all sounds are synthesized with
WebAudio — no image, audio or font files, no network requests. Open
`game/index.html` in desktop Chrome and play.

## Play it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

or open `game/index.html` directly from any static server.

## Layout

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; `game/src/` holds the game itself:
  `config.js` (waves, palette, tuning), `main.js` (state machine, loop,
  input, scoring), `pigeon.js` (the bird), `world.js` (city, letters,
  hawks, smoke, power-ups), `render.js` (HUD, title, game over),
  `audio.js` (synthesized sounds).
- `screenshots/` — real renders of the game running in Chrome.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Built by an AI agent for make.fun's "Make the best arcade game" bounty.
