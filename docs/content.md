# Card content

771 cards in six categories. Levels: 1 Beginner, 2 Novice, 3 Intermediate, 4 Advanced, 5 Expert.

| Content | Source |
| --- | --- |
| Openings as White and Black | `src/data/openings.js`, hand-written |
| Endgame theory | `src/data/endgames.js`, hand-written |
| Strategy | `src/data/strategy.js`, hand-written |
| Tactics, mate patterns, practical endgames, mate in 1–5 | `src/data/puzzles.json`, from the [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0) |

Puzzle levels come from Lichess ratings: under 1100, 1400, 1750, 2100, and above (`src/levels.js`).

## Adding cards

Add an entry to the matching data file; its header comment describes the format. Then run `npm test`, which checks that every line is legal. Card ids (from the opening and variation names, or the `id` field) key saved progress, so renaming one resets that card.

## Checking hand-written cards

`scripts/verify-content.mjs` checks them with Stockfish and the Lichess tablebase, and regenerates `src/data/alts.json`, the list of moves that are also good. Run it after changing endgame or strategy lines. It takes about 10 minutes; usage is at the top of the file. Pass an id prefix to check only some cards (this does not rewrite `alts.json`).

## Rebuilding the puzzles

Decompress `lichess_db_puzzle.csv.zst`, then:

```sh
node scripts/build-puzzles.mjs path/to/lichess_db_puzzle.csv
```

A partial file works. A different input picks different puzzles, and progress on the dropped ones is lost.
