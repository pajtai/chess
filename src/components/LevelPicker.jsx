import { LEVELS } from '../levels.js';
import LevelMark from './LevelMark.jsx';

export default function LevelPicker({ levels, onChange }) {
  const toggle = (id) => onChange(levels.includes(id) ? levels.filter((l) => l !== id) : [...levels, id].sort());
  return (
    <fieldset className="levels">
      <legend>Levels</legend>
      {LEVELS.map(({ id }) => (
        <label key={id}>
          <input type="checkbox" checked={levels.includes(id)} onChange={() => toggle(id)} />
          <LevelMark level={id} />
        </label>
      ))}
    </fieldset>
  );
}
