import { describe, expect, it } from 'vitest';
import { Chess, validateFen } from 'chess.js';
import { CARDS, CATEGORIES, compileLine, otherVariation } from './cards.js';

describe('cards', () => {
  it('have unique ids, a level, a valid position and an explanation', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    for (const c of CARDS) {
      expect(c.level, c.id).toBeGreaterThanOrEqual(1);
      expect(c.level, c.id).toBeLessThanOrEqual(5);
      expect(validateFen(c.fen).ok, c.id).toBe(true);
      expect(c.why, c.id).toBeTruthy();
      expect(CATEGORIES.some((k) => k.id === c.category), c.id).toBe(true);
    }
  });

  it('cover every category at beginner level', () => {
    for (const k of CATEGORIES) expect(CARDS.some((c) => c.category === k.id && c.level === 1), k.id).toBe(true);
  });

  it('have only legal moves, with at least one for the solver', () => {
    for (const c of CARDS.filter((x) => x.kind === 'line')) {
      let moves;
      expect(() => { moves = compileLine(c); }, c.id).not.toThrow();
      expect(moves.some((m) => m.color === c.side), c.id).toBe(true);
    }
  });

  it('mate puzzles end in mate after the stated number of moves', () => {
    for (const c of CARDS.filter((x) => x.category === 'mates')) {
      const moves = compileLine(c);
      expect(new Chess(moves.at(-1).after).isCheckmate(), c.id).toBe(true);
      expect(moves.filter((m) => m.color === c.side).length, c.id).toBe(Number(c.topic.at(-1)));
    }
  });

  it('choice cards have distinct options and legal best moves', () => {
    for (const c of CARDS.filter((x) => x.kind === 'choice')) {
      expect(new Set(c.options).size, c.id).toBe(c.options.length);
      if (c.best) expect(() => new Chess(c.fen).move(c.best), c.id).not.toThrow();
    }
  });

  it('every opening has several variations across the repertoire', () => {
    for (const k of ['white', 'black']) expect(CARDS.filter((c) => c.category === k).length).toBeGreaterThan(25);
  });

  it('recognises a move that belongs to another variation', () => {
    const evans = CARDS.find((c) => c.name === 'Evans Gambit');
    expect(otherVariation(evans, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'], 'c2c3')).toMatch(/Giuoco|Centre/);
    expect(otherVariation(evans, [], 'a2a3')).toBe(null);
  });
});
