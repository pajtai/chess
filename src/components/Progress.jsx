import { useRef, useState } from 'react';
import { CARDS, CATEGORIES } from '../cards.js';
import { LEVELS } from '../levels.js';
import { dayKey, dayStart, stage, streak } from '../srs.js';
import Columns from './Columns.jsx';
import LevelMark from './LevelMark.jsx';

const STAGES = [
  ['mastered', 'Mastered', 'reviews 35+ days apart'],
  ['known', 'Known', 'reviews 3 to 16 days apart'],
  ['learning', 'Learning', 'seen once or recently missed'],
];

function tally(cards, progress) {
  const n = { new: 0, learning: 0, known: 0, mastered: 0, total: cards.length };
  for (const c of cards) n[stage(progress[c.id])] += 1;
  return n;
}

function Breakdown({ title, rows }) {
  return (
    <table className="breakdown">
      <thead>
        <tr>
          <th scope="col">{title}</th>
          <th scope="col" className="bar-col"><span className="sr-only">Share of cards</span></th>
          {STAGES.map(([id, name]) => <th key={id} scope="col" className="num">{name}</th>)}
          <th scope="col" className="num">Unseen</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, label, n }) => (
          <tr key={key}>
            <th scope="row">{label}</th>
            <td className="bar-col">
              <div className="segments" aria-hidden="true">
                {STAGES.map(([id, name]) => n[id] > 0 && (
                  <span key={id} className={id} style={{ flexGrow: n[id] }} title={`${name}: ${n[id]} of ${n.total}`} />
                ))}
                {n.new > 0 && <span className="unseen" style={{ flexGrow: n.new }} title={`Unseen: ${n.new} of ${n.total}`} />}
              </div>
            </td>
            {STAGES.map(([id]) => <td key={id} className="num">{n[id]}</td>)}
            <td className="num">{n.new}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const dayLabel = (t, options) => new Date(t).toLocaleDateString(undefined, options);

export default function Progress({ store }) {
  const { state: { progress, log }, reset } = store;
  const [scope, setScope] = useState('');
  const dialog = useRef(null);
  const now = Date.now();
  const total = tally(CARDS, progress);
  const days = streak(log, now);

  const history = Array.from({ length: 14 }, (_, i) => {
    const t = dayStart(now, i - 13);
    const d = log[dayKey(t)] ?? { got: 0, repeat: 0 };
    return {
      key: dayKey(t), value: d.got + d.repeat,
      label: i === 13 ? 'Today' : dayLabel(t, { day: 'numeric' }),
      detail: `${dayLabel(t, { weekday: 'short', month: 'short', day: 'numeric' })}: ${d.got} got it, ${d.repeat} repeat`,
    };
  });
  const due = CARDS.map((c) => progress[c.id]?.due).filter((d) => d !== undefined);
  const forecast = Array.from({ length: 7 }, (_, i) => {
    const from = i === 0 ? -Infinity : dayStart(now, i);
    const value = due.filter((d) => d >= from && d < dayStart(now, i + 1)).length;
    const t = dayStart(now, i);
    return {
      key: dayKey(t), value,
      label: i === 0 ? 'Today' : dayLabel(t, { weekday: 'short' }),
      detail: `${dayLabel(t, { weekday: 'short', month: 'short', day: 'numeric' })}: ${value} due`,
    };
  });

  const scopeName = CATEGORIES.find((c) => c.id === scope)?.name;
  const affected = scope ? CARDS.filter((c) => c.category === scope && progress[c.id]).length : total.total - total.new;

  return (
    <div className="progress">
      <dl className="tiles">
        <div><dt>Cards seen</dt><dd>{total.total - total.new} <small>of {total.total}</small></dd></div>
        <div><dt>Known or mastered</dt><dd>{total.known + total.mastered}</dd></div>
        <div><dt>Due today</dt><dd>{forecast[0].value}</dd></div>
        <div><dt>Streak</dt><dd>{days} <small>{days === 1 ? 'day' : 'days'}</small></dd></div>
      </dl>

      <section>
        <ul className="legend">
          {STAGES.map(([id, name, what]) => <li key={id}><span className={`swatch ${id}`} />{name}<small>{what}</small></li>)}
          <li><span className="swatch unseen" />Unseen</li>
        </ul>
        <Breakdown
          title="Level"
          rows={LEVELS.map((l) => ({ key: l.id, label: <LevelMark level={l.id} />, n: tally(CARDS.filter((c) => c.level === l.id), progress) }))}
        />
        <Breakdown
          title="Category"
          rows={CATEGORIES.map((c) => ({ key: c.id, label: c.name, n: tally(CARDS.filter((x) => x.category === c.id), progress) }))}
        />
      </section>

      <div className="charts">
        <Columns title="Reviews, last 14 days" data={history} empty="Your daily reviews will show up here." />
        <Columns title="Due over the next 7 days" data={forecast} empty="Nothing scheduled yet. Grade a card to start." />
      </div>

      <section className="reset">
        <h2>Reset progress</h2>
        <p>Cards go back to unseen. Your level and topic choices stay as they are.</p>
        <div className="actions">
          <label>
            <span className="sr-only">What to reset</span>
            <select value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="">All progress and history</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <button type="button" className="danger" disabled={affected === 0} onClick={() => dialog.current.showModal()}>Reset…</button>
        </div>
      </section>

      <dialog ref={dialog} aria-labelledby="reset-title">
        <h2 id="reset-title">Reset {scopeName ?? 'all progress'}?</h2>
        <p>
          {affected === 1 ? 'One card goes' : `${affected} cards go`} back to unseen
          {scope ? '.' : ', and your streak and review history are cleared.'} This can’t be undone.
        </p>
        <div className="actions">
          <button type="button" autoFocus onClick={() => dialog.current.close()}>Keep progress</button>
          <button
            type="button"
            className="danger"
            onClick={() => {
              reset(scope || undefined);
              dialog.current.close();
            }}
          >
            Reset
          </button>
        </div>
      </dialog>
    </div>
  );
}
