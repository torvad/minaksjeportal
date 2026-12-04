import { describe, it, expect } from 'vitest';
import { viewFromHash, viewToHash } from './viewHash';

describe('viewHash', () => {
  it('round-trips every view', () => {
    expect(viewFromHash(viewToHash('favorites', 'OSL')).view).toBe('favorites');
    expect(viewFromHash(viewToHash('screener', 'OSL')).view).toBe('screener');
    expect(viewFromHash(viewToHash('exchange', 'STO'))).toEqual({ view: 'exchange', exchange: 'STO' });
    expect(viewToHash('dashboard', 'OSL')).toBe('');
  });

  it('falls back to dashboard for empty, unknown or invalid hashes', () => {
    expect(viewFromHash('').view).toBe('dashboard');
    expect(viewFromHash('#tull').view).toBe('dashboard');
    expect(viewFromHash('#bors-XXX').view).toBe('dashboard');
  });
});
