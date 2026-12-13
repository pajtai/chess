import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { CATEGORIES, compileLine, otherVariation, toUci } from '../cards.js';
import { nextInterval } from '../srs.js';
import Board from './Board.jsx';
import LevelMark from './LevelMark.jsx';
import MoveList from './MoveList.jsx';

const REPLY_MS = 550;
const REVEAL_MS = 900;
const WRONG_MS = 900;
const LETTERS = 'ABCD';

/** Stable shuffle, so the right answer moves around between reviews but not between renders. */
function shuffled(options, seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = options.map((text, i) => ({ text, correct: i === 0 }));
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ i;
    const j = (h >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const days = (n) => (n === 1 ? 'tomorrow' : `in ${n} days`);

/** One situation: play it or answer it, read the lesson, then grade yourself. */
export default function Card({ card, entry, onGrade }) {
  const isOpening = card.category === 'white' || card.category === 'black';
  const line = useMemo(() => compileLine(card), [card]);
  const options = useMemo(
    () => (card.kind === 'choice' ? shuffled(card.options, `${card.id}${entry?.reps ?? 0}`) : []),
    [card, entry?.reps],
  );

  const [ply, setPly] = useState(0);
  const [viewPly, setViewPly] = useState(null); // set while browsing a finished line
  const [guided, setGuided] = useState(isOpening && !entry); // first look at an opening: show arrows
  const [hint, setHint] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [clean, setClean] = useState(true); // no mistakes, hints or reveals so far
  const [wrong, setWrong] = useState(null);
  const [message, setMessage] = useState(null);
  const [otherMate, setOtherMate] = useState(null); // a mate that differs from the stored line
  const [picked, setPicked] = useState(null);

  const isChoice = card.kind === 'choice';
  const done = isChoice ? picked !== null : Boolean(otherMate) || ply >= line.length;
  const next = done ? null : line[ply];
  const myTurn = !isChoice && !done && !revealing && next.color === card.side;
  const played = otherMate ? [...line.slice(0, ply), otherMate] : line.slice(0, ply);
  const shown = viewPly ?? played.length;
  const last = played[shown - 1];

  // Play the opponent's replies, or every move once the answer is being shown.
  useEffect(() => {
    if (isChoice || done || myTurn) return undefined;
    const t = setTimeout(() => setPly((p) => p + 1), revealing ? REVEAL_MS : REPLY_MS);
    return () => clearTimeout(t);
  }, [isChoice, done, myTurn, revealing, ply]);

  useEffect(() => {
    if (!wrong) return undefined;
    const t = setTimeout(() => setWrong(null), WRONG_MS);
    return () => clearTimeout(t);
  }, [wrong]);

  function play(uci) {
    const advance = () => {
      setHint(0);
      setMessage(null);
      setWrong(null);
    };
    if (uci === next.uci) {
      advance();
      setPly(ply + 1);
      return true;
    }
    const game = new Chess(next.before);
    const m = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!isOpening && game.isCheckmate()) {
      advance();
      setOtherMate({ san: m.san, uci: toUci(m), from: m.from, to: m.to, color: m.color, before: m.before, after: m.after });
      return true;
    }
    setWrong(uci);
    if (card.alts?.[ply]?.includes(uci)) {
      setMessage(`${m.san} is a good move too. Look for the one this card teaches.`);
      return false;
    }
    const variation = isOpening && otherVariation(card, line.slice(0, ply).map((x) => x.uci), uci);
    if (variation) {
      setMessage(`${m.san} leads to a different line (${variation}). Stay with this one.`);
      return false;
    }
    setClean(false);
    setMessage(isOpening ? `${m.san} isn’t the move in this line. Try again.` : `${m.san} isn’t it. Try again.`);
    return false;
  }

  // Hidden themes get an extra first step that names the idea.
  const themeStep = card.hidden ? 1 : 0;
  function giveHint() {
    setClean(false);
    setMessage(null);
    setHint((h) => Math.min(h + 1, themeStep + 2));
  }
  function reveal() {
    setClean(false);
    setMessage(null);
    setHint(0);
    setRevealing(true);
  }
  function restart() {
    setPly(0);
    setViewPly(null);
    setGuided(false);
    setRevealing(false);
    setHint(0);
    setClean(true);
    setMessage(null);
    setOtherMate(null);
  }
  const pick = (i) => {
    setPicked(i);
    setClean(options[i].correct);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest?.('input, select, dialog')) return;
      const key = e.key.toLowerCase();
      if (done && key === 'g') onGrade(true);
      else if (done && key === 'r') onGrade(false);
      else if (done && key === 'arrowleft') setViewPly(Math.max(0, shown - 1));
      else if (done && key === 'arrowright') setViewPly(Math.min(played.length, shown + 1));
      else if (myTurn && key === 'h' && !guided) giveHint();
      else if (myTurn && key === 's') reveal();
      else if (isChoice && !done && LETTERS.toLowerCase().includes(key) && options[LETTERS.toLowerCase().indexOf(key)]) {
        pick(LETTERS.toLowerCase().indexOf(key));
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const bestUci = useMemo(() => (card.best ? toUci(new Chess(card.fen).move(card.best)) : null), [card]);
  const arrows = [];
  if (myTurn && (guided || hint === themeStep + 2)) arrows.push(next.uci);
  if (isChoice && done && bestUci) arrows.push(bestUci);

  const notes = played.slice(Math.max(0, shown - 2), shown).filter((m) => m.note);
  const category = CATEGORIES.find((c) => c.id === card.category).name;
  const showTopic = !card.hidden || done || hint >= 1;

  let verdict = null;
  if (done) {
    if (isChoice) verdict = clean ? 'Correct' : 'Not quite';
    else if (revealing) verdict = 'Here’s how it goes';
    else if (guided) verdict = 'That’s the line';
    else verdict = clean ? 'Solved' : 'Solved with help';
  }

  return (
    <article className="card" aria-label={card.name}>
      <Board
        fen={last ? last.after : card.fen}
        side={card.side}
        active={myTurn}
        onMove={play}
        lastMove={last}
        wrongMove={wrong}
        hintSquare={myTurn && hint === themeStep + 1 ? next.from : null}
        arrows={arrows}
      />

      <section className="panel" data-kind={card.kind}>
        <header>
          <p className="meta">
            <LevelMark level={card.level} />
            <span>{category}</span>
            {card.rating && <span>Rated {card.rating}</span>}
          </p>
          <h2>{isOpening ? card.topic : card.name}</h2>
          {isOpening && <p className="variation">{card.name}</p>}
          <p className="prompt">
            {guided && !done ? `New line. Follow the arrows with ${card.side === 'w' ? 'White' : 'Black'}; next time it’s from memory.` : card.prompt}
          </p>
          {showTopic && card.hidden && <p className="theme">Theme: {card.topic}</p>}
        </header>

        {isChoice && (
          <ol className="options">
            {options.map((o, i) => {
              const result = done && (o.correct ? 'correct' : i === picked ? 'incorrect' : 'other');
              return (
                <li key={o.text}>
                  <button type="button" disabled={done} data-result={result || undefined} onClick={() => pick(i)}>
                    <span className="letter" aria-hidden="true">{result === 'correct' ? '✓' : result === 'incorrect' ? '✕' : LETTERS[i]}</span>
                    <span>{o.text}</span>
                    {result && result !== 'other' && <span className="sr-only">({result})</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <div className="feedback" aria-live="polite">
          {message && <p className="message">{message}</p>}
          {notes.map((m) => <p key={m.before} className="note"><b>{m.san}</b> {m.note}</p>)}
          {done && (
            <div className="lesson">
              <div className="lesson-head">
                <h3>{verdict}</h3>
                {!isChoice && <button type="button" onClick={restart}>{guided ? 'Try from memory' : 'Play it again'}</button>}
              </div>
              <p>{card.why}</p>
              {card.url && <a href={card.url} target="_blank" rel="noreferrer">Analyse on Lichess</a>}
            </div>
          )}
        </div>

        {!isChoice && <MoveList moves={played} startFen={card.fen} current={shown} onSelect={done ? setViewPly : null} />}

        <footer>
          {!done && !isChoice && (
            <div className="actions">
              {!guided && <button type="button" onClick={giveHint} disabled={!myTurn || hint >= themeStep + 2}>Hint <kbd>H</kbd></button>}
              <button type="button" onClick={reveal} disabled={!myTurn}>{guided ? 'Play it for me' : 'Show answer'} <kbd>S</kbd></button>
            </div>
          )}
          {done && (
            <div className="grades">
              <button type="button" className="repeat" data-suggested={!clean || undefined} onClick={() => onGrade(false)}>
                <span>Repeat <kbd>R</kbd></span><small>later this session</small>
              </button>
              <button type="button" className="got" data-suggested={clean || undefined} onClick={() => onGrade(true)}>
                <span>Got it <kbd>G</kbd></span><small>{days(nextInterval(entry, Date.now()))}</small>
              </button>
            </div>
          )}
        </footer>
      </section>
    </article>
  );
}
