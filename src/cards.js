import { Chess, DEFAULT_POSITION } from 'chess.js';
import puzzles from './data/puzzles.json' with { type: 'json' };
import alts from './data/alts.json' with { type: 'json' };
import { WHITE_OPENINGS, BLACK_OPENINGS } from './data/openings.js';
import { ENDGAMES } from './data/endgames.js';
import { STRATEGY } from './data/strategy.js';
import { THEMES } from './data/themes.js';
import { levelForRating } from './levels.js';

export const CATEGORIES = [
  { id: 'white', name: 'Openings as White' },
  { id: 'black', name: 'Openings as Black' },
  { id: 'tactics', name: 'Tactics' },
  { id: 'endgames', name: 'Endgames & mate patterns' },
  { id: 'strategy', name: 'Strategy & positional play' },
  { id: 'mates', name: 'Moves to mate' },
];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sideToMove = (fen) => fen.split(' ')[1];
const other = (side) => (side === 'w' ? 'b' : 'w');
const colour = (side) => (side === 'w' ? 'White' : 'Black');

/** Splits "e4 {note} e5" into [{ san, note }]. */
function parseLine(text) {
  const moves = [];
  for (const [, note, san] of text.matchAll(/\{([^}]*)\}|(\S+)/g)) {
    if (san) moves.push({ san });
    else moves.at(-1).note = note;
  }
  return moves;
}

// Card ids key the saved progress, so keep them stable when editing content.

const opening = (category, side) => ([topic, level, name, line, why]) => ({
  id: `${category}:${slug(topic)}:${slug(name)}`,
  category, topic, level, name, side, why,
  kind: 'line',
  fen: DEFAULT_POSITION,
  source: parseLine(line),
  prompt: `Play ${colour(side)}’s moves in this line.`,
});

function puzzle(p) {
  const side = other(sideToMove(p.fen)); // the first move is the opponent's
  const mateIn = p.category === 'mates' ? p.topic : null;
  const isMate = mateIn || p.topic.endsWith('mate');
  return {
    id: `lichess:${p.id}`,
    category: p.category, topic: p.topic, level: levelForRating(p.rating), side,
    name: mateIn ?? `Find ${colour(side)}’s best move`,
    kind: 'line',
    fen: p.fen,
    source: p.moves.split(' ').map((uci) => ({ uci })),
    prompt: mateIn
      ? `${colour(side)} to play and mate in ${mateIn.at(-1)}.`
      : `${colour(side)} to play${isMate ? ' and force mate' : ' and win or save the game'}.`,
    hidden: !mateIn, // do not give the theme away up front
    why: THEMES[p.topic],
    rating: p.rating,
    url: `https://lichess.org/training/${p.id}`,
  };
}

const handwritten = (category) => (c) => {
  let fen = c.fen;
  if (!fen) {
    const game = new Chess();
    for (const { san } of parseLine(c.setup)) game.move(san);
    fen = game.fen();
  }
  const side = c.side ?? sideToMove(fen);
  return {
    ...c,
    id: `${category}:${c.id}`,
    category, fen, side,
    kind: c.q ? 'choice' : 'line',
    source: c.moves ? parseLine(c.moves) : [],
    prompt: c.q ?? c.prompt ?? `${colour(side)} to play. Find the right technique.`,
    alts: alts[`${category}:${c.id}`],
  };
};

export const CARDS = [
  ...WHITE_OPENINGS.map(opening('white', 'w')),
  ...BLACK_OPENINGS.map(opening('black', 'b')),
  ...ENDGAMES.map(handwritten('endgames')),
  ...STRATEGY.map(handwritten('strategy')),
  ...puzzles.map(puzzle),
];

export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export const toUci = (m) => m.from + m.to + (m.promotion ?? '');

/** Resolves a card's line into full moves. Throws if any move is illegal. */
export function compileLine(card) {
  const game = new Chess(card.fen);
  return card.source.map(({ san, uci, note }) => {
    const m = game.move(san ?? { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { san: m.san, uci: toUci(m), from: m.from, to: m.to, color: m.color, before: m.before, after: m.after, note };
  });
}

/** Topics per category, in deck order, with their card counts. */
export function topicsOf(category) {
  const counts = new Map();
  for (const c of CARDS) if (c.category === category) counts.set(c.topic, (counts.get(c.topic) ?? 0) + 1);
  return [...counts].map(([topic, count]) => ({ topic, count }));
}

/** Name of another opening card that shares `played` so far and continues with `uci`. */
export function otherVariation(card, played, uci) {
  if (card.category !== 'white' && card.category !== 'black') return null;
  const prefix = [...played, uci].join(' ');
  const match = CARDS.find((c) => c.category === card.category && c !== card
    && compileLine(c).slice(0, played.length + 1).map((m) => m.uci).join(' ') === prefix);
  return match ? `${match.topic}: ${match.name}` : null;
}
