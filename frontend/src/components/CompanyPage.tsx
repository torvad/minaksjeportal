import { useEffect, useState } from "react";
import "./boxes.css";
import PriceChart from "./PriceChart";
import FavoriteStar from "./FavoriteStar";

interface Quote {
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume?: number;
}

interface Returns {
  oneMonth: number | null;
  oneYear: number | null;
  threeYear: number | null;
  fiveYear: number | null;
  tenYear: number | null;
  dividendYield: number | null;
  dividendChangePercent: number | null;
}

const SUFFIX_TO_EXCHANGE: Record<string, string> = { OL: "OSL", ST: "STO", CO: "CSE", HE: "HEL", IC: "ICE" };

export function exchangeForSymbol(symbol: string): string {
  return SUFFIX_TO_EXCHANGE[symbol.split(".").pop() ?? ""] ?? "";
}

function fmtPct(v: number | null | undefined, decimals = 0): string {
  if (v === null || v === undefined || isNaN(v)) return "—";
  return (v >= 0 ? "+" : "") + v.toFixed(decimals) + " %";
}

const pctClass = (v: number | null | undefined) => (v === null || v === undefined || isNaN(v) ? "" : v >= 0 ? "pos" : "neg");

export default function CompanyPage({ symbol, onBack }: { symbol: string; onBack: () => void }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [returns, setReturns] = useState<Returns | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setQuote(null);
    setReturns(null);
    setError("");
    const base = import.meta.env.VITE_API_URL ?? "";
    const s = encodeURIComponent(symbol);
    Promise.allSettled([
      fetch(`${base}/api/yahoo/quotes-by-symbols?symbols=${s}`).then(r => (r.ok ? r.json() : Promise.reject())),
      fetch(`${base}/api/yahoo/historical-returns?symbols=${s}`).then(r => (r.ok ? r.json() : Promise.reject())),
    ]).then(([q, r]) => {
      if (cancelled) return;
      const qv = q.status === "fulfilled" ? q.value.quotes?.[0] : null;
      if (qv) setQuote(qv);
      else setError("Fant ikke kursdata for dette selskapet.");
      if (r.status === "fulfilled") setReturns(r.value.returns?.[0] ?? null);
    });
    return () => { cancelled = true; };
  }, [symbol]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [symbol]);

  const name = quote?.name || symbol;
  useEffect(() => {
    const prev = document.title;
    document.title = `${name} – Minaksjeportal`;
    return () => { document.title = prev; };
  }, [name]);

  const stats: { label: string; value: string; cls: string }[] = [
    { label: "1 måned", value: fmtPct(returns?.oneMonth), cls: pctClass(returns?.oneMonth) },
    { label: "1 år", value: fmtPct(returns?.oneYear), cls: pctClass(returns?.oneYear) },
    { label: "3 år", value: fmtPct(returns?.threeYear), cls: pctClass(returns?.threeYear) },
    { label: "5 år", value: fmtPct(returns?.fiveYear), cls: pctClass(returns?.fiveYear) },
    { label: "10 år", value: fmtPct(returns?.tenYear), cls: pctClass(returns?.tenYear) },
    {
      label: "Utbytte",
      value: returns?.dividendYield != null ? returns.dividendYield.toFixed(1) + " %" : "—",
      cls: "",
    },
    { label: "Endr. utbytte", value: fmtPct(returns?.dividendChangePercent), cls: pctClass(returns?.dividendChangePercent) },
  ];

  return (
    <div className="box screener-box company-page">
      <div className="company-head">
        <button className="company-back" onClick={onBack}>← Tilbake</button>
        <div className="company-title-row">
          <FavoriteStar symbol={symbol} name={name} exchange={exchangeForSymbol(symbol)} />
          <h2 className="company-title">{name}</h2>
          <span className="box-symbol">{symbol}</span>
        </div>
        {quote && (
          <div className="company-quote">
            <span className="company-price">{quote.price.toFixed(2)}</span>
            <span className={`company-change ${quote.change >= 0 ? "pos" : "neg"}`}>
              {quote.change >= 0 ? "+" : ""}{quote.change.toFixed(2)} ({fmtPct(quote.changePercent, 2)}) i dag
            </span>
          </div>
        )}
        {error && <div className="box-error">{error}</div>}
      </div>

      <div className="company-body">
        <PriceChart symbol={symbol} name={name} />

        <dl className="company-stats">
          {stats.map(s => (
            <div key={s.label} className="company-stat">
              <dt>{s.label}</dt>
              <dd className={s.cls}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
