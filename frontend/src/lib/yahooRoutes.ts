// Maps the public /api/yahoo/<route> URLs to Yahoo calls, validating every
// query param at the boundary. Same contract as the old Express server.

const VALID_EXCHANGES = new Set(["OSL", "STO", "CSE", "HEL", "ICE"]);
const VALID_SCREENER_TYPES = new Set(["quality", "growth", "dividend"]);
const PRICE_HISTORY_RANGES = new Set(["1mo", "6mo", "1y", "5y", "10y"]);
const SYMBOL_RE = /^[A-Za-z0-9.-]{1,15}$/;
/** Brent crude and Dutch TTF gas — the only drivers a scenario may ask for. */
export const SCENARIO_DRIVERS = new Set(["BZ=F", "TTF=F"]);
/** Heavy routes (dozens of upstream calls) whose data changes slowly get a longer CDN cache. */
export const SLOW_ROUTES = new Set(["scenario-analysis", "track-records"]);

export type YahooCall =
  | { tool: string; args: Record<string, unknown> }
  | { empty: Record<string, unknown> }
  | { badRequest: string };

function exchange(q: URLSearchParams) {
  const e = q.get("exchange") || "OSL";
  return VALID_EXCHANGES.has(e) ? e : "OSL";
}

function symbols(q: URLSearchParams) {
  return (q.get("symbols") || "").split(",").map(s => s.trim()).filter(s => SYMBOL_RE.test(s));
}

/** null = unknown route (404). */
export function resolveYahooRoute(route: string, q: URLSearchParams): YahooCall | null {
  switch (route) {
    case "all-quotes": return { tool: "get_all_oslo_quotes", args: { exchange: exchange(q) } };
    case "all-financials": return { tool: "get_all_oslo_financials", args: { exchange: exchange(q) } };
    case "all-volume": return { tool: "get_all_oslo_volume", args: { exchange: exchange(q) } };
    case "all-valuation": return { tool: "get_all_oslo_valuation", args: { exchange: exchange(q) } };
    case "quotes": return { tool: "get_yahoo_quotes", args: {} };
    case "top-volume": return { tool: "get_top_volume", args: { count: 15 } };
    case "top-yields": return { tool: "get_top_yields", args: { count: 10 } };
    case "top-pe": return { tool: "get_top_pe", args: { count: 10 } };
    case "top-ps": return { tool: "get_top_ps", args: { count: 10 } };
    case "top-pb": return { tool: "get_top_pb", args: { count: 10 } };
    case "fx": return { tool: "get_fx_rates", args: {} };
    case "indices": return { tool: "get_index_quotes", args: {} };
    case "screener": {
      const t = q.get("type") || "quality";
      return { tool: "get_nordic_screener", args: { type: VALID_SCREENER_TYPES.has(t) ? t : "quality" } };
    }
    case "quotes-by-symbols": {
      const s = symbols(q);
      return s.length ? { tool: "get_quotes_by_symbols", args: { symbols: s } } : { empty: { quotes: [], fetchedAt: Date.now() } };
    }
    case "historical-returns": {
      const s = symbols(q);
      return s.length ? { tool: "get_historical_returns", args: { symbols: s } } : { empty: { returns: [], fetchedAt: Date.now() } };
    }
    case "price-history": {
      const symbol = (q.get("symbol") || "").trim();
      const range = q.get("range") || "1y";
      if (!SYMBOL_RE.test(symbol)) return { badRequest: "Invalid symbol" };
      if (!PRICE_HISTORY_RANGES.has(range)) return { badRequest: "Invalid range" };
      return { tool: "get_price_history", args: { symbol, range } };
    }
    case "track-records": {
      const s = symbols(q).slice(0, 40);
      return s.length ? { tool: "get_track_records", args: { symbols: s } } : { empty: { records: [], fetchedAt: Date.now() } };
    }
    case "scenario-analysis": {
      const s = symbols(q).slice(0, 25);
      const driver = q.get("driver") || "";
      if (!SCENARIO_DRIVERS.has(driver)) return { badRequest: "Invalid driver" };
      return s.length ? { tool: "get_scenario_analysis", args: { symbols: s, driver } } : { badRequest: "No symbols" };
    }
    default: return null;
  }
}
