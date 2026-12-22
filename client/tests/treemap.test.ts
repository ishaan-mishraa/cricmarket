import { describe, expect, it } from 'vitest';
import { priceChange, splitName, withPrevious } from '../lib/players';
import { squarify } from '../lib/treemap';
import type { PlayerRow } from '../types';

describe('squarify', () => {
  const values = [28, 24, 19.75, 15.25, 15, 14, 9, 7.2, 6.4, 3, 0.3, 0.3, 0.3];
  const boxes = squarify(values, (v) => v, { x: 0, y: 0, w: 1200, h: 640 });
  const total = values.reduce((a, b) => a + b, 0);

  it('gives every item an area in proportion to its value', () => {
    expect(boxes).toHaveLength(values.length);
    for (const box of boxes) expect(box.w * box.h).toBeCloseTo((box.item / total) * 1200 * 640, 6);
  });

  it('keeps every box inside the space and stops boxes overlapping', () => {
    for (const a of boxes) {
      expect(a.x).toBeGreaterThanOrEqual(-1e-9);
      expect(a.y).toBeGreaterThanOrEqual(-1e-9);
      expect(a.x + a.w).toBeLessThanOrEqual(1200 + 1e-6);
      expect(a.y + a.h).toBeLessThanOrEqual(640 + 1e-6);
      for (const b of boxes) {
        if (a === b) continue;
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(overlapX <= 1e-6 || overlapY <= 1e-6).toBe(true);
      }
    }
  });

  it('keeps the biggest boxes close to square', () => {
    const big = boxes.filter((box) => box.item >= 14);
    for (const box of big) expect(Math.max(box.w / box.h, box.h / box.w)).toBeLessThan(2.5);
  });

  it('leaves out items without a value and handles empty input', () => {
    expect(squarify([0, -1, 5], (v) => v, { x: 0, y: 0, w: 10, h: 10 })).toHaveLength(1);
    expect(squarify([], (v: number) => v, { x: 0, y: 0, w: 10, h: 10 })).toEqual([]);
  });
});

const row = (slug: string, price: number | null): PlayerRow => ({
  slug, name: slug, role: null, nationality: null, imageUrl: null, team: 'Mumbai Indians', year: 2027, price, type: null,
});

it('withPrevious and priceChange compare each player with the season before', () => {
  const now = [row('up', 28), row('down', 5), row('same', 18), row('new', 3), row('unknown', null)];
  const before = [row('up', 18), row('down', 7), row('same', 18), row('unknown', 3)];
  expect(withPrevious(now, before).map(priceChange)).toEqual(['up', 'down', 'same', 'new', 'same']);
  expect(withPrevious(now, null).map(priceChange)).toEqual([null, null, null, null, null]);
});

it('splitName keeps family-name particles together', () => {
  expect(splitName('Matheesha Pathirana')).toEqual(['Matheesha', 'Pathirana']);
  expect(splitName('Quinton de Kock')).toEqual(['Quinton', 'de Kock']);
  expect(splitName('KL Rahul')).toEqual(['KL', 'Rahul']);
  expect(splitName('Rashid')).toEqual(['', 'Rashid']);
});
