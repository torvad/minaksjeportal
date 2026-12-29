import { useEffect, useState } from "react";
import "./boxes.css";
import FavoriteStar from "./FavoriteStar";
import CompanyLink from "./CompanyLink";
import { SCENARIOS, ScenarioStock, Impact, averageChange, scenarioSpread, allScenarioSymbols } from "./scenarios";

interface Quote {
  symbol: string;
  price: number;
  changePercent: number;
}

interface BrregCompany {
  employees: number | null;
  municipality: string;
  industry: string;
  roles: { role: string; name: string }[];
}

const API = "";

const ACCENT = {
  '--box-c1': '#f59e0b',
  '--box-c2': '#fbbf24',
  '--box-hover-text': '#fcd34d',
  '--box-val-color': '#c4cdd9',
} as React.CSSProperties;

function BrregDetails({ orgnr }: { orgnr: string }) {
  const [data, setData] = useState<BrregCompany | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/brreg/${orgnr}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setError(true));
  }, [orgnr]);

  if (error) return <div className="box-error">Klarte ikke hente data fra Brønnøysund.</div>;
  if (!data) return <div className="scenario-muted">Henter fra Brønnøysund…</div>;
  return (
    <div className="scenario-brreg">
      <div>
        {data.industry && <span>{data.industry}</span>}
        {data.municipality && <span> · {data.municipality}</span>}
        {data.employees != null && <span> · {data.employees} ansatte i morselskapet</span>}
      </div>
      {data.roles.length > 0 && (
        <ul>
          {data.roles.map(r => <li key={r.role + r.name}><b>{r.role}:</b> {r.name}</li>)}
        </ul>
      )}
      <a href={`https://virksomhet.brreg.no/nb/oppslag/enheter/${orgnr}`} target="_blank" rel="noreferrer">
        Se i Brønnøysundregistrene ↗
      </a>
    </div>
  );
}

function StockTable({ title, stocks, quotes }: { title: string; stocks: ScenarioStock[]; quotes: Map<string, Quote> }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="box" style={ACCENT}>
      <div className="box-header">
        <div className="box-header-left"><h2 className="box-title">{title}</h2></div>
      </div>
      <div className="box-table-wrap">
        <table className="box-table">
          <thead>
            <tr>
              <th className="box-col-fav" />
              <th className="box-col-stock">Aksje</th>
              <th className="box-col-secondary">Kurs</th>
              <th className="box-col-pct">I dag</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map(s => {
              const q = quotes.get(s.symbol);
              const pos = (q?.changePercent ?? 0) >= 0;
              const isOpen = open === s.symbol;
              return (
                <tr key={s.symbol} className="box-row">
                  <td className="box-col-fav"><FavoriteStar symbol={s.symbol} name={s.name} exchange={s.exchange} /></td>
                  <td className="box-col-stock">
                    <CompanyLink symbol={s.symbol} name={s.name} />
                    <span className="box-symbol">{s.symbol}</span>
                    <div className="scenario-reason">{s.reason}</div>
                    {s.orgnr && (
                      <button className="scenario-toggle" aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : s.symbol)}>
                        {isOpen ? "Skjul selskapsinfo" : "Vis selskapsinfo"}
                      </button>
                    )}
                    {isOpen && s.orgnr && <BrregDetails orgnr={s.orgnr} />}
                  </td>
                  <td className="box-col-secondary">{q ? q.price.toFixed(2) : "—"}</td>
                  <td className={`box-col-pct ${q ? (pos ? "pos" : "neg") : ""}`}>
                    {q ? `${pos ? "+" : ""}${q.changePercent.toFixed(2)}%` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function fmtPct(v: number | null): string {
  return v === null ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}

function pctClass(v: number | null): string {
  return v === null ? "" : v >= 0 ? "pos" : "neg";
}

function ScenarioOverview({ quotes, error, onOpen }: {
  quotes: Map<string, Quote>; error: string; onOpen: (id: string) => void;
}) {
  return (
    <>
      <section className="box scenario-intro" style={ACCENT}>
        <h2 className="box-title">Scenarioer</h2>
        <p className="scenario-muted">
          Hva skjer med aksjene hvis noe inntreffer? «Spredning» er snittet for vinnerne minus snittet for taperne i dag.
          Positivt tall betyr at markedet beveger seg i retning av scenarioet.
        </p>
        {error && <div className="box-error">{error}</div>}
      </section>
      {SCENARIOS.map(s => {
        const w = averageChange(s.stocks, "winner", quotes);
        const l = averageChange(s.stocks, "loser", quotes);
        const spread = scenarioSpread(s, quotes);
        const movers = s.stocks
          .filter(st => quotes.has(st.symbol))
          .sort((a, b) => Math.abs(quotes.get(b.symbol)!.changePercent) - Math.abs(quotes.get(a.symbol)!.changePercent))
          .slice(0, 3);
        return (
          <article key={s.id} className="box scenario-card" style={ACCENT}>
            <h2 className="box-title">{s.title}</h2>
            <p className="scenario-reason">{s.summary}</p>
            <dl className="scenario-stats">
              <div><dt>Vinnere i dag</dt><dd className={pctClass(w)}>{fmtPct(w)}</dd></div>
              <div><dt>Tapere i dag</dt><dd className={pctClass(l)}>{fmtPct(l)}</dd></div>
              <div><dt>Spredning</dt><dd className={pctClass(spread)}>{fmtPct(spread)}</dd></div>
            </dl>
            {movers.length > 0 && (
              <ul className="scenario-movers" aria-label="Største bevegelser i dag">
                {movers.map(m => {
                  const c = quotes.get(m.symbol)!.changePercent;
                  return (
                    <li key={m.symbol}>
                      <span>{m.name} <span className="scenario-muted">({m.impact === "winner" ? "vinner" : "taper"})</span></span>
                      <span className={pctClass(c)}>{fmtPct(c)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
            <button className="scenario-open" onClick={() => onOpen(s.id)}>
              Åpne scenario ({s.stocks.length} aksjer) →
            </button>
          </article>
        );
      })}
    </>
  );
}

export default function Scenario() {
  const [quotes, setQuotes] = useState<Map<string, Quote>>(new Map());
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const symbols = allScenarioSymbols().join(",");
    fetch(`${API}/api/yahoo/quotes-by-symbols?symbols=${encodeURIComponent(symbols)}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => setQuotes(new Map((d.quotes ?? []).map((q: Quote) => [q.symbol, q]))))
      .catch(() => setError("Klarte ikke hente kurser. Selskapene vises likevel."));
  }, []);

  const scenario = SCENARIOS.find(s => s.id === selectedId);
  if (!scenario) {
    return <ScenarioOverview quotes={quotes} error={error} onOpen={setSelectedId} />;
  }

  const byImpact = (i: Impact) => scenario.stocks.filter(s => s.impact === i);

  return (
    <>
      <section className="box scenario-intro" style={ACCENT}>
        <button className="scenario-back" onClick={() => setSelectedId(null)}>← Alle scenarioer</button>
        <details className="scenario-details">
          <summary><h2 className="box-title">Scenario: {scenario.title}</h2></summary>
          <p>{scenario.thesis}</p>
          <p className="scenario-muted">
            AI-vurdering av selskapene og motargumenter mot scenarioet kommer i neste versjon.
          </p>
        </details>
        {error && <div className="box-error">{error}</div>}
      </section>
      <StockTable title="Kan tjene på det" stocks={byImpact("winner")} quotes={quotes} />
      <StockTable title="Kan tape på det" stocks={byImpact("loser")} quotes={quotes} />
    </>
  );
}
