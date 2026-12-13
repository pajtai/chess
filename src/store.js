import { useCallback, useEffect, useState } from 'react';
import { CARDS, CARD_BY_ID, CATEGORIES } from './cards.js';
import { LEVELS } from './levels.js';
import { dayKey, grade, learningOrder } from './srs.js';

const KEY = 'chess-cards/v1';
const ORDERED = learningOrder(CARDS);
export const NEW_LIMITS = [10, 20, 40, null]; // null = no limit
export const EXTRA_NEW = 10;

const defaults = () => ({
  progress: {}, // card id → scheduling entry
  log: {}, // day → { got, repeat, fresh, extra }
  settings: {
    levels: LEVELS.map((l) => l.id),
    categories: CATEGORIES.map((c) => c.id),
    offTopics: [], // "category|topic" keys the user switched off
    newPerDay: 20,
  },
});

function parse(raw) {
  const base = defaults();
  try {
    const saved = JSON.parse(raw) ?? {};
    return {
      progress: saved.progress ?? base.progress,
      log: saved.log ?? base.log,
      settings: { ...base.settings, ...saved.settings },
    };
  } catch {
    return base;
  }
}

function read() {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return defaults(); // storage is blocked
  }
}

export const topicKey = (category, topic) => `${category}|${topic}`;

export function activeDeck({ levels, categories, offTopics }) {
  return ORDERED.filter((c) => levels.includes(c.level)
    && categories.includes(c.category)
    && !offTopics.includes(topicKey(c.category, c.topic)));
}

export function newCardsLeft({ settings, log }, now) {
  if (settings.newPerDay === null) return Infinity;
  const today = log[dayKey(now)];
  return Math.max(0, settings.newPerDay + (today?.extra ?? 0) - (today?.fresh ?? 0));
}

const EMPTY_DAY = { got: 0, repeat: 0, fresh: 0, extra: 0 };
const bump = (log, now, change) => {
  const key = dayKey(now);
  const day = { ...EMPTY_DAY, ...log[key] };
  for (const [k, n] of Object.entries(change)) day[k] += n;
  return { ...log, [key]: day };
};

export function useStore() {
  const [state, setState] = useState(read);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      const json = JSON.stringify(state);
      if (localStorage.getItem(KEY) !== json) localStorage.setItem(KEY, json);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [state]);

  // Follow changes made in another tab.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY || e.key === null) setState(read());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const review = useCallback((id, gotIt, now) => setState((s) => ({
    ...s,
    progress: { ...s.progress, [id]: grade(s.progress[id], gotIt, now) },
    log: bump(s.log, now, { [gotIt ? 'got' : 'repeat']: 1, fresh: s.progress[id] ? 0 : 1 }),
  })), []);

  const addNewCards = useCallback((now) => setState((s) => ({
    ...s, log: bump(s.log, now, { extra: EXTRA_NEW }),
  })), []);

  const setSettings = useCallback((change) => setState((s) => ({
    ...s, settings: { ...s.settings, ...change },
  })), []);

  /** Forgets everything, or only the cards of one category. Deck settings stay. */
  const reset = useCallback((category) => setState((s) => ({
    ...s,
    progress: category
      ? Object.fromEntries(Object.entries(s.progress).filter(([id]) => CARD_BY_ID.get(id)?.category !== category))
      : {},
    log: category ? s.log : {},
  })), []);

  return { state, saveFailed, review, addNewCards, setSettings, reset };
}
