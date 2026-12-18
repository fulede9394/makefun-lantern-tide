# Lantern Tide

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fulede9394/makefun-lantern-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fulede9394/makefun-lantern-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A trick-taking card duel against the harbour Keeper, built for the make.fun
best-card-game bounty (`best-card-game-20261218-0000`). Every hand is a
small wager: name your tricks before a card falls, then live with the call.

## How it plays

- Four harbour suits — Tide ≈, Lantern ◆, Reef ●, Gale ▲ — ranks 6 to Ace.
- Each hand deals 8 cards apiece and names a rotating trump suit.
- Before play you **call** how many of the 8 tricks you will take (3–6).
  Make the call for +6 bonus glow; miss it and the Keeper takes the bonus.
- Follow the led suit if you can; a trump card steals a trick you cannot follow.
- Face cards and tens carry **glow** (A=3, K/Q=2, J/10=1). Captured glow plus
  one point per trick is your hand score. First to 35 glow wins the match.
- The Keeper leads strength from its longest suit, wins cheaply when a trick
  carries glow, ducks worthless tricks, and spends trump only on rich ones —
  readable enough to bait and counter.

Mouse (click a glowing card) or keyboard (1–8). Static files, no network,
no build step: serve `game/` with any static server and open `index.html`.
`?seed=N` deals a reproducible match; `?shot=title|table|win|loss` stages the
screenshot states.

## Layout

- `game/index.html`, `game/style.css` — table, cards, overlay screens
- `game/src/deck.js` — suits, glow values, seeded shuffle
- `game/src/rules.js` — legal plays, trick winner, hand scoring
- `game/src/keeper.js` — the rival AI
- `game/src/render.js` — DOM rendering
- `game/src/audio.js` — synthesized WebAudio chimes
- `game/src/main.js` — match flow
- `main.ts` + `vendor/makefun-game.ts` — hands `game/` and `screenshots/` in
  and writes `dossier.json` (kit library, unchanged)
- `screenshots/` — title, table, win and loss renders of the real game
