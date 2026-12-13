import { LEVELS } from '../levels.js';

// Pawn to queen: the stronger the piece, the harder the card.
// U+FE0E keeps the glyphs from turning into emoji.
const GLYPHS = ['♟', '♞', '♝', '♜', '♛'];

export default function LevelMark({ level }) {
  return (
    <span className="level">
      <span className="glyph" aria-hidden="true">{GLYPHS[level - 1]}{'︎'}</span>
      {LEVELS[level - 1].name}
    </span>
  );
}
