# Rubbleworks Yard

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/vansouthrace/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/vansouthrace/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox game for the [make.fun "best physics sandbox game" bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300). Build towers, bridges and machines from balls, boxes, planks, wheels, ropes, springs and bombs — then knock them down.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit http://localhost:8080). No build step, no network requests: every file the game needs lives under `game/`.

Pick a tool from the toolbar (or press its number key), then click and drag in the yard:

| Tool | Key | What it does |
| --- | --- | --- |
| Grab | 1 | Pick bodies up and throw them around |
| Ball | 2 | Click or drag to size a bouncy ball |
| Box | 3 | Drop a wooden crate |
| Plank | 4 | Drag to size and angle a plank |
| Wheel | 5 | Drop a wheel that rolls |
| Rope | 6 | Drag between two points to hang a rope |
| Spring | 7 | Drag to link two points with a spring |
| Bomb | 8 | Plant a bomb; the fuse burns for 2.5 seconds |
| Pin | 9 | Pin a body in mid-air (click again to unpin) |
| Break | 0 | Smash a body into chips |

Three modes, switched from the toolbar:

- **Free Play** — an open yard with a starter pile. Build whatever you like.
- **Stars** — knock all 5 golden stars off their crate towers. Each star is worth 100 points; clearing the yard pays a 500-point bonus.
- **Bridge** — a pit cuts the floor in two. Bridge the gap and roll a ball past the flag for 250 points (press `B` for a fresh ball).

`Space` pauses, `C` clears the yard, `R` resets the mode, `M` mutes the sound. Your best score is kept in the browser.

## The physics

The game runs its own small physics engine (`game/src/physics.js`): verlet integration, where every solid is a cluster of particles held together by distance constraints. Balls, boxes, planks, wheels, ropes, springs and pins are all the same machinery, so parts combine predictably — a rope tied to a plank really holds it up, a spring really pulls, and a tower built badly really falls over. All sound effects are synthesized in code with WebAudio (`game/src/audio.js`); no audio files are shipped.

## Layout

```
main.ts            hands game/ + screenshots/ to /output as dossier.json
serve.ts           tiny static server for local play (node serve.ts)
shots.json         the deterministic demo scenes behind the screenshots
game/
  index.html       the page: one canvas, one module script
  src/
    config.js      tuning numbers, palette, field size
    random.js      seeded RNG for reproducible demo scenes
    physics.js     verlet engine: particles, constraints, collisions
    world.js       body factories, the three modes, goals, demolition
    tools.js       toolbar definition shared by renderer and input
    input.js       mouse, drag tools, grab joint, shortcut keys
    render.js      sky, yard, materials, toolbar, HUD
    audio.js       synthesized WebAudio sound effects
    shots.js       scripted demo scenes (?shot=build|collapse|play)
    main.js        boot, fixed-step loop, demo-scene staging
vendor/
  makefun-game.ts  the kit's dossier library, unchanged
```

Screenshots are real renders of the game in a headless browser, staged by deterministic demo scenes: `?shot=build&seed=1`, `?shot=collapse&seed=1`, `?shot=play&seed=1` (see `shots.json`).

- `1-build.jpg` — a tower mid-construction: planks, crates, a wheel and a rope line, balls in motion.
- `2-collapse.jpg` — a five-storey tower caught mid-collapse as a bomb goes off at its base.
- `3-play.jpg` — Stars mode mid-game: a ball flying at a tower, the toolbar, and the score.

To retake them, serve `game/` (`node serve.ts`), open each `?shot=…` URL in headless Chrome at 1280×800, and save the frame into `screenshots/` — the same seed always stages the same frame.

## License

MIT
