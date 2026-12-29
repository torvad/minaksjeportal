import { useState, useEffect, useCallback, useRef } from "react";
import "./StockDashboard.css";
import "./boxes.css";
import TopVolume from "./TopVolume";
import TopValuation from "./TopValuation";
import TopFinancials from "./TopFinancials";
import Screener from "./Screener";
import Favorites from "./Favorites";
import Scenario from "./Scenario";
import FavoriteStar from "./FavoriteStar";
import MoversDashboard from "./MoversDashboard";
import CurrencyBar from "./CurrencyBar";
import IndexBar from "./IndexBar";
import { View, viewFromHash, viewToHash } from "./viewHash";
import CompanyPage from "./CompanyPage";
import CompanyLink from "./CompanyLink";
import { FavoritesProvider } from "../context/FavoritesContext";
import { useSortableData } from "../hooks/useSortableData";

interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  previousClose: number;
}

const ACCENT = {
  '--box-c1': '#6366f1',
  '--box-c2': '#818cf8',
  '--box-hover-text': '#a5b4fc',
  '--box-val-color': '#c4cdd9',
} as React.CSSProperties;

const EXCHANGES = [
  { code: "OSL", label: "Oslo" },
  { code: "STO", label: "Stockholm" },
  { code: "CSE", label: "København" },
  { code: "HEL", label: "Helsinki" },
  { code: "ICE", label: "Reykjavik" },
];

function fmt2(v: number): string {
  return isNaN(v) ? "—" : v.toFixed(2);
}

function fmtVol(v: number): string {
  if (!v || isNaN(v)) return "—";
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + "M";
  if (v >= 1_000) return (v / 1_000).toFixed(0) + "k";
  return v.toString();
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

interface PanelProps {
  title: string;
  source: string;
  quotes: StockQuote[];
  loading: boolean;
  error: string;
  lastUpdated: Date | null;
  onRefresh: () => void;
  exchange: string;
}

function SourcePanel({ title, source, quotes, loading, error, lastUpdated, onRefresh, exchange }: PanelProps) {
  const { sorted, handleSort, ind } = useSortableData(quotes, "", false);

  return (
    <div className="box" style={ACCENT}>
      <div className="box-header">
        <div className="box-header-left">
          <span className="box-title">{title}</span>
          <span className="box-source">{source}</span>
        </div>
        <div className="box-header-right">
          {lastUpdated && !loading && (
            <span className="box-updated">{fmtTime(lastUpdated)}</span>
          )}
          <button className="box-refresh-btn" onClick={onRefresh} disabled={loading}>↻</button>
        </div>
      </div>

      {loading && <div className="box-bar-wrap"><div className="box-bar-indeterminate" /></div>}
      {error && <div className="box-error">{error}</div>}

      <div className="box-table-wrap">
        <table className="box-table">
          <thead>
            <tr>
              <th className="box-col-fav" />
              <th className="box-col-stock sortable" onClick={() => handleSort("name")}>
                Aksje<span className="sort-ind">{ind("name")}</span>
              </th>
              <th className="box-col-secondary sortable" onClick={() => handleSort("price")}>
                Kurs<span className="sort-ind">{ind("price")}</span>
              </th>
              <th className="box-col-pct sortable" onClick={() => handleSort("changePercent")}>
                Endring %<span className="sort-ind">{ind("changePercent")}</span>
              </th>
              <th className="box-col-secondary sortable" onClick={() => handleSort("volume")}>
                Volum<span className="sort-ind">{ind("volume")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && !loading && (
              <tr>
                <td colSpan={5} className="box-empty">
                  {error ? "Klarte ikke hente data." : "Ingen data."}
                </td>
              </tr>
            )}
            {sorted.map(q => {
              const pos = q.change >= 0;
              return (
                <tr key={q.symbol} className="box-row">
                  <td className="box-col-fav">
                    <FavoriteStar symbol={q.symbol} name={q.name} exchange={exchange} />
                  </td>
                  <td className="box-col-stock">
                    <CompanyLink symbol={q.symbol} name={q.name} />
                    <span className="box-symbol">{q.symbol}</span>
                  </td>
                  <td className="box-col-secondary">{fmt2(q.price)}</td>
                  <td className={`box-col-pct ${pos ? "pos" : "neg"}`}>
                    {pos ? "+" : ""}{isNaN(q.changePercent) ? "—" : q.changePercent.toFixed(2)}%
                  </td>
                  <td className="box-col-secondary">{fmtVol(q.volume)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StockDashboard() {
  const [view, setView] = useState<View>(() => viewFromHash(window.location.hash).view);
  const [exchange, setExchange] = useState(() => viewFromHash(window.location.hash).exchange);
  const [companySymbol, setCompanySymbol] = useState(() => viewFromHash(window.location.hash).symbol);
  // True once the user has navigated inside the app, so "Tilbake" can use browser history
  const navigatedInApp = useRef(false);

  // Keep the active tab in the URL hash so a page refresh stays on the same tab
  useEffect(() => {
    const hash = viewToHash({ view, exchange, symbol: companySymbol });
    if (window.location.hash !== hash) {
      history.replaceState(null, "", hash || window.location.pathname);
    }
  }, [view, exchange, companySymbol]);

  // Company links are plain #aksje-… links; follow them (and browser back/forward) here
  useEffect(() => {
    const onHashChange = () => {
      navigatedInApp.current = true;
      const next = viewFromHash(window.location.hash);
      setView(next.view);
      if (next.view === "exchange") setExchange(next.exchange);
      setCompanySymbol(next.symbol);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const goBack = () => {
    if (navigatedInApp.current) history.back();
    else { setView("dashboard"); setCompanySymbol(""); }
  };

  const showTab = (next: View) => { setView(next); setCompanySymbol(""); };
  const [yfQuotes, setYfQuotes] = useState<StockQuote[]>([]);
  const [yfLoading, setYfLoading] = useState(false);
  const [yfError, setYfError] = useState("");
  const [yfLastUpdated, setYfLastUpdated] = useState<Date | null>(null);

  const fetchYahoo = useCallback(async () => {
    setYfLoading(true);
    setYfError("");
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/yahoo/all-quotes?exchange=${exchange}`);
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setYfQuotes(data.quotes ?? []);
      setYfLastUpdated(new Date());
    } catch (err) {
      setYfError(err instanceof Error ? err.message : "Failed to fetch");
    } finally {
      setYfLoading(false);
    }
  }, [exchange]);

  useEffect(() => {
    fetchYahoo();
  }, [fetchYahoo]);

  const activeLabel = view === "screener"
    ? "Screener"
    : view === "favorites"
    ? "Favoritter"
    : view === "dashboard"
    ? "Dashboard"
    : (EXCHANGES.find(e => e.code === exchange)?.label ?? exchange);

  return (
    <FavoritesProvider>
      <div className="dashboard">
        <header className="dashboard-header">
          <div className="header-left">
            <img className="dashboard-logo" src="/favicon.svg" alt="" width={28} height={28} />
            <h1 className="dashboard-title">Minaksjeportal</h1>
          </div>
          <div className="header-tickers">
            <CurrencyBar />
            <IndexBar />
          </div>
          <nav className="exchange-tabs">
            <button
              className={`exchange-tab dashboard-tab${view === "dashboard" ? " active" : ""}`}
              onClick={() => showTab("dashboard")}
            >
              Dashboard
            </button>
            <div className="tab-divider" />
            <button
              className={`exchange-tab favorites-tab${view === "favorites" ? " active" : ""}`}
              onClick={() => showTab("favorites")}
            >
              ★ Favoritter
            </button>
            <div className="tab-divider" />
            <button
              className={`exchange-tab screener-tab${view === "screener" ? " active" : ""}`}
              onClick={() => showTab("screener")}
            >
              Screener
            </button>
            <div className="tab-divider" />
            <button
              className={`exchange-tab screener-tab${view === "scenario" ? " active" : ""}`}
              onClick={() => showTab("scenario")}
            >
              Scenario
            </button>
            <div className="tab-divider" />
            <select
              className={`exchange-select${view === "exchange" ? " active" : ""}`}
              value={view === "exchange" ? exchange : ""}
              onChange={(e) => { setExchange(e.target.value); showTab("exchange"); }}
              aria-label="Velg børs"
            >
              <option value="" disabled>Velg børs</option>
              {EXCHANGES.map(ex => (
                <option key={ex.code} value={ex.code}>{ex.label}</option>
              ))}
            </select>
          </nav>
        </header>

        <div className="dashboard-body">
          {view === "company" ? (
            <div className="panels-grid">
              <CompanyPage symbol={companySymbol} onBack={goBack} />
            </div>
          ) : view === "dashboard" ? (
            <div className="panels-grid panels-grid--movers">
              <MoversDashboard />
            </div>
          ) : view === "screener" ? (
            <div className="panels-grid">
              <Screener />
            </div>
          ) : view === "scenario" ? (
            <div className="panels-grid panels-grid--scenario">
              <Scenario />
            </div>
          ) : view === "favorites" ? (
            <div className="panels-grid">
              <Favorites />
            </div>
          ) : (
            <div className="panels-grid panels-grid--exchange">
              <SourcePanel
                title="Yahoo Finance" source={`${activeLabel} · finance.yahoo.com`}
                quotes={yfQuotes} loading={yfLoading}
                error={yfError} lastUpdated={yfLastUpdated}
                onRefresh={fetchYahoo} exchange={exchange}
              />
              <TopVolume exchange={exchange} />
              <TopValuation exchange={exchange} />
              <TopFinancials exchange={exchange} />
            </div>
          )}
        </div>
      </div>
    </FavoritesProvider>
  );
}
