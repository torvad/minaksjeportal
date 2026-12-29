import { describe, it, expect } from 'vitest';
import { viewFromHash, viewToHash } from './viewHash';

const state = (view: any, exchange = 'OSL', symbol = '') => ({ view, exchange, symbol });

describe('viewHash', () => {
  it('round-trips every view', () => {
    for (const s of [state('favorites'), state('screener'), state('scenario'),state('exchange', 'STO'), state('company', 'OSL', 'NOVO-B.CO')]) {
      expect(viewFromHash(viewToHash(s))).toEqual(s);
    }
    expect(viewToHash(state('dashboard'))).toBe('');
  });

  it('parses a company hash and normalises the symbol', () => {
    expect(viewFromHash('#aksje-eqnr.ol')).toEqual(state('company', 'OSL', 'EQNR.OL'));
  });

  it('falls back to dashboard for empty, unknown or invalid hashes', () => {
    expect(viewFromHash('').view).toBe('dashboard');
    expect(viewFromHash('#tull').view).toBe('dashboard');
    expect(viewFromHash('#bors-XXX').view).toBe('dashboard');
    expect(viewFromHash('#aksje-<script>').view).toBe('dashboard');
  });
});
