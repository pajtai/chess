import { useState } from 'react';

/** A small single-series column chart. Hover or focus a column for its details. */
export default function Columns({ title, data, empty }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...data.map((d) => d.value));
  const peak = data.findIndex((d) => d.value === max);
  return (
    <figure className="columns">
      <figcaption>
        <span>{title}</span>
        <output>{active !== null ? data[active].detail : ''}</output>
      </figcaption>
      {max === 0 ? <p className="chart-empty">{empty}</p> : (
        <ol onMouseLeave={() => setActive(null)}>
          {data.map((d, i) => (
            <li
              key={d.key}
              tabIndex={0}
              aria-label={d.detail}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <span className="plot">
                {i === peak && <b>{d.value}</b>}
                <span className="column" style={{ height: `${(d.value / max) * 100}%` }} />
              </span>
              <span className="tick">{d.label}</span>
            </li>
          ))}
        </ol>
      )}
    </figure>
  );
}
