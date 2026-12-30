import { describe, it, expect } from "vitest";
import { averageChange, scenarioSpread, allScenarioSymbols, SCENARIOS, Scenario } from "./scenarios";

const s: Scenario = {
  id: "t", title: "T", summary: "", thesis: "", driver: { symbol: "BZ=F", label: "olje", winnerSign: -1 },
  stocks: [
    { symbol: "A", name: "A", exchange: "OSL", impact: "winner", reason: "" },
    { symbol: "B", name: "B", exchange: "OSL", impact: "winner", reason: "" },
    { symbol: "C", name: "C", exchange: "OSL", impact: "loser", reason: "" },
  ],
};

describe("scenario math", () => {
  it("averages only stocks that have a quote", () => {
    const q = new Map([["A", { symbol: "A", changePercent: 2 }], ["C", { symbol: "C", changePercent: -1 }]]);
    expect(averageChange(s.stocks, "winner", q)).toBe(2);
    expect(scenarioSpread(s, q)).toBe(3);
  });

  it("returns null without quotes", () => {
    expect(averageChange(s.stocks, "winner", new Map())).toBeNull();
    expect(scenarioSpread(s, new Map())).toBeNull();
  });

  it("every scenario has unique ids and both sides", () => {
    expect(new Set(SCENARIOS.map(x => x.id)).size).toBe(SCENARIOS.length);
    for (const sc of SCENARIOS) {
      expect(sc.stocks.some(x => x.impact === "winner")).toBe(true);
      expect(sc.stocks.some(x => x.impact === "loser")).toBe(true);
    }
    expect(allScenarioSymbols().length).toBe(new Set(allScenarioSymbols()).size);
  });
});
