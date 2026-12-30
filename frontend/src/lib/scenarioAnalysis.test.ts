import { describe, it, expect } from "vitest";
import { extractFundamentals, qualityChecks, weeklyReturns, sensitivity, matchesScenario, PricePoint } from "./scenarioAnalysis";

const DAY = 24 * 3600 * 1000;
const MONDAY = Date.UTC(2025, 0, 6); // a Monday

/** Weekly series from a list of weekly returns, starting at 100. */
function series(returns: number[]): PricePoint[] {
  let p = 100;
  const pts = [{ t: MONDAY, close: p }];
  returns.forEach((r, i) => { p *= 1 + r; pts.push({ t: MONDAY + (i + 1) * 7 * DAY, close: p }); });
  return pts;
}

const driverReturns = Array.from({ length: 52 }, (_, i) => Math.sin(i) * 0.03);

describe("quality", () => {
  it("extracts fields and computes debt/EBITDA", () => {
    const f = extractFundamentals({ financialData: { returnOnEquity: 0.2, totalDebt: 100, ebitda: 50, profitMargins: 0.1 }, summaryDetail: { trailingPE: 12 } });
    expect(f.debtToEbitda).toBe(2);
    expect(f.peRatio).toBe(12);
    expect(f.revenueGrowth).toBeNull();
  });

  it("skips checks without data instead of failing them", () => {
    const q = qualityChecks({ returnOnEquity: 0.2, profitMargin: -0.1, revenueGrowth: null, debtToEbitda: null, freeCashflow: null, peRatio: null });
    expect(q).toMatchObject({ passed: 1, total: 2 });
  });

  it("does not divide by negative EBITDA", () => {
    expect(extractFundamentals({ financialData: { totalDebt: 100, ebitda: -5 } }).debtToEbitda).toBeNull();
  });
});

describe("sensitivity", () => {
  it("weekly returns line up by week and skip gaps", () => {
    const r = weeklyReturns([{ t: MONDAY, close: 100 }, { t: MONDAY + 7 * DAY, close: 110 }, { t: MONDAY + 21 * DAY, close: 121 }]);
    expect([...r.values()]).toEqual([expect.closeTo(0.1, 6)]);
  });

  it("recovers a known beta", () => {
    const s = sensitivity(series(driverReturns.map(r => 2 * r)), series(driverReturns))!;
    expect(s.beta).toBeCloseTo(2, 1);
    expect(s.correlation).toBeCloseTo(1, 2);
  });

  it("needs at least half a year of overlap", () => {
    expect(sensitivity(series(driverReturns.slice(0, 10)), series(driverReturns))).toBeNull();
  });

  it("matches scenario direction", () => {
    const pos = { beta: 0.8, correlation: 0.5, weeks: 52 };
    expect(matchesScenario("loser", -1, pos)).toBe(true);   // oil producer loses when oil falls
    expect(matchesScenario("winner", -1, pos)).toBe(false);
    expect(matchesScenario("winner", 1, { beta: 0.1, correlation: 0.05, weeks: 52 })).toBe(false); // noise
    expect(matchesScenario("winner", 1, null)).toBeNull();
  });
});
