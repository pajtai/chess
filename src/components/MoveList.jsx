import { useEffect, useRef } from 'react';

/** The moves played so far, laid out like a score sheet. */
export default function MoveList({ moves, startFen, current, onSelect }) {
  const box = useRef(null);
  useEffect(() => {
    // Keep the current move in view without scrolling the page.
    const el = box.current?.querySelector('[aria-current]');
    if (el) box.current.scrollTop = el.offsetTop - box.current.clientHeight / 2;
  }, [current]);

  if (!moves.length) return null;
  const [, turn, , , , number] = startFen.split(' ');
  const offset = turn === 'b' ? 1 : 0;
  const cells = [...Array(offset).fill(null), ...moves.map((m, i) => ({ ...m, ply: i + 1 }))];
  const rows = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(cells.slice(i, i + 2));

  const cell = (m) => m && (
    <button
      type="button"
      disabled={!onSelect}
      aria-current={m.ply === current ? 'step' : undefined}
      onClick={() => onSelect(m.ply)}
    >
      {m.san}
    </button>
  );

  return (
    <div className="moves" ref={box}>
      <table className="scoresheet">
        <thead><tr><th scope="col">No.</th><th scope="col">White</th><th scope="col">Black</th></tr></thead>
        <tbody>
          {rows.map(([white, black], i) => (
            <tr key={i}>
              <th scope="row">{Number(number) + i}</th>
              <td>{white ? cell(white) : '…'}</td>
              <td>{cell(black)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
