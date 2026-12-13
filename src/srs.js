// Leitner-style scheduling with two grades.
// A progress entry is { box, due, lapsed, reps, lapses }; a card without one is new.

/** Days until the next review after reaching box 1, 2, 3, … */
export const INTERVALS = [1, 3, 7, 16, 35, 75, 150];
export const MAX_BOX = INTERVALS.length;
/** A repeated card waits for this many other cards before it returns. */
export const REPEAT_GAP = 4;

/** Local midnight `days` from now, so "tomorrow" means tomorrow at any hour. */
export function dayStart(now, days = 0) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}

export function dayKey(now) {
  const d = new Date(now);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function grade(entry, gotIt, now) {
  const e = entry ?? { box: 0, due: 0, lapsed: false, reps: 0, lapses: 0 };
  if (!gotIt) {
    // Drop to half the box and see the card again this session.
    return { box: Math.floor(e.box / 2), due: now, lapsed: true, reps: e.reps + 1, lapses: e.lapses + 1 };
  }
  // Right after a miss, confirm tomorrow before lengthening the interval again.
  const box = e.lapsed ? Math.max(1, e.box) : Math.min(MAX_BOX, e.box + 1);
  const days = e.lapsed ? 1 : INTERVALS[box - 1];
  return { box, due: dayStart(now, days), lapsed: false, reps: e.reps + 1, lapses: e.lapses };
}

/** Days until the card returns if graded "got it" now. */
export const nextInterval = (entry, now) => Math.round((grade(entry, true, now).due - dayStart(now)) / 864e5);

export function stage(entry) {
  if (!entry) return 'new';
  if (entry.lapsed || entry.box <= 1) return 'learning';
  return entry.box < 5 ? 'known' : 'mastered';
}

/**
 * Order for new cards: beginner to expert. Within a level it rotates through the
 * categories, and within each category through its topics, for a varied session.
 */
export function learningOrder(cards) {
  const topicRank = new Map();
  const categoryRank = new Map();
  const next = (map, key) => {
    const n = map.get(key) ?? 0;
    map.set(key, n + 1);
    return n;
  };
  const categories = [...new Set(cards.map((c) => c.category))];
  return cards
    .map((card, i) => ({ card, i, round: next(topicRank, `${card.level}|${card.category}|${card.topic}`) }))
    .sort((a, b) => a.card.level - b.card.level || a.round - b.round || a.i - b.i)
    .map((x) => ({ ...x, turn: next(categoryRank, `${x.card.level}|${x.card.category}`) }))
    .sort((a, b) => a.card.level - b.card.level || a.turn - b.turn
      || categories.indexOf(a.card.category) - categories.indexOf(b.card.category))
    .map((x) => x.card);
}

/** Splits a deck (already in learning order) into what is available now. */
export function queues(deck, progress, now) {
  const repeats = [];
  const reviews = [];
  const fresh = [];
  for (const card of deck) {
    const e = progress[card.id];
    if (!e) fresh.push(card);
    else if (e.due <= now) (e.lapsed ? repeats : reviews).push(card);
  }
  repeats.sort((a, b) => progress[a.id].due - progress[b.id].due);
  return { repeats, reviews, fresh };
}

/**
 * Next card: repeats whose gap has passed, then due reviews (easiest level first),
 * then new cards within today's allowance, then any repeats still waiting.
 */
export function pickNext(deck, progress, { now, recent = [], newLeft = Infinity }) {
  const { repeats, reviews, fresh } = queues(deck, progress, now);
  const blocked = new Set(recent.slice(-REPEAT_GAP));
  return repeats.find((c) => !blocked.has(c.id))
    ?? reviews[0]
    ?? (newLeft > 0 ? fresh[0] : undefined)
    ?? repeats[0]
    ?? null;
}

/** Consecutive days with at least one review, counting back from today or yesterday. */
export function streak(log, now) {
  let offset = log[dayKey(now)] ? 0 : -1;
  let n = 0;
  while (log[dayKey(dayStart(now, offset))]) {
    n += 1;
    offset -= 1;
  }
  return n;
}
