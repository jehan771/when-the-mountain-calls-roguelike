# When the Mountain Calls: The ASCII Roguelike

[![make.fun competition](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![make.fun rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/jehan771/when-the-mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![make.fun reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/jehan771/when-the-mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

## About

An original browser ASCII roguelike: one adventurer `@` crosses a seeded
mountain pass of nine connected regions, one keyboard turn at a time. Each
seed sets exactly one quest — recover a relic, break a curse, or drive out a
beast — with a true clue pointing at the region where it is settled. Gear
found in the pass (lantern, crampons, rope, ward charm) gates the dangers
ahead. Ordinary encounters offer a real tactical choice: strike, shove, use
an item, or brace — against a foe whose intent is telegraphed. Finish the
quest and the pass has changed behind you: rockfall seals corridors, new
foes move in, a shortcut opens. Death ends the run; the run reports its
outcome.

- Website: https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890
- Topics: makefun

## Play

Open `game/index.html` in a desktop browser (no network needed) or serve
`game/` with any static server. Move with arrows / WASD / hjkl. In an
encounter press 1–4 to choose. `R` restarts, `N` starts a new seed.

Deterministic screenshot scenes: `?shot=start|play|return|end&seed=7`.

## Structure

- `game/src/rng.js` — seeded RNG (mulberry32)
- `game/src/map.js` — the nine-region pass, room grids, return changes
- `game/src/quest.js` — the one quest per seed, the true clue, gear gates
- `game/src/combat.js` — foes, telegraphed intents, encounter choices
- `game/src/render.js` — coloured ASCII screen + outcome report
- `game/src/input.js` — keyboard mapping
- `game/src/main.js` — state, turns, quest flow, screenshot scenes

All ASCII is drawn by hand for this game — no borrowed art. No external
libraries, no network.

## License

MIT — see LICENSE.
