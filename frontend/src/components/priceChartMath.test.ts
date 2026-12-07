import { describe, it, expect } from 'vitest';
import { buildChartGeometry, nearestIndex, periodChangePercent } from './priceChartMath';

const pts = (...closes: number[]) => closes.map((close, i) => ({ t: i, close }));

describe('buildChartGeometry', () => {
  it('returns an empty path for no points', () => {
    expect(buildChartGeometry([], 100, 50).path).toBe('');
  });

  it('puts the highest close at the top and lowest at the bottom', () => {
    const g = buildChartGeometry(pts(10, 20), 100, 50, 0);
    expect(g.coords).toEqual([{ x: 0, y: 50 }, { x: 100, y: 0 }]);
    expect(g.path).toBe('M0.0,50.0 L100.0,0.0');
    expect([g.min, g.max]).toEqual([10, 20]);
  });

  it('handles a flat series without dividing by zero', () => {
    const g = buildChartGeometry(pts(5, 5, 5), 100, 50, 0);
    expect(g.coords.every(c => Number.isFinite(c.y))).toBe(true);
  });
});

describe('periodChangePercent', () => {
  it('computes first-to-last change', () => {
    expect(periodChangePercent(pts(100, 90, 125))).toBe(25);
  });
  it('is null for too few points or a zero start', () => {
    expect(periodChangePercent(pts(100))).toBeNull();
    expect(periodChangePercent(pts(0, 5))).toBeNull();
  });
});

describe('nearestIndex', () => {
  it('clamps to the valid range', () => {
    expect(nearestIndex(-10, 100, 5)).toBe(0);
    expect(nearestIndex(50, 100, 5)).toBe(2);
    expect(nearestIndex(999, 100, 5)).toBe(4);
  });
});
