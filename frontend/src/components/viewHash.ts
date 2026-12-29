export type View = "dashboard" | "screener" | "scenario" | "exchange" | "favorites" | "company";

export interface ViewState {
  view: View;
  exchange: string;
  /** Yahoo symbol for the company page; "" otherwise */
  symbol: string;
}

const VALID_EXCHANGES = ["OSL", "STO", "CSE", "HEL", "ICE"];
const SYMBOL_RE = /^[A-Za-z0-9.^-]{1,15}$/;
const DEFAULT: ViewState = { view: "dashboard", exchange: "OSL", symbol: "" };

/** "#favoritter", "#screener", "#bors-STO", "#aksje-EQNR.OL" → view state; anything else → dashboard. */
export function viewFromHash(hash: string): ViewState {
  const h = decodeURIComponent(hash.replace(/^#/, ""));
  if (h === "favoritter") return { ...DEFAULT, view: "favorites" };
  if (h === "screener") return { ...DEFAULT, view: "screener" };
  if (h === "scenario") return { ...DEFAULT, view: "scenario" };
  const ex = /^bors-([A-Z]{3})$/.exec(h);
  if (ex && VALID_EXCHANGES.includes(ex[1])) return { ...DEFAULT, view: "exchange", exchange: ex[1] };
  const co = /^aksje-(.+)$/.exec(h);
  if (co && SYMBOL_RE.test(co[1])) return { ...DEFAULT, view: "company", symbol: co[1].toUpperCase() };
  return DEFAULT;
}

export function viewToHash(state: ViewState): string {
  switch (state.view) {
    case "favorites": return "#favoritter";
    case "screener": return "#screener";
    case "scenario": return "#scenario";
    case "exchange": return `#bors-${state.exchange}`;
    case "company": return companyHash(state.symbol);
    default: return "";
  }
}

export function companyHash(symbol: string): string {
  return `#aksje-${encodeURIComponent(symbol)}`;
}
