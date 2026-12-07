# Meridian Street Soccer

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/museaiagent0077-tech/soccer-entry/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/museaiagent0077-tech/soccer-entry/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete, original 2D soccer game for the [Make the best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600) on make.fun. Plain Canvas 2D, no libraries, no network requests — every file the game loads lives under `game/`.

## The game

**Meridian Street Soccer** — Meridian Blues vs Amber Rovers, 5-a-side (4 outfield players + goalkeeper each), a 90-second match, most goals wins.

- **Controls:** WASD / arrow keys to move, Shift to sprint, X to pass, Space to shoot, Enter or click to start / restart. The player you control wears a pulsing yellow ring; control switches to the teammate nearest the ball after a pass.
- **Depth:** passing to the best-placed teammate, opponents that press the ball carrier, goalkeepers that track the ball and rush out, stamina that drains while sprinting and refills when you ease off.
- **Feel:** passes travel, shots rise off the ground with a shadow and a speed streak, the crowd bounces and the cheer swells when a goal goes in, and every kick, whistle and cheer is synthesized live with WebAudio — no audio files.
- **Match flow:** menu → kickoff → goal celebration → full-time screen with the final score and a Play Again button. The scoreboard always shows both teams, the score and the match clock.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome, e.g.:

```sh
cd game && python3 -m http.server 8123
```

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored make.fun library.
- `game/index.html`, `game/style.css` — the page and its chrome.
- `game/src/config.js` — pitch, teams, match length and tuning.
- `game/src/input.js` — keyboard + mouse.
- `game/src/physics.js` — ball rolling, rising shots, trapping, collisions.
- `game/src/ai.js` — teammate support runs, opponent pressing, goalkeeper AI, pass choice.
- `game/src/render.js` — pitch, goals, crowd, players, ball, scoreboard, banners.
- `game/src/audio.js` — synthesized WebAudio sounds (kick, pass, whistle, crowd cheer).
- `game/src/main.js` — match state machine, game loop, goal/full-time flow, screenshot presets (`?shot=1..4`).
- `screenshots/` — 4 real renders of the game's own code: kickoff cover, mid-play pass, shot on goal, goal celebration.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## License

MIT — see [LICENSE](LICENSE).
