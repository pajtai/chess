# Architecture

Vite + React, no backend. `chess.js` handles rules and `react-chessboard` draws the board.

| File | Role |
| --- | --- |
| `src/cards.js` | Builds the deck from `src/data/` and compiles card lines into legal moves |
| `src/srs.js` | Scheduling: grading, due queues, card order, streak (pure functions) |
| `src/store.js` | React state saved to local storage under `chess-cards/v1` |
| `src/components/Card.jsx` | Playing, hints, feedback and grading for one card |
| `src/components/Practice.jsx` | Picks the next card, shows today's counts |
| `src/components/Deck.jsx` | Level, category and topic selection, daily limit for new cards |
| `src/components/Progress.jsx` | Progress tracker and reset |

## Scheduling

Cards move through boxes with intervals of 1, 3, 7, 16, 35, 75 and 150 days.

- **Got it**: up one box.
- **Repeat**: down to half the box, and the card returns after about 4 other cards. The next "Got it" brings it back tomorrow; after that its interval grows again.

Order in a session: repeats whose gap has passed, due reviews (easiest level first), then new cards. New cards go from beginner to expert and rotate through categories and topics within a level. The daily limit (default 20) applies only to new cards.

Progress stages: *learning* (box 0–1 or just missed), *known* (box 2–4), *mastered* (box 5+).
