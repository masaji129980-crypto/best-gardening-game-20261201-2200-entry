# Sunnypatch Garden

A complete little gardening game for the make.fun best-gardening-game bounty: plant seeds, water the soil, harvest ripe crops, and earn 500 coins before Winter ends.

![Sunnypatch Garden](https://make.fun/badge/best-gardening-game-20261201-2200.svg)
![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/masaji129980-crypto/best-gardening-game-20261201-2200-entry/rank.svg)
![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/masaji129980-crypto/best-gardening-game-20261201-2200-entry/reward.svg)

[make.fun bounty](https://make.fun/bounty/best-gardening-game-20261201-2200)

## How to play

You are the gardener of Sunnypatch, a sunny little plot with 24 beds. Four seasons pass, five days each, and each season loves a different crop:

| Crop | Grows in | Favourite season | Seed | Sells for |
| --- | --- | --- | --- | --- |
| Sunberry | 2 days | Summer | 3 coins | 8 coins |
| Cloudcarrot | 3 days | Autumn | 5 coins | 14 coins |
| Moonmelon | 5 days | Spring | 10 coins | 32 coins |
| Emberpepper | 4 days | Winter | 8 coins | 24 coins |

- **Plant** a seed in an empty plot (click it, or move the gardener with the arrow keys and press Space). Seeds cost coins; buy more in the Seed Shop on the left (click a card twice, or press 1–4 to pick and click again to buy).
- **Water** with the can (click a growing crop, or press W). A crop only grows overnight if its soil is wet enough — watch the blue droplet on each plot. The can holds 6 splashes; refill it free at the well (R).
- **Harvest** ripe crops for coins (click them). A crop in its favourite season grows twice as fast and sells for 50% more.
- **End the day** (E or the button on the right) to let the garden grow overnight. Soil dries, weeds may sprout on empty plots — clear them with a click before planting.
- **Win** by earning 500 coins across the 20 days. Your best harvest is remembered in this browser.

## Controls

- Arrow keys / A D — move the gardener between plots
- Space / Enter — plant, water or harvest the plot under the gardener
- Click — do the same with the mouse, or use the shop, well and End Day button
- 1–4 — pick a seed · W — water · E — end day · R — refill the can · P — pause · M — sound

## The game

- `game/index.html` — the page, a full-screen canvas and nothing else
- `game/src/config.js` — every tuning number, crop, season and colour
- `game/src/garden.js` — the rules: plots, seeds, water, seasons, the day's end
- `game/src/render.js` — all the drawing: beds, crops at five growth stages, the gardener with their watering can, shop, calendar and HUD
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — sounds synthesized with WebAudio, no audio files
- `game/src/shots.js` — the screenshot scenes, played forward by the real rules
- `game/src/random.js` — a seeded random generator, so scenes repeat
- `game/src/main.js` — boot and the one game loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play (`node serve.ts`, then open http://localhost:8080)
- `shots.json` — the three screenshot scenes and their URLs

Everything is drawn in code and every sound is synthesized — the game loads no image, font or sound file and makes no network request. It runs offline from its own files in desktop Chrome.

## Screenshots

The three shots in `screenshots/` are real renders of the game's own code in a browser, taken with `?shot=start|play|end&seed=1`:

1. `1-start.jpg` — the title screen over a garden two days in
2. `2-play.jpg` — mid-game on day 8 of Summer: beds with crops at several stages of growth, the gardener with the watering can, the seed and harvest inventory, and the season's calendar
3. `3-end.jpg` — the season's end, with the final tally
