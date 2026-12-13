import { useState } from 'react';
import { CARD_BY_ID } from '../cards.js';
import { dayKey, pickNext, queues } from '../srs.js';
import { EXTRA_NEW, newCardsLeft } from '../store.js';
import Card from './Card.jsx';
import LevelPicker from './LevelPicker.jsx';

export default function Practice({ store, deck, openDeck }) {
  const { state, review, addNewCards, setSettings } = store;
  const { progress, settings, log } = state;
  const now = Date.now();
  const [recent, setRecent] = useState([]);
  const [turn, setTurn] = useState(0);
  const [currentId, setCurrentId] = useState(null);

  const newLeft = newCardsLeft(state, now);
  const choose = () => pickNext(deck, progress, { now, recent, newLeft });

  // Stay on the current card until it is graded or leaves the selected deck.
  let card = CARD_BY_ID.get(currentId);
  if (!card || !deck.includes(card)) card = choose();
  if ((card?.id ?? null) !== currentId) setCurrentId(card?.id ?? null);

  const { repeats, reviews, fresh } = queues(deck, progress, now);
  const today = log[dayKey(now)];

  function onGrade(gotIt) {
    review(card.id, gotIt, Date.now());
    setRecent((r) => [...r, card.id].slice(-10));
    setCurrentId(null);
    setTurn((t) => t + 1);
  }

  return (
    <div className="practice">
      <div className="session">
        <LevelPicker levels={settings.levels} onChange={(levels) => setSettings({ levels })} />
        <dl className="counts">
          <div><dt>New</dt><dd>{Math.min(fresh.length, newLeft)}</dd></div>
          <div><dt>Repeat</dt><dd>{repeats.length}</dd></div>
          <div><dt>Review</dt><dd>{reviews.length}</dd></div>
          <div><dt>Done today</dt><dd>{(today?.got ?? 0) + (today?.repeat ?? 0)}</dd></div>
        </dl>
      </div>

      {card && <Card key={`${card.id}:${turn}`} card={card} entry={progress[card.id]} onGrade={onGrade} />}

      {!card && deck.length === 0 && (
        <div className="empty">
          <h2>No cards selected</h2>
          <p>Turn on at least one level above, or choose topics in your deck.</p>
          <button type="button" className="primary" onClick={openDeck}>Open deck</button>
        </div>
      )}
      {!card && deck.length > 0 && (
        <div className="empty">
          <h2>Done for today</h2>
          {fresh.length > 0 ? (
            <>
              <p>You’ve reached today’s limit for new cards. Reviews come back when they’re due.</p>
              <button type="button" className="primary" onClick={() => addNewCards(Date.now())}>
                Learn {Math.min(EXTRA_NEW, fresh.length)} more
              </button>
            </>
          ) : (
            <p>You’ve seen every card in this deck. Come back when the next review is due, or add a level.</p>
          )}
        </div>
      )}
    </div>
  );
}
