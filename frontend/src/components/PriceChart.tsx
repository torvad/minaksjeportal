import { useEffect, useRef, useState } from "react";
import { buildChartGeometry, nearestIndex, periodChangePercent, PricePoint } from "./priceChartMath";

const RANGES = [
  { key: "1mo", label: "1 mnd" },
  { key: "6mo", label: "6 mnd" },
  { key: "1y", label: "1 år" },
  { key: "5y", label: "5 år" },
  { key: "10y", label: "10 år" },
] as const;

const W = 640;
const H = 260;

interface Props {
  symbol: string;
  name: string;
  onClose: () => void;
}

function fmtDate(t: number, range: string): string {
  return new Date(t).toLocaleDateString("nb-NO", range === "1mo" || range === "6mo"
    ? { day: "numeric", month: "short", year: "numeric" }
    : { month: "short", year: "numeric" });
}

export default function PriceChart({ symbol, name, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [range, setRange] = useState<string>("1y");
  const [points, setPoints] = useState<PricePoint[]>([]);
  const [currency, setCurrency] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setHover(null);
    const base = import.meta.env.VITE_API_URL ?? "";
    fetch(`${base}/api/yahoo/price-history?symbol=${encodeURIComponent(symbol)}&range=${range}`)
      .then(async res => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (cancelled) return;
        setPoints(data.points ?? []);
        setCurrency(data.currency ?? null);
      })
      .catch(() => { if (!cancelled) { setPoints([]); setError("Klarte ikke hente kurshistorikk."); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [symbol, range]);

  const geo = buildChartGeometry(points, W, H);
  const change = periodChangePercent(points);
  const up = (change ?? 0) >= 0;
  const color = up ? "#22c55e" : "#ef4444";
  const active = hover !== null ? points[hover] : points[points.length - 1];

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    setHover(nearestIndex(x, W, points.length));
  };

  return (
    <dialog
      ref={dialogRef}
      className="price-chart-dialog"
      aria-labelledby="price-chart-title"
      onClose={onClose}
      onClick={e => { if (e.target === dialogRef.current) dialogRef.current?.close(); }}
    >
      <div className="price-chart">
        <div className="price-chart-head">
          <div>
            <h2 id="price-chart-title" className="price-chart-title">{name}</h2>
            <span className="box-symbol">{symbol}</span>
          </div>
          <button className="price-chart-close" onClick={() => dialogRef.current?.close()} aria-label="Lukk graf">×</button>
        </div>

        <div className="price-chart-summary">
          {active && (
            <>
              <span className="price-chart-price">
                {active.close.toFixed(2)} {currency ?? ""}
              </span>
              <span className="price-chart-date">{fmtDate(active.t, range)}</span>
            </>
          )}
          {change !== null && (
            <span className={`price-chart-change ${up ? "pos" : "neg"}`}>
              {up ? "+" : ""}{change.toFixed(1)} % siste {RANGES.find(r => r.key === range)?.label}
            </span>
          )}
        </div>

        <div className="price-chart-ranges" role="group" aria-label="Velg periode">
          {RANGES.map(r => (
            <button
              key={r.key}
              className={`price-chart-range${r.key === range ? " active" : ""}`}
              aria-pressed={r.key === range}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="price-chart-plot">
          {loading && <div className="box-bar-wrap"><div className="box-bar-indeterminate" /></div>}
          {!loading && error && <div className="price-chart-msg">{error}</div>}
          {!loading && !error && points.length < 2 && <div className="price-chart-msg">Ingen kurshistorikk for denne perioden.</div>}
          {!loading && !error && points.length >= 2 && (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Kursutvikling for ${name}, ${change !== null ? `${change.toFixed(1)} prosent` : ""}`}
              onMouseMove={onMove}
              onMouseLeave={() => setHover(null)}
            >
              <path d={`${geo.path} L${W},${H} L0,${H} Z`} fill={color} opacity={0.08} />
              <path d={geo.path} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
              {hover !== null && geo.coords[hover] && (
                <line x1={geo.coords[hover].x} x2={geo.coords[hover].x} y1={0} y2={H}
                  stroke="rgba(255,255,255,0.35)" vectorEffect="non-scaling-stroke" />
              )}
            </svg>
          )}
          {!loading && points.length >= 2 && (
            <div className="price-chart-axis">
              <span>Lav {geo.min.toFixed(2)}</span>
              <span>Høy {geo.max.toFixed(2)}</span>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
