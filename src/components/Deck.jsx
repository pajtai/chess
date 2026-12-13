import { CATEGORIES, topicsOf } from '../cards.js';
import { NEW_LIMITS, topicKey } from '../store.js';
import LevelPicker from './LevelPicker.jsx';

const TOPICS = CATEGORIES.map((c) => ({ ...c, topics: topicsOf(c.id) }));

export default function Deck({ store, deck, practise }) {
  const { state: { settings }, setSettings } = store;
  const { levels, categories, offTopics, newPerDay } = settings;

  function toggleCategory({ id, topics }, on) {
    // Switching a category on also brings back all its topics.
    const keys = topics.map((t) => topicKey(id, t.topic));
    setSettings({
      categories: on ? [...new Set([...categories, id])] : categories.filter((c) => c !== id),
      offTopics: on ? offTopics.filter((k) => !keys.includes(k)) : offTopics,
    });
  }

  function toggleTopic({ id, topics }, topic) {
    const keys = topics.map((t) => topicKey(id, t.topic));
    const key = topicKey(id, topic);
    if (!categories.includes(id)) {
      // Picking one topic of a switched-off category selects only that topic.
      setSettings({ categories: [...categories, id], offTopics: [...new Set([...offTopics, ...keys])].filter((k) => k !== key) });
      return;
    }
    const off = offTopics.includes(key) ? offTopics.filter((k) => k !== key) : [...offTopics, key];
    const allOff = keys.every((k) => off.includes(k));
    setSettings({
      categories: allOff ? categories.filter((c) => c !== id) : categories,
      offTopics: allOff ? off.filter((k) => !keys.includes(k)) : off,
    });
  }

  return (
    <div className="deck">
      <div className="deck-head">
        <div>
          <h2>{deck.length} {deck.length === 1 ? 'card' : 'cards'} in your deck</h2>
          <p>New cards run from beginner to expert within the levels and topics you choose.</p>
        </div>
        <button type="button" className="primary" onClick={practise} disabled={!deck.length}>Practise</button>
      </div>

      <div className="deck-options">
        <LevelPicker levels={levels} onChange={(next) => setSettings({ levels: next })} />
        <label className="limit">
          New cards per day
          <select
            value={newPerDay ?? 'none'}
            onChange={(e) => setSettings({ newPerDay: e.target.value === 'none' ? null : Number(e.target.value) })}
          >
            {NEW_LIMITS.map((n) => <option key={n ?? 'none'} value={n ?? 'none'}>{n ?? 'No limit'}</option>)}
          </select>
        </label>
      </div>

      <div className="categories">
        {TOPICS.map((c) => {
          const on = categories.includes(c.id);
          const onCount = on ? c.topics.filter((t) => !offTopics.includes(topicKey(c.id, t.topic))).length : 0;
          return (
            <fieldset key={c.id} className="category">
              <legend>
                <label>
                  <input
                    type="checkbox"
                    checked={onCount === c.topics.length}
                    ref={(el) => { if (el) el.indeterminate = onCount > 0 && onCount < c.topics.length; }}
                    onChange={(e) => toggleCategory(c, e.target.checked)}
                  />
                  {c.name}
                </label>
              </legend>
              <ul>
                {c.topics.map(({ topic, count }) => (
                  <li key={topic}>
                    <label>
                      <input
                        type="checkbox"
                        checked={on && !offTopics.includes(topicKey(c.id, topic))}
                        onChange={() => toggleTopic(c, topic)}
                      />
                      <span>{topic}</span>
                      <span className="count">{count}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
