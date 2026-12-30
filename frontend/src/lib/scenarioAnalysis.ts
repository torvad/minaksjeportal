// Pure maths for the scenario tab: quality checks from Yahoo fundamentals and
// how strongly a stock has historically moved with a scenario driver (oil, gas).

export interface Fundamentals {
  returnOnEquity: number | null;
  profitMargin: number | null;
  revenueGrowth: number | null;
  debtToEbitda: number | null;
  freeCashflow: number | null;
  peRatio: number | null;
}

export interface QualityCheck {
  label: string;
  /** null = no data, so the check is skipped rather than failed */
  passed: boolean | null;
}

export interface Quality {
  passed: number;
  total: number;
  checks: QualityCheck[];
}

const num = (v: unknown): number | null => (typeof v === "number" && isFinite(v) ? v : null);

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Picks the fields we use from a Yahoo quoteSummary result (financialData, defaultKeyStatistics, summaryDetail). */
export function extractFundamentals(result: any): Fundamentals {
  const fd = result?.financialData ?? {};
  const ks = result?.defaultKeyStatistics ?? {};
  const sd = result?.summaryDetail ?? {};
  const totalDebt = num(fd.totalDebt);
  const ebitda = num(fd.ebitda);
  return {
    returnOnEquity: num(fd.returnOnEquity),
    profitMargin: num(fd.profitMargins),
    revenueGrowth: num(fd.revenueGrowth),
    debtToEbitda: totalDebt !== null && ebitda !== null && ebitda > 0 ? totalDebt / ebitda : null,
    freeCashflow: num(fd.freeCashflow),
    peRatio: num(sd.trailingPE) ?? num(ks.trailingPE),
  };
}

/** Same spirit as the screener's quality filter, shown as individual checks. */
export function qualityChecks(f: Fundamentals): Quality {
  const check = (label: string, v: number | null, ok: (x: number) => boolean): QualityCheck =>
    ({ label, passed: v === null ? null : ok(v) });
  const checks = [
    check("Avkastning på egenkapital over 10 %", f.returnOnEquity, x => x > 0.10),
    check("Positiv netto margin", f.profitMargin, x => x > 0),
    check("Voksende omsetning", f.revenueGrowth, x => x > 0),
    check("Gjeld under 3 × EBITDA", f.debtToEbitda, x => x < 3),
    check("Positiv fri kontantstrøm", f.freeCashflow, x => x > 0),
    check("P/E mellom 5 og 25", f.peRatio, x => x >= 5 && x <= 25),
  ];
  const known = checks.filter(c => c.passed !== null);
  return { passed: known.filter(c => c.passed).length, total: known.length, checks };
}

export interface PricePoint { t: number; close: number }

/** Week-over-week returns keyed by ISO week start (Monday, UTC), so two series line up. */
export function weeklyReturns(points: PricePoint[]): Map<number, number> {
  const WEEK = 7 * 24 * 3600 * 1000;
  const MONDAY_OFFSET = 4 * 24 * 3600 * 1000; // 1970-01-01 was a Thursday
  const byWeek = new Map<number, number>();
  for (const p of [...points].sort((a, b) => a.t - b.t)) {
    const week = Math.floor((p.t - MONDAY_OFFSET) / WEEK);
    byWeek.set(week, p.close); // last close of the week wins
  }
  const weeks = [...byWeek.keys()].sort((a, b) => a - b);
  const out = new Map<number, number>();
  for (let i = 1; i < weeks.length; i++) {
    const prev = byWeek.get(weeks[i - 1])!, cur = byWeek.get(weeks[i])!;
    if (weeks[i] - weeks[i - 1] === 1 && prev > 0) out.set(weeks[i], cur / prev - 1);
  }
  return out;
}

export interface Sensitivity {
  /** % move in the stock per 1 % move in the driver */
  beta: number;
  correlation: number;
  weeks: number;
}

export const MIN_WEEKS = 26;

/** Beta and correlation of the stock's weekly returns against the driver's. null if too little overlap. */
export function sensitivity(stock: PricePoint[], driver: PricePoint[]): Sensitivity | null {
  const s = weeklyReturns(stock), d = weeklyReturns(driver);
  const pairs: [number, number][] = [];
  for (const [w, r] of s) { const dr = d.get(w); if (dr !== undefined) pairs.push([r, dr]); }
  if (pairs.length < MIN_WEEKS) return null;
  const n = pairs.length;
  const mx = pairs.reduce((a, [, x]) => a + x, 0) / n;
  const my = pairs.reduce((a, [y]) => a + y, 0) / n;
  let cov = 0, vx = 0, vy = 0;
  for (const [y, x] of pairs) { cov += (x - mx) * (y - my); vx += (x - mx) ** 2; vy += (y - my) ** 2; }
  if (vx === 0 || vy === 0) return null;
  return { beta: cov / vx, correlation: cov / Math.sqrt(vx * vy), weeks: n };
}

/**
 * Does history back the list? +1 = the scenario expects winners to rise with the driver.
 * A stock "matches" when its beta has the expected sign and the link isn't noise (|corr| ≥ 0.1).
 */
/** Below this |correlation| the weekly link is too weak to say anything either way. */
export const WEAK_CORRELATION = 0.1;

export function isWeak(s: Sensitivity): boolean {
  return Math.abs(s.correlation) < WEAK_CORRELATION;
}

export function matchesScenario(impact: "winner" | "loser", winnerSign: 1 | -1, s: Sensitivity | null): boolean | null {
  if (!s) return null;
  if (isWeak(s)) return false;
  const expected = impact === "winner" ? winnerSign : -winnerSign;
  return Math.sign(s.beta) === expected;
}
