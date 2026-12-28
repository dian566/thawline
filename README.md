# THAWLINE — every sweep melts the ice

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dian566/thawline/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dian566/thawline/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github)

A complete curling game for desktop Chrome — static files, no network, keyboard + mouse —
built for the [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125) "best curling game" bounty.

## The twist

Curling, with one rule bent: **your brush polishes the stone home and cracks the sheet
doing it.** Sweeping ahead of a sliding stone cuts its friction and straightens its line,
but every stroke melts the ice — leaving glowing cracks and melt pools that grab, slow and
shudder every stone that crosses them later. The sheet remembers all 8 ends: ice integrity
falls from 100% toward a fractured rink, so the perfect sweep for this stone is a trap for
the next one. FROST, the rival skip, melts the sheet too.

## The game

- Top-down sheet with the house (12/8/4-foot rings + button), hog line, hack, guards,
  takeouts, draws — 8 ends, 8 stones a side, hammer throws last, closest stone scores.
- You are **EMBER** (red) vs **FROST** (blue), an AI skip that draws, guards and takes out,
  and aims around the melt late in the match.
- Aim with the mouse (a dotted line predicts where the stone stops — cracks included),
  **W/S** or wheel for weight, **A/D** for curl, **click/Space** to throw.
- While your stone slides, **hold the mouse and scrub** ahead of it to sweep — and melt.
- Synthesised sound (slide hiss, granite clack, ice crackle), pause **P**, mute **M**,
  fresh sheet **R**. All art drawn in code; no assets, no network requests.

## Run it

Serve the folder statically and open `game/index.html`, e.g. `npx serve .` then visit
`/game/`. The entry program (Node 22) hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game (`?shot=1|2|3` stages each scene).

MIT licensed. Original idea, art, sounds and names.
