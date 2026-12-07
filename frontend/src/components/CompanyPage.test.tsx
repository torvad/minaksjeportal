import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CompanyPage, { exchangeForSymbol } from './CompanyPage';
import { FavoritesProvider } from '../context/FavoritesContext';

beforeEach(() => {
  window.localStorage.clear();
  global.fetch = vi.fn().mockImplementation((url: string) => {
    if (url.includes('quotes-by-symbols')) {
      return Promise.resolve({ ok: true, json: async () => ({ quotes: [{ symbol: 'FORTUM.HE', name: 'Fortum Oyj', price: 22.88, change: 0.3, changePercent: 1.3 }] }) });
    }
    if (url.includes('historical-returns')) {
      return Promise.resolve({ ok: true, json: async () => ({ returns: [{ symbol: 'FORTUM.HE', oneYear: 28, dividendYield: 5.2 }] }) });
    }
    return Promise.resolve({ ok: true, json: async () => ({ currency: 'EUR', points: [{ t: 0, close: 17.86 }, { t: 1, close: 22.88 }] }) });
  }) as any;
});

describe('CompanyPage', () => {
  it('shows name, price, returns and chart, and the back button calls onBack', async () => {
    const onBack = vi.fn();
    const user = userEvent.setup();
    render(<FavoritesProvider><CompanyPage symbol="FORTUM.HE" onBack={onBack} /></FavoritesProvider>);

    expect(await screen.findByRole('heading', { name: 'Fortum Oyj' })).toBeInTheDocument();
    expect(screen.getByText('22.88')).toBeInTheDocument();
    expect(await screen.findByText('+28 %')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: /Kursutvikling for Fortum Oyj/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Tilbake/ }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('shows a message when the company is not found', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }) as any;
    render(<FavoritesProvider><CompanyPage symbol="NOPE.OL" onBack={() => {}} /></FavoritesProvider>);
    expect(await screen.findByText(/Fant ikke kursdata/)).toBeInTheDocument();
  });
});

describe('exchangeForSymbol', () => {
  it('maps Yahoo suffixes to exchange codes', () => {
    expect(exchangeForSymbol('EQNR.OL')).toBe('OSL');
    expect(exchangeForSymbol('FORTUM.HE')).toBe('HEL');
    expect(exchangeForSymbol('AAPL')).toBe('');
  });
});
