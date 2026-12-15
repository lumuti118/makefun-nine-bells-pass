# NINE BELLS PASS — 9 regions, 18 gear, 36 foes, 3 quests, 1 true clue

![make.fun competition](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)
![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/lumuti118/makefun-nine-bells-pass/rank.svg)
![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/lumuti118/makefun-nine-bells-pass/reward.svg)

An original desktop-browser ASCII roguelike for
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
on [make.fun](https://make.fun). One `@` adventurer crosses a seeded mountain
pass of **9 connected named regions** (Lantern Steps → Summit of Nine Bells),
one keyboard turn at a time.

- **One quest per seed** — recover a relic, break a curse, or drive out a
  beast — with **one true clue**: a toll receipt generated from the quest's
  real tile, so it cannot lie.
- **Gear gates danger**: 18 pieces (2 per region). Waders ford the river,
  ember boots cross hot scree, the lead cloak holds the wind wall, glass
  shears cut the thorn gate. Crossing without the gear is allowed — and
  priced in HP, so gear is a decision, not a key hunt.
- **Every ordinary encounter is a priced bet**: foes telegraph intent one
  turn early, and the panel prices 4 answers in real numbers —
  [1] strike, [2] brace, [3] bait/throw, [4] shove into terrain or ring the
  handbell. 36 foes, 18 kinds (lungers, spitters, shield-bearers, thieves,
  healers, drainers), each with a named weakness.
- **The pass changes on the way back**: settle the quest and the river
  rises, thorn blooms, the wind reverses, bell husks rise, a shortcut
  opens. Return to `X` through the changed map.
- **Death ends the run** and reports its outcome: seed, quest, turns,
  regions, gear, kills, score.

ASCII art is drawn in code (plain text glyphs); no external asset pack is
used, so no itch.io credit is owed. Original work — not a fork or port of
any existing roguelike; no library is vendored into the game.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Move with arrows / WASD / hjkl (+ diagonals), bump to strike, `1`–`4` for
the priced encounter choices, `e` eat, `.` wait, `?` help, `S` seed,
`N` new run. Same seed = same pass, same quest, same true clue
(try `?seed=42`).

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# copies game/ + screenshots/ to out/, writes out/dossier.json
```

Source is split by job: `game/src/regions.js` (the counted ledger),
`worldgen.js` (seeded pass, quest, clue), `combat.js` (intent + priced
choices), `return-journey.js` (the changed pass), `render.js` (ASCII map +
ledger panels), `shots.js` (screenshot scenes), `main.js` (turns).

MIT licensed. Built for make.fun — https://make.fun
