# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ninahamdah/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ninahamdah/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**LANTERN TIDE FISHING — 42 Named Fish · 9 Tide Pools · 3 Leviathan Bosses**

A floating night-market fishing game for make.fun's "Make the best fishing
game" bounty. Fish from the festival boat Nine Bells under paper-lantern
strings: cast, hook on the flash, reel against the surge, fill today's
ledger, and sell the bucket at the market stalls before 23:00.

- Frame 1 is a live crisis: OLD BELLBACK, 44.6 kg, worth 3,920 coins,
  surging against 71% line tension — release or the line snaps
- Lane rule, bannered on top of every frame: release through every surge
  to light a lantern — each lit lantern raises the price x1.10 (max 5),
  then reel the dive at x1.8 pull; snap the line and they all go dark,
  paying 0. The counted plan is in the frame: 2,400c × 1.174 size × 1.15
  storm lantern × 1.21 lit×2 = 3,920c banked if landed, 0c if snapped
- 42 named fish with rarity, weight and market price; 9 tide pools from
  Ember Lantern Dock (2 m) to The Ninth Bell Deep (44 m)
- 3 leviathan bosses: Old Bellback, The Lantern Eater, Mother of Nine Bells
- Footer counts, synced to `game/src/data.js`: 42 species · 3 bosses ·
  9 pools · 6 shop items · 3 days
- Today's ledger + market prices panel, floating night-market shop
  (rods, glowworm bait, storm lantern, silksteel line, boat deck)
- Day targets, 42-fish collection, dusk festival scene: market stalls,
  lantern strings, pagoda, cat, treasure chest on the bed

## Play

```sh
node serve.ts
# then open http://localhost:8080
```

SPACE / mouse: cast (hold to charge), hook, reel (hold; release on the
surge). Keys 1–9 tide pools, M map, B market shop, L ledger, P pause.
Plain static files, no build step, no network requests. `main.ts` hands the
entry in: it copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library.
