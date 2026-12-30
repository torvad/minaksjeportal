import { describe, it, expect } from "vitest";
import { resolveYahooRoute } from "./yahooRoutes";

const q = (s = "") => new URLSearchParams(s);

describe("resolveYahooRoute", () => {
  it("maps routes to tools with defaults", () => {
    expect(resolveYahooRoute("all-quotes", q("exchange=STO"))).toEqual({ tool: "get_all_oslo_quotes", args: { exchange: "STO" } });
    expect(resolveYahooRoute("all-quotes", q("exchange=XXX"))).toEqual({ tool: "get_all_oslo_quotes", args: { exchange: "OSL" } });
    expect(resolveYahooRoute("screener", q("type=evil"))).toEqual({ tool: "get_nordic_screener", args: { type: "quality" } });
  });

  it("filters invalid symbols and short-circuits when none remain", () => {
    expect(resolveYahooRoute("quotes-by-symbols", q("symbols=EQNR.OL,<script>"))).toEqual({ tool: "get_quotes_by_symbols", args: { symbols: ["EQNR.OL"] } });
    expect(resolveYahooRoute("quotes-by-symbols", q("symbols="))).toMatchObject({ empty: { quotes: [] } });
  });

  it("rejects bad price-history input", () => {
    expect(resolveYahooRoute("price-history", q("symbol=../x&range=1y"))).toEqual({ badRequest: "Invalid symbol" });
    expect(resolveYahooRoute("price-history", q("symbol=EQNR.OL&range=99y"))).toEqual({ badRequest: "Invalid range" });
  });

  it("scenario-analysis only accepts known drivers and caps symbols", () => {
    expect(resolveYahooRoute("scenario-analysis", q("symbols=EQNR.OL&driver=BZ%3DF"))).toEqual({ tool: "get_scenario_analysis", args: { symbols: ["EQNR.OL"], driver: "BZ=F" } });
    expect(resolveYahooRoute("scenario-analysis", q("symbols=EQNR.OL&driver=AAPL"))).toEqual({ badRequest: "Invalid driver" });
    expect(resolveYahooRoute("scenario-analysis", q("driver=BZ%3DF"))).toEqual({ badRequest: "No symbols" });
    const many = Array.from({ length: 40 }, (_, i) => `S${i}.OL`).join(",");
    const r = resolveYahooRoute("scenario-analysis", q(`symbols=${many}&driver=TTF%3DF`));
    expect(r && "args" in r && (r.args.symbols as string[]).length).toBe(25);
  });

  it("returns null for unknown routes", () => {
    expect(resolveYahooRoute("nope", q())).toBeNull();
  });
});
