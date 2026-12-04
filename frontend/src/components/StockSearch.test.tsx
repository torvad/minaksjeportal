import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StockSearch, { searchStocks } from './StockSearch';
import { FavoritesProvider } from '../context/FavoritesContext';

const STOCKS = [
  { symbol: 'EQNR.OL', name: 'Equinor', exchange: 'OSL' },
  { symbol: 'VOLV-B.ST', name: 'Volvo B', exchange: 'STO' },
  { symbol: 'NOVO-B.CO', name: 'Novo Nordisk B', exchange: 'CSE' },
  { symbol: 'NOKIA.HE', name: 'Nokia', exchange: 'HEL' },
];

describe('searchStocks', () => {
  it('returns nothing for an empty query', () => {
    expect(searchStocks(STOCKS, '  ')).toEqual([]);
  });

  it('matches name case-insensitively', () => {
    expect(searchStocks(STOCKS, 'nordisk').map(s => s.symbol)).toEqual(['NOVO-B.CO']);
  });

  it('ranks ticker-prefix hits before name-contains hits', () => {
    expect(searchStocks(STOCKS, 'no').map(s => s.symbol)).toEqual(['NOKIA.HE', 'NOVO-B.CO', 'EQNR.OL']);
  });

  it('respects the limit', () => {
    expect(searchStocks(STOCKS, 'o', 2)).toHaveLength(2);
  });
});

describe('StockSearch', () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn().mockImplementation((url: string) => {
      const ex = new URL(url, 'http://x').searchParams.get('exchange');
      if (ex === 'ICE') return Promise.resolve({ ok: false, json: async () => ({}) });
      return Promise.resolve({
        ok: true,
        json: async () => ({ quotes: STOCKS.filter(s => s.exchange === ex) }),
      });
    }) as any;
  });

  it('searches all five Nordic exchanges and lets the user star a result', async () => {
    const user = userEvent.setup();
    render(<FavoritesProvider><StockSearch /></FavoritesProvider>);

    await user.type(screen.getByLabelText(/Søk etter aksje/i), 'volvo');

    expect(global.fetch).toHaveBeenCalledTimes(5);
    expect(await screen.findByText('Volvo B')).toBeInTheDocument();
    expect(screen.getByText(/Fikk ikke hentet: Reykjavik/)).toBeInTheDocument();

    await user.click(screen.getByTitle('Legg til i favoritter'));
    expect(screen.getByTitle('Fjern fra favoritter')).toBeInTheDocument();
    expect(window.localStorage.getItem('minaksjeportal:favorites')).toContain('VOLV-B.ST');
  });

  it('shows a no-match message', async () => {
    const user = userEvent.setup();
    render(<FavoritesProvider><StockSearch /></FavoritesProvider>);
    await user.type(screen.getByLabelText(/Søk etter aksje/i), 'zzz');
    expect(await screen.findByText(/Ingen treff/)).toBeInTheDocument();
  });
});
