import { useEffect, useState } from "react";
import "./boxes.css";
import FavoriteStar from "./FavoriteStar";
import CompanyLink from "./CompanyLink";
import { useTrackRecords, TrackRecordText } from "./TrackRecord";
import { SCENARIOS, ScenarioStock, averageChange, scenarioSpread, allScenarioSymbols, Scenario as ScenarioT } from "./scenarios";
import { matchesScenario, isWeak, Quality, Sensitivity } from "../lib/scenarioAnalysis";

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

interface StockAnalysis {
  symbol: string;
  quality: Quality | null;
  sensitivity: Sensitivity | null;
}

type AnalysisMap = Map<string, StockAnalysis>;

function AnalysisBadges({ stock, analysis, scenario }: { stock: ScenarioStock; analysis?: StockAnalysis; scenario: ScenarioT }) {
  if (!analysis) return null;
  const { quality, sensitivity } = analysis;
  const match = matchesScenario(stock.impact, scenario.driver.winnerSign, sensitivity);
  const qualityTitle = quality?.checks
    .map(c => `${c.passed === null ? "–" : c.passed ? "✓" : "✗"} ${c.label}`).join("\n");
  return (
    <div className="scenario-badges">
      {quality && quality.total > 0 && (
        <span className={`scenario-badge ${quality.passed / quality.total >= 0.67 ? "good" : quality.passed / quality.total >= 0.34 ? "mid" : "bad"}`}
          title={qualityTitle}>
          Kvalitet {quality.passed}/{quality.total}
        </span>
      )}
      {sensitivity && (
        <span className={`scenario-badge ${isWeak(sensitivity) ? "weak" : match ? "good" : "bad"}`}
          title={`Ukentlig kursendring de siste ${sensitivity.weeks} ukene sammenlignet med ${scenario.driver.label}. ` +
            `Korrelasjon ${sensitivity.correlation.toFixed(2)}.`}>
          {sensitivity.beta >= 0 ? "+" : ""}{sensitivity.beta.toFixed(2)} mot {scenario.driver.label.split(" ")[0]}
          {isWeak(sensitivity) ? " · svak sammenheng" : match ? " ✓" : " ✗"}
        </span>
      )}
    </div>
  );
}

function StockTable({ title, stocks, quotes, analysis, scenario }: {
  title: string; stocks: ScenarioStock[]; quotes: Map<string, Quote>; analysis?: AnalysisMap; scenario: ScenarioT;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const trackRecords = useTrackRecords(stocks.map(s => s.symbol));
  return (
    <div className="box" style={ACCENT}>
      <div className="box-header">
        <div className="box-header-left"><h2 className="box-title">{title}</h2></div>
      </div>
      <div className="box-table-wrap">
        <table className="box-table mobile-cards">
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
                    <TrackRecordText text={trackRecords.get(s.symbol)} />
                    <AnalysisBadges stock={s} analysis={analysis?.get(s.symbol)} scenario={scenario} />
                    {s.orgnr && (
                      <button className="scenario-toggle" aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : s.symbol)}>
                        {isOpen ? "Skjul selskapsinfo" : "Vis selskapsinfo"}
                      </button>
                    )}
                    {isOpen && s.orgnr && <BrregDetails orgnr={s.orgnr} />}
                  </td>
                  <td className="box-col-secondary" data-label="Kurs">{q ? q.price.toFixed(2) : "—"}</td>
                  <td data-label="I dag" className={`box-col-pct ${q ? (pos ? "pos" : "neg") : ""}`}>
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

/** "History backs X of Y stocks" + average quality, for a dashboard card. */
function HistorySupport({ scenario, analysis }: { scenario: ScenarioT; analysis?: AnalysisMap }) {
  if (!analysis) return <p className="scenario-muted">Henter historikk og regnskapstall…</p>;
  let backed = 0, contradicted = 0, unclear = 0;
  for (const st of scenario.stocks) {
    const s = analysis.get(st.symbol)?.sensitivity ?? null;
    if (!s || isWeak(s)) unclear++;
    else if (matchesScenario(st.impact, scenario.driver.winnerSign, s)) backed++;
    else contradicted++;
  }
  const qualities = scenario.stocks.map(st => analysis.get(st.symbol)?.quality).filter((q): q is Quality => !!q && q.total > 0);
  if (backed + contradicted === 0 && qualities.length === 0) {
    return <p className="scenario-muted">Historikk og regnskapstall er ikke tilgjengelig akkurat nå.</p>;
  }
  const avgQuality = qualities.length ? qualities.reduce((a, q) => a + q.passed / q.total, 0) / qualities.length : null;
  return (
    <p className="scenario-support">
      Historikk mot {scenario.driver.label}: <b className="pos">{backed} støtter</b>,{" "}
      <b className="neg">{contradicted} motsier</b>, {unclear} uklare
      {avgQuality !== null && <> · snittkvalitet <b>{Math.round(avgQuality * 100)} %</b></>}
    </p>
  );
}

function ScenarioOverview({ quotes, analysis, error, openIds, onToggle }: {
  quotes: Map<string, Quote>; analysis: Map<string, AnalysisMap>; error: string;
  openIds: Set<string>; onToggle: (id: string) => void;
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
        const isOpen = openIds.has(s.id);
        return (
          <article key={s.id} className={`box scenario-card${isOpen ? " scenario-card--open" : ""}`} style={ACCENT}>
            <h2 className="box-title">{s.title}</h2>
            <p className="scenario-reason">{s.summary}</p>
            <dl className="scenario-stats">
              <div><dt>Vinnere i dag</dt><dd className={pctClass(w)}>{fmtPct(w)}</dd></div>
              <div><dt>Tapere i dag</dt><dd className={pctClass(l)}>{fmtPct(l)}</dd></div>
              <div><dt>Spredning</dt><dd className={pctClass(spread)}>{fmtPct(spread)}</dd></div>
            </dl>
            <HistorySupport scenario={s} analysis={analysis.get(s.id)} />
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
            <button className="scenario-open" aria-expanded={isOpen} aria-controls={`scenario-${s.id}`}
              onClick={() => onToggle(s.id)}>
              {isOpen ? "Skjul aksjer ▴" : `Vis aksjer (${s.stocks.length}) ▾`}
            </button>
            {isOpen && (
              <div id={`scenario-${s.id}`} className="scenario-expanded">
                <p className="scenario-thesis">{s.thesis}</p>
                <p className="scenario-muted">
                  «Kvalitet» er seks sjekker fra regnskapet (hold musen over for detaljer). Tallet mot {s.driver.label} er
                  hvor mange prosent aksjen i snitt har beveget seg per prosent endring i {s.driver.label} de siste to årene,
                  målt uke for uke. ✓ betyr at historikken peker samme vei som scenarioet. Grunnlaget er Yahoo Finance.
                </p>
                <div className="scenario-tables">
                  <StockTable title="Kan tjene på det" stocks={s.stocks.filter(st => st.impact === "winner")} quotes={quotes} analysis={analysis.get(s.id)} scenario={s} />
                  <StockTable title="Kan tape på det" stocks={s.stocks.filter(st => st.impact === "loser")} quotes={quotes} analysis={analysis.get(s.id)} scenario={s} />
                </div>
              </div>
            )}
          </article>
        );
      })}
    </>
  );
}

export default function Scenario() {
  const [quotes, setQuotes] = useState<Map<string, Quote>>(new Map());
  const [error, setError] = useState("");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [analysis, setAnalysis] = useState<Map<string, AnalysisMap>>(new Map());

  useEffect(() => {
    const symbols = allScenarioSymbols().join(",");
    fetch(`${API}/api/yahoo/quotes-by-symbols?symbols=${encodeURIComponent(symbols)}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(d => setQuotes(new Map((d.quotes ?? []).map((q: Quote) => [q.symbol, q]))))
      .catch(() => setError("Klarte ikke hente kurser. Selskapene vises likevel."));

    // Heavy (2 Yahoo calls per stock) but cached an hour at the CDN; failures just hide the badges.
    for (const s of SCENARIOS) {
      const symbols = s.stocks.map(st => st.symbol).join(",");
      fetch(`${API}/api/yahoo/scenario-analysis?symbols=${encodeURIComponent(symbols)}&driver=${encodeURIComponent(s.driver.symbol)}`)
        .then(r => { if (!r.ok) throw new Error(); return r.json(); })
        .then(d => setAnalysis(prev => new Map(prev).set(s.id,
          new Map((d.stocks ?? []).map((a: StockAnalysis) => [a.symbol, a])))))
        .catch(() => setAnalysis(prev => new Map(prev).set(s.id, new Map())));
    }
  }, []);

  const toggle = (id: string) => setOpenIds(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return <ScenarioOverview quotes={quotes} analysis={analysis} error={error} openIds={openIds} onToggle={toggle} />;
}
