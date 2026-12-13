import { describe, expect, it } from 'vitest';
import { CARDS } from './cards.js';
import { dayKey, dayStart, grade, learningOrder, nextInterval, pickNext, stage, streak } from './srs.js';

const now = new Date(2026, 4, 10, 15, 30).getTime();
const at = (days) => dayStart(now, days);

describe('grade', () => {
  it('lengthens the interval with every "got it"', () => {
    let e;
    const days = [];
    for (let i = 0; i < 9; i++) {
      days.push(nextInterval(e, now));
      e = grade(e, true, now);
    }
    expect(days).toEqual([1, 3, 7, 16, 35, 75, 150, 150, 150]);
    expect(stage(e)).toBe('mastered');
  });

  it('brings a repeated card back now, then tomorrow', () => {
    const missed = grade({ box: 6, due: now, lapsed: false, reps: 6, lapses: 0 }, false, now);
    expect(missed).toMatchObject({ box: 3, due: now, lapsed: true, lapses: 1 });
    const again = grade(missed, true, now);
    expect(again).toMatchObject({ box: 3, due: at(1), lapsed: false });
    expect(nextInterval(again, now)).toBe(16);
  });
});

describe('pickNext', () => {
  const deck = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, level: i + 1 }));
  it('prefers due reviews over new cards', () => {
    expect(pickNext(deck, { c: { box: 1, due: now - 1 } }, { now }).id).toBe('c');
  });
  it('holds a repeat back until other cards have been shown', () => {
    const progress = { a: { box: 0, due: now, lapsed: true } };
    expect(pickNext(deck, progress, { now, recent: ['a'] }).id).toBe('b');
    expect(pickNext(deck, progress, { now, recent: ['a', 'x', 'y', 'z', 'w'] }).id).toBe('a');
    expect(pickNext([deck[0]], progress, { now, recent: ['a'] }).id).toBe('a');
  });
  it('stops at the daily limit for new cards', () => {
    expect(pickNext(deck, {}, { now, newLeft: 0 })).toBe(null);
  });
});

describe('learningOrder', () => {
  const order = learningOrder(CARDS);
  it('never goes back to an easier level', () => {
    expect(order.length).toBe(CARDS.length);
    for (let i = 1; i < order.length; i++) expect(order[i].level).toBeGreaterThanOrEqual(order[i - 1].level);
  });
  it('starts with one card from each category', () => {
    expect(new Set(order.slice(0, 6).map((c) => c.category)).size).toBe(6);
  });
});

it('streak counts back from today or yesterday', () => {
  const log = { [dayKey(at(-1))]: {}, [dayKey(at(-2))]: {}, [dayKey(at(-4))]: {} };
  expect(streak(log, now)).toBe(2);
  expect(streak({ ...log, [dayKey(now)]: {} }, now)).toBe(3);
  expect(streak({}, now)).toBe(0);
});
