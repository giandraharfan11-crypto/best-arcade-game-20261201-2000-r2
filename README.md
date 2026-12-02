# Emberwisp — a lantern arcade

[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/giandraharfan11-crypto/best-arcade-game-20261201-2000-r2/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/giandraharfan11-crypto/best-arcade-game-20261201-2000-r2/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

**Emberwisp** is an original arcade game built for the make.fun
[best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000)
competition. You are a little wisp of living light guarding a lantern grove:
shades drift down from the dark sky in readable patterns — shoot them, then
catch the embers they drop before they hit the ground. The lower you catch an
ember, the more it is worth, and every catch in a row raises your combo.

## How to play

- **Move:** mouse or arrow keys / WASD
- **Shoot:** click, hold, or Space
- **Restart instantly:** R (any time)
- **Pause:** P · **Mute:** M

One rule, learned in ten seconds: *shoot the shades, catch the embers low.*
Shades that slip past the ground cost you wave bonus; a shade that touches
you costs a life — three lives, then the grove goes dark.

## Waves

Each wave brings more shades, faster, in new patterns: drifters fall
straight, weavers sway in sine waves, zigzags snap side to side, and from
wave 3 divers lock onto your position and plunge. Clearing a wave pays a
bonus of 500 × wave, minus 100 per escaped shade.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — the game has no build step, no network request, and no assets
outside its own files. All sound is synthesised live with WebAudio.

Demo frames (real gameplay, frozen): `?demo=wave2`, `?demo=wave5`,
`?demo=wave8`, `?demo=gameover`.

## Layout

- `game/index.html` — the page and canvas
- `game/css/style.css` — page chrome
- `game/js/main.js` — bootstrap and frame loop
- `game/js/game.js` — state machine, loop, collisions, scoring
- `game/js/render.js` — sprites, background, HUD, end screens
- `game/js/entities.js` — wisp, shade, bolt, ember and spark factories
- `game/js/waves.js` — wave spawn plans
- `game/js/input.js` — keyboard and mouse
- `game/js/audio.js` — synthesised sound effects
- `game/js/config.js` — tuning constants
- `game/js/random.js` — seeded randomness
- `main.ts` — the hand-in program (Node 22, stdlib only)
- `screenshots/` — real renders of the game's own code

MIT licensed. Original idea, art, sounds and names — no commercial game was
copied.
