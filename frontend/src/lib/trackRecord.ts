// Turns a company's last few annual figures into one short Norwegian summary:
// revenue trend, profitability and dividend history. Pure — no fetching here.

export interface YearValue { year: number; value: number }

export interface TrackRecordInput {
  revenue: YearValue[];
  netIncome: YearValue[];
  /** Dividend per share summed per calendar year (complete years only) */
  dividends: YearValue[];
  /** Calendar years covered by the dividend history, so "no dividend" is distinguishable from "no data" */
  dividendYears: number[];
}

const byYear = (xs: YearValue[]) => [...xs].filter(x => isFinite(x.value)).sort((a, b) => a.year - b.year);
const pct = (from: number, to: number) => Math.round(((to - from) / Math.abs(from)) * 100);
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n)} %`;

export function revenueSentence(revenue: YearValue[]): string | null {
  const r = byYear(revenue);
  if (r.length < 2) return null;
  const steps = r.length - 1;
  const ups = r.slice(1).filter((x, i) => x.value > r[i].value).length;
  const change = r[0].value > 0 ? pct(r[0].value, r[r.length - 1].value) : null;
  const total = change === null ? ""
    : ` (${change === 0 ? "omtrent uendret" : signed(change)} fra ${r[0].year} til ${r[r.length - 1].year})`;
  if (ups === steps) return `Omsetningen har økt hvert år siden ${r[0].year}${total}.`;
  if (ups === 0) return `Omsetningen har falt hvert år siden ${r[0].year}${total}.`;
  return `Omsetningen har økt ${ups} av ${steps} år${total}.`;
}

export function profitSentence(netIncome: YearValue[]): string | null {
  const n = byYear(netIncome);
  if (n.length === 0) return null;
  const profitable = n.filter(x => x.value > 0).length;
  if (profitable === n.length) return `Overskudd alle ${n.length} årene.`;
  if (profitable === 0) return `Underskudd alle ${n.length} årene.`;
  const last = n[n.length - 1];
  return last.value > 0
    ? `Overskudd ${profitable} av ${n.length} år, også i ${last.year}.`
    : `Overskudd ${profitable} av ${n.length} år, men underskudd i ${last.year}.`;
}

export function dividendSentence(dividends: YearValue[], years: number[]): string | null {
  if (years.length === 0) return null;
  const paid = new Map(byYear(dividends).filter(d => d.value > 0).map(d => [d.year, d.value]));
  const span = [...years].sort((a, b) => a - b);
  const paidYears = span.filter(y => paid.has(y));
  if (paidYears.length === 0) return `Har ikke betalt utbytte siden ${span[0]}.`;

  if (paidYears.length < span.length) {
    const lastYear = span[span.length - 1];
    const tail = paid.has(lastYear) ? "" : ` Ingen utbytte i ${lastYear}.`;
    return `Utbytte i ${paidYears.length} av ${span.length} år siden ${span[0]}.${tail}`;
  }

  let raised = 0, cut = 0;
  for (let i = 1; i < span.length; i++) {
    const prev = paid.get(span[i - 1])!, cur = paid.get(span[i])!;
    if (cur > prev * 1.001) raised++;
    else if (cur < prev * 0.999) cut++;
  }
  const lastCut = paid.get(span[span.length - 1])! < paid.get(span[span.length - 2] ?? span[0])! * 0.999;
  let s = `Utbytte hvert år siden ${span[0]}`;
  if (raised > 0) s += `, økt ${raised} ${raised === 1 ? "gang" : "ganger"}`;
  if (cut > 0) s += `${raised > 0 ? " og" : ","} kuttet ${cut} ${cut === 1 ? "gang" : "ganger"}`;
  if (lastCut) s += ` (senest i ${span[span.length - 1]})`;
  return s + ".";
}

/** null when there is no usable data at all. */
export function summarizeTrackRecord(input: TrackRecordInput): string | null {
  const parts = [revenueSentence(input.revenue), profitSentence(input.netIncome), dividendSentence(input.dividends, input.dividendYears)]
    .filter((s): s is string => !!s);
  return parts.length ? parts.join(" ") : null;
}

/** Sums dividend events (Yahoo chart `events.dividends`) per complete calendar year. */
export function dividendsPerYear(
  events: Record<string, { amount: number; date: number }> | undefined,
  firstYear: number,
  currentYear: number,
): { dividends: YearValue[]; years: number[] } {
  const years: number[] = [];
  for (let y = firstYear; y < currentYear; y++) years.push(y);
  const sums = new Map<number, number>();
  for (const e of Object.values(events ?? {})) {
    const y = new Date(e.date * 1000).getUTCFullYear();
    if (y >= firstYear && y < currentYear && isFinite(e.amount)) sums.set(y, (sums.get(y) ?? 0) + e.amount);
  }
  return { dividends: [...sums].map(([year, value]) => ({ year, value })), years };
}
