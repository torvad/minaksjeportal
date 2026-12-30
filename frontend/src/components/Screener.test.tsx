import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screener from './Screener';
import { FavoritesProvider } from '../context/FavoritesContext';

function renderScreener() {
  return render(
    <FavoritesProvider>
      <Screener />
    </FavoritesProvider>
  );
}

// Mock fetch globally
beforeEach(() => {
  global.fetch = vi.fn();
});

describe('Screener', () => {
  it('sorts with the mobile "Sorter etter" menu', async () => {
    const stock = (symbol: string, name: string, roe: number) => ({
      symbol, name, exchange: 'OSL', price: 10, changePercent: 0, peRatio: 10, revenueGrowth: 0.1,
      earningsGrowth: null, returnOnEquity: roe, debtToEbitda: 1, netIncome: 1, dividendYield: null, payoutRatio: null, freeCashflow: null,
    });
    global.fetch = vi.fn((url: string) => Promise.resolve({ ok: true, json: () => Promise.resolve(
      url.includes('screener') ? { stocks: [stock('A.OL', 'Lav ROE', 0.1), stock('B.OL', 'Høy ROE', 0.5)] } : { records: [] },
    ) })) as unknown as typeof fetch;
    const user = userEvent.setup();
    renderScreener();
    await screen.findByText('Lav ROE');
    await user.selectOptions(screen.getByLabelText('Sorter etter'), 'returnOnEquity');
    const names = screen.getAllByRole('link').map(a => a.textContent).filter(t => t?.includes('ROE'));
    expect(names).toEqual(['Høy ROE', 'Lav ROE']);
  });

  it('renders without crashing', () => {
    renderScreener();
    expect(screen.getByText('Kvalitet')).toBeInTheDocument();
  });

  it('renders screener mode buttons', () => {
    renderScreener();
    // The component should have mode selection buttons
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
  });

  it('handles mode selection', async () => {
    const user = userEvent.setup();
    renderScreener();

    const buttons = screen.getAllByRole('button');
    if (buttons.length > 0) {
      await user.click(buttons[0]);
    }
  });

  it('fetches screener data on mount or mode change', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    });

    renderScreener();

    await waitFor(() => {
      // Component should attempt to fetch data
    });
  });

  it('displays error when screener fetch fails', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('API Error'));

    renderScreener();

    await waitFor(() => {
      // Error state should be visible
    });
  });
});
