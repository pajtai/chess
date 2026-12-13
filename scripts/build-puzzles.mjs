// Curates src/data/puzzles.json from the Lichess puzzle database (CC0).
// Usage: node scripts/build-puzzles.mjs <path to decompressed lichess_db_puzzle.csv>
// A partial CSV is fine. Selection is deterministic for a given input.
import fs from 'node:fs';
import { levelForRating } from '../src/levels.js';

const csv = process.argv[2];
if (!csv) throw new Error('Pass the path to lichess_db_puzzle.csv');

const spread = (n) => [n, n, n, n, n]; // cards per level, beginner → expert

// [category, topic, required themes (any), cards per level, excluded themes]
// Rare themes come first so they get first pick of the puzzles.
const plan = [
  ['endgames', 'Smothered mate', ['smotheredMate'], [3, 3, 3, 1, 1]],
  ['endgames', 'Anastasia’s mate', ['anastasiaMate'], [2, 3, 2, 1, 0]],
  ['endgames', 'Arabian mate', ['arabianMate'], [2, 3, 2, 1, 1]],
  ['endgames', 'Boden’s mate', ['bodenMate'], [2, 2, 2, 2, 0]],
  ['endgames', 'Hook mate', ['hookMate'], [2, 3, 2, 1, 1]],
  ['endgames', 'Opera mate', ['operaMate'], [2, 3, 2, 1, 0]],
  ['endgames', 'Dovetail mate', ['dovetailMate'], [2, 2, 2, 1, 0]],
  ['endgames', 'Epaulette mate', ['epauletteMate'], [2, 3, 2, 1, 0]],
  ['endgames', 'Pillsbury’s mate', ['pillsburysMate'], [1, 3, 3, 1, 1]],
  ['endgames', 'Morphy’s mate', ['morphysMate'], [1, 2, 3, 1, 1]],
  ['endgames', 'Back-rank mate', ['backRankMate'], [4, 4, 3, 2, 1]],
  ['tactics', 'Double & discovered check', ['doubleCheck', 'discoveredCheck'], spread(3), ['mate']],
  ['tactics', 'X-ray attack', ['xRayAttack'], [2, 3, 3, 2, 1], ['mate']],
  ['tactics', 'Interference', ['interference'], [1, 2, 3, 3, 2], ['mate']],
  ['tactics', 'Zwischenzug', ['intermezzo'], [1, 3, 3, 3, 2], ['mate']],
  ['tactics', 'Clearance', ['clearance'], [1, 2, 3, 3, 2], ['mate']],
  ['tactics', 'Trapped piece', ['trappedPiece'], [1, 4, 4, 4, 3], ['mate']],
  ['tactics', 'Removing the defender', ['capturingDefender'], [2, 4, 4, 4, 2], ['mate']],
  ['tactics', 'Hanging piece', ['hangingPiece'], [8, 5, 2, 1, 0], ['mate']],
  ['tactics', 'Skewer', ['skewer'], [5, 5, 4, 3, 2], ['mate']],
  ['tactics', 'Pin', ['pin'], [5, 5, 4, 4, 3], ['mate']],
  ['tactics', 'Fork', ['fork'], [8, 6, 5, 4, 3], ['mate']],
  ['tactics', 'Discovered attack', ['discoveredAttack'], [4, 5, 4, 4, 3], ['mate']],
  ['tactics', 'Deflection', ['deflection'], [3, 4, 4, 4, 3], ['mate']],
  ['tactics', 'Attraction', ['attraction'], [2, 3, 4, 4, 3], ['mate']],
  ['tactics', 'Sacrifice', ['sacrifice'], [2, 3, 4, 4, 4], ['mate']],
  ['tactics', 'Quiet move', ['quietMove'], [0, 1, 3, 4, 4], ['mate']],
  ['tactics', 'Defensive move', ['defensiveMove'], [1, 2, 4, 4, 3], ['mate']],
  ['endgames', 'Promotion & passed pawns', ['promotion'], [3, 4, 3, 2, 2], ['mate', 'middlegame']],
  ['endgames', 'Pawn endgame', ['pawnEndgame'], [4, 5, 5, 4, 3], ['mate']],
  ['endgames', 'Rook endgame', ['rookEndgame'], [4, 5, 5, 4, 3], ['mate']],
  ['endgames', 'Queen endgame', ['queenEndgame'], [2, 3, 3, 3, 2], ['mate']],
  ['endgames', 'Bishop endgame', ['bishopEndgame'], [2, 3, 3, 3, 2], ['mate']],
  ['endgames', 'Knight endgame', ['knightEndgame'], [2, 3, 3, 3, 2], ['mate']],
  ['mates', 'Mate in 1', ['mateIn1'], [24, 10, 4, 2, 0]],
  ['mates', 'Mate in 2', ['mateIn2'], [10, 14, 10, 6, 4]],
  ['mates', 'Mate in 3', ['mateIn3'], [3, 8, 12, 10, 6]],
  ['mates', 'Mate in 4', ['mateIn4'], [0, 3, 6, 8, 6]],
  ['mates', 'Mate in 5', ['mateIn5'], [0, 1, 3, 5, 6]],
];

const maxPlies = [4, 6, 8, 10, 14]; // longest solution (incl. lead-in) per level
const pool = [[], [], [], [], []];
for (const line of fs.readFileSync(csv, 'utf8').split('\n')) {
  const [id, fen, moves, rating, rd, popularity, plays, themes] = line.split(',');
  if (!(+popularity >= 93) || +plays < 2000 || +rd > 90) continue;
  pool[levelForRating(+rating) - 1].push({
    id, fen, moves, rating: +rating, score: +popularity, plays: +plays, themes: themes.split(' '),
  });
}
// Cleanest illustrations first: few themes, then popularity, then plays.
for (const p of pool) {
  p.sort((a, b) => a.themes.length - b.themes.length || b.score - a.score || b.plays - a.plays || (a.id < b.id ? -1 : 1));
}

const used = new Set();
const out = [];
for (const [category, topic, themes, counts, exclude = []] of plan) {
  counts.forEach((count, i) => {
    const limit = /Mate in/.test(topic) ? 99 : maxPlies[i];
    const picks = pool[i].filter((p) => !used.has(p.id)
      && p.themes.some((t) => themes.includes(t))
      && !p.themes.some((t) => exclude.includes(t))
      // Lichess tags "mateIn5" as five or more, so check the exact length.
      && (category !== 'mates' || p.moves.split(' ').length === 2 * Number(topic.at(-1)))
      && p.moves.split(' ').length <= limit).slice(0, count);
    if (picks.length < count) console.warn(`short: ${topic} level ${i + 1}: ${picks.length}/${count}`);
    for (const p of picks) {
      used.add(p.id);
      out.push({ id: p.id, category, topic, rating: p.rating, fen: p.fen, moves: p.moves });
    }
  });
}
fs.writeFileSync(new URL('../src/data/puzzles.json', import.meta.url), `[\n${out.map((p) => JSON.stringify(p)).join(',\n')}\n]\n`);
console.log(`${out.length} puzzles`);
