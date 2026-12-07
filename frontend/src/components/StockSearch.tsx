import { useState, useMemo, useRef } from "react";
import FavoriteStar from "./FavoriteStar";
import PriceChart from "./PriceChart";

export interface SearchableStock {
  symbol: string;
  name: string;
  exchange: string;
}

const NORDIC_EXCHANGES = [
  { code: "OSL", label: "Oslo" },
  { code: "STO", label: "Stockholm" },
  { code: "CSE", label: "København" },
  { code: "HEL", label: "Helsinki" },
  { code: "ICE", label: "Reykjavik" },
];

const MAX_RESULTS = 15;

/** Case-insensitive match on name or ticker; ticker-prefix hits rank first. */
export function searchStocks(stocks: SearchableStock[], query: string, limit = MAX_RESULTS): SearchableStock[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (s: SearchableStock): number => {
    const sym = s.symbol.toLowerCase();
    const name = s.name.toLowerCase();
    if (sym === q || sym.split(".")[0] === q) return 0;
    if (sym.startsWith(q)) return 1;
    if (name.startsWith(q)) return 2;
    if (name.includes(q) || sym.includes(q)) return 3;
    return -1;
  };
  return stocks
    .map(s => ({ s, r: rank(s) }))
    .filter(x => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.s.name.localeCompare(b.s.name, "nb"))
    .slice(0, limit)
    .map(x => x.s);
}

export default function StockSearch() {
  const [query, setQuery] = useState("");
  const [stocks, setStocks] = useState<SearchableStock[]>([]);
  const [loading, setLoading] = useState(false);
  const [failedExchanges, setFailedExchanges] = useState<string[]>([]);
  const loadStarted = useRef(false);
  const [chartFor, setChartFor] = useState<SearchableStock | null>(null);

  const loadStocks = async () => {
    if (loadStarted.current) return;
    loadStarted.current = true;
    setLoading(true);
    const base = import.meta.env.VITE_API_URL ?? "";
    const results = await Promise.allSettled(
      NORDIC_EXCHANGES.map(async ex => {
        const res = await fetch(`${base}/api/yahoo/all-quotes?exchange=${ex.code}`);
        if (!res.ok) throw new Error(ex.label);
        const data = await res.json();
        const list = ((data.quotes ?? []) as { symbol: string; name?: string }[]).map(q => ({
          symbol: q.symbol,
          name: q.name || q.symbol,
          exchange: ex.code,
        }));
        // Show hits from each exchange as soon as it arrives
        setStocks(prev => [...prev, ...list]);
        return list;
      })
    );
    const failed = results.flatMap((r, i) => (r.status === "rejected" ? [NORDIC_EXCHANGES[i].label] : []));
    const all = results.flatMap(r => (r.status === "fulfilled" ? r.value : []));
    setFailedExchanges(failed);
    setLoading(false);
    // Allow a retry on next focus if everything failed
    if (all.length === 0) loadStarted.current = false;
  };

  const matches = useMemo(() => searchStocks(stocks, query), [stocks, query]);
  const exchangeLabel = (code: string) => NORDIC_EXCHANGES.find(e => e.code === code)?.label ?? code;
  const showResults = query.trim().length > 0;

  return (
    <div className="stock-search">
      <label htmlFor="stock-search-input" className="visually-hidden">
        Søk etter aksje på nordiske børser
      </label>
      <input
        id="stock-search-input"
        type="search"
        className="stock-search-input"
        placeholder="Søk aksje …"
        title="Søker i Oslo, Stockholm, København, Helsinki og Reykjavik"
        value={query}
        onFocus={loadStocks}
        onChange={e => {
          setQuery(e.target.value);
          loadStocks();
        }}
        autoComplete="off"
      />
      {showResults && (
        <div className="stock-search-results" role="region" aria-live="polite" aria-label="Søkeresultater">
          {loading && <div className="stock-search-status">Henter aksjer fra alle børsene …</div>}
          {!loading && failedExchanges.length > 0 && (
            <div className="stock-search-status">Fikk ikke hentet: {failedExchanges.join(", ")}</div>
          )}
          {!loading && matches.length === 0 && (
            <div className="stock-search-status">Ingen treff på «{query.trim()}».</div>
          )}
          {matches.length > 0 && (
            <ul className="stock-search-list">
              {matches.map(s => (
                <li key={s.symbol} className="stock-search-item">
                  <FavoriteStar symbol={s.symbol} name={s.name} exchange={s.exchange} />
                  <button className="box-name stock-link" onClick={() => setChartFor(s)} title="Vis kursgraf">
                    {s.name}
                  </button>
                  <span className="box-symbol">{s.symbol}</span>
                  <span className="stock-search-exchange">{exchangeLabel(s.exchange)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {chartFor && (
        <PriceChart symbol={chartFor.symbol} name={chartFor.name} onClose={() => setChartFor(null)} />
      )}
    </div>
  );
}
