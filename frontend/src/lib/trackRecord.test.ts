import { describe, it, expect } from "vitest";
import { revenueSentence, profitSentence, dividendSentence, summarizeTrackRecord, dividendsPerYear } from "./trackRecord";

const yv = (pairs: [number, number][]) => pairs.map(([year, value]) => ({ year, value }));
const years = [2021, 2022, 2023, 2024, 2025];

describe("revenueSentence", () => {
  it("describes steady growth with total change", () => {
    expect(revenueSentence(yv([[2022, 100], [2023, 110], [2024, 120], [2025, 118]])))
      .toBe("Omsetningen har økt 2 av 3 år (+18 % fra 2022 til 2025).");
    expect(revenueSentence(yv([[2023, 100], [2024, 110]]))).toBe("Omsetningen har økt hvert år siden 2023 (+10 % fra 2023 til 2024).");
    expect(revenueSentence(yv([[2024, 100], [2023, 120]]))).toMatch(/^Omsetningen har falt hvert år siden 2023 \(−17 %/);
  });
  it("says 'omtrent uendret' instead of +0 %", () => {
    expect(revenueSentence(yv([[2022, 100], [2023, 120], [2025, 100.3]]))).toBe("Omsetningen har økt 1 av 2 år (omtrent uendret fra 2022 til 2025).");
  });
  it("needs two years", () => expect(revenueSentence(yv([[2025, 1]]))).toBeNull());
});

describe("profitSentence", () => {
  it("covers all, none and mixed", () => {
    expect(profitSentence(yv([[2024, 5], [2025, 6]]))).toBe("Overskudd alle 2 årene.");
    expect(profitSentence(yv([[2024, -5], [2025, -6]]))).toBe("Underskudd alle 2 årene.");
    expect(profitSentence(yv([[2023, 5], [2024, 6], [2025, -1]]))).toBe("Overskudd 2 av 3 år, men underskudd i 2025.");
  });
});

describe("dividendSentence", () => {
  it("counts raises and cuts", () => {
    expect(dividendSentence(yv([[2021, 1], [2022, 1.2], [2023, 1.5], [2024, 1.5], [2025, 1.8]]), years))
      .toBe("Utbytte hvert år siden 2021, økt 3 ganger.");
    expect(dividendSentence(yv([[2021, 2], [2022, 3], [2023, 3], [2024, 3], [2025, 2]]), years))
      .toBe("Utbytte hvert år siden 2021, økt 1 gang og kuttet 1 gang (senest i 2025).");
  });
  it("handles gaps and none", () => {
    expect(dividendSentence(yv([[2021, 1], [2023, 1]]), years)).toBe("Utbytte i 2 av 5 år siden 2021. Ingen utbytte i 2025.");
    expect(dividendSentence([], years)).toBe("Har ikke betalt utbytte siden 2021.");
    expect(dividendSentence([], [])).toBeNull();
  });
});

describe("summarizeTrackRecord", () => {
  it("joins what is available and returns null for nothing", () => {
    expect(summarizeTrackRecord({ revenue: [], netIncome: yv([[2025, 1]]), dividends: [], dividendYears: [] })).toBe("Overskudd alle 1 årene.");
    expect(summarizeTrackRecord({ revenue: [], netIncome: [], dividends: [], dividendYears: [] })).toBeNull();
  });
});

describe("dividendsPerYear", () => {
  it("sums per complete year and ignores the current one", () => {
    const t = (iso: string) => Date.parse(iso) / 1000;
    const r = dividendsPerYear({
      a: { amount: 1, date: t("2024-05-01") }, b: { amount: 0.5, date: t("2024-11-01") },
      c: { amount: 2, date: t("2026-05-01") },
    }, 2023, 2026);
    expect(r.years).toEqual([2023, 2024, 2025]);
    expect(r.dividends).toEqual([{ year: 2024, value: 1.5 }]);
  });
});
