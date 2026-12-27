# AUREL — Skybound Trials

**An original 3D adventure by Samer Tallauze**

[Play AUREL](https://mario.samertall.com) · [Creator portfolio](https://samertall.com)

![AUREL title screen](docs/title-screen.jpg)

A cinematic sky-island platformer. Explore three distinct worlds, recover luminous shards, evade guardians and restore the ancient beacons.

## Screenshots

![Desktop gameplay in the Verdant Reach](docs/gameplay.jpg)

![Landscape mobile gameplay with touch controls](docs/mobile.jpg)

*Screenshots captured from the actual game.*

## Features

- Three procedurally decorated chapters: The Verdant Reach, The Amber Expanse and The Celestial Vault.
- Real-time 3D rendering with directional shadows, atmosphere, floating islands and a custom explorer character.
- Movement across depth lanes, double jump, air dash, collectibles, moving guardians, checkpoints and energy.
- Chapter progression, run timer, pause, instructions, game-over and replay flows.
- Responsive HUD and touch controls. No installation or account required.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | A / D or left / right | Left / right arrows |
| Change lanes | W / S or up / down | Up / down arrows |
| Jump / double jump | Space | Jump |
| Dash | Shift | Dash |
| Pause | Esc | Pause button |

Collect at least three shards in each chapter to activate its beacon. Avoid guardians and land on the floating islands; the middle island is a checkpoint.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The Vite production build is ready for static hosting on Vercel. WebGL2 is recommended; a Canvas2D compatibility renderer is used when WebGL is unavailable.

## Credits

Game concept, product direction, and branding: **Samer Tallauze** (SamerTall Interactive Studio).

Created as an original platforming game using Three.js and Vite. Its code, explorer, setting, levels, and procedural geometry are distinct from the referenced game. No Nintendo game assets, music, or level layouts are used. This is an independent project with no affiliation with Nintendo.

## Release notes

The illustrated title menu includes a chapter picker for practice. Only a full adventure can set a personal best, stored locally in the browser. The HUD tracks remaining lives, the three-shard goal and progress toward the beacon. Chapter practice and full adventures share the same controls.

The production build and browser flows were tested in Chromium with WebGL and the compatibility renderer. A scripted run using movement and jumps reached the final victory screen across all three chapters. Phone tests used emulated touch viewports.
