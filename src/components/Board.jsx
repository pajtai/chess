import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';

const PROMOTIONS = [['q', 'Queen', '♛'], ['r', 'Rook', '♜'], ['b', 'Bishop', '♝'], ['n', 'Knight', '♞']];
const tint = (colour) => ({ backgroundImage: `linear-gradient(${colour}, ${colour})` });
const DOT = { backgroundImage: 'radial-gradient(circle, var(--board-dot) 18%, transparent 20%)' };
const RING = { backgroundImage: 'radial-gradient(circle, transparent 62%, var(--board-dot) 64%)' };

/**
 * A board for one side. `onMove(uci)` returns true when the move is accepted.
 * Moves are made by dragging, or by clicking the piece and then its target.
 */
export default function Board({ fen, side, active, onMove, lastMove, wrongMove, hintSquare, arrows = [] }) {
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const game = useMemo(() => new Chess(fen), [fen]);
  const legal = useMemo(() => (active ? game.moves({ verbose: true }) : []), [game, active]);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [fen, active]);

  function attempt(from, to) {
    const options = legal.filter((m) => m.from === from && m.to === to);
    if (!options.length) return false;
    setSelected(null);
    if (options[0].promotion) {
      setPromotion({ from, to });
      return false;
    }
    return onMove(from + to);
  }

  function clickSquare({ square }) {
    if (!active) return;
    if (selected && legal.some((m) => m.from === selected && m.to === square)) attempt(selected, square);
    else setSelected(square !== selected && legal.some((m) => m.from === square) ? square : null);
  }

  const squareStyles = {};
  if (lastMove) for (const s of [lastMove.from, lastMove.to]) squareStyles[s] = tint('var(--board-last)');
  if (wrongMove) for (const s of [wrongMove.slice(0, 2), wrongMove.slice(2, 4)]) squareStyles[s] = tint('var(--board-wrong)');
  if (hintSquare) squareStyles[hintSquare] = tint('var(--board-hint)');
  if (selected) {
    squareStyles[selected] = tint('var(--board-hint)');
    for (const m of legal) if (m.from === selected) squareStyles[m.to] = m.captured ? RING : DOT;
  }
  if (game.isCheck()) {
    const king = game.findPiece({ type: 'k', color: game.turn() })[0];
    squareStyles[king] = { ...squareStyles[king], boxShadow: 'inset 0 0 0 3px var(--board-check)' };
  }

  return (
    <div className="board">
      <Chessboard
        options={{
          id: 'practice',
          position: fen,
          boardOrientation: side === 'w' ? 'white' : 'black',
          allowDragging: active,
          allowDragOffBoard: false,
          canDragPiece: ({ piece }) => active && piece.pieceType[0] === side,
          onPieceDrop: ({ sourceSquare, targetSquare }) => Boolean(targetSquare) && attempt(sourceSquare, targetSquare),
          onSquareClick: clickSquare,
          squareStyles,
          arrows: arrows.map((uci) => ({ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color: 'var(--board-arrow)' })),
          lightSquareStyle: { backgroundColor: 'var(--board-light)' },
          darkSquareStyle: { backgroundColor: 'var(--board-dark)' },
          lightSquareNotationStyle: { color: 'var(--board-label-on-light)' },
          darkSquareNotationStyle: { color: 'var(--board-label-on-dark)' },
          animationDurationInMs: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200,
        }}
      />
      {promotion && (
        <div className="promotion" role="dialog" aria-label="Promote to">
          <div>
            {PROMOTIONS.map(([id, name, glyph]) => (
              <button
                key={id}
                type="button"
                autoFocus={id === 'q'}
                aria-label={name}
                title={name}
                onClick={() => {
                  setPromotion(null);
                  onMove(promotion.from + promotion.to + id);
                }}
              >
                {glyph}{'︎'}
              </button>
            ))}
          </div>
          <button type="button" className="plain" onClick={() => setPromotion(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
