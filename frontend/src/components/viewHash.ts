export type View = "dashboard" | "screener" | "exchange" | "favorites";

const VALID_EXCHANGES = ["OSL", "STO", "CSE", "HEL", "ICE"];
const DEFAULT = { view: "dashboard" as View, exchange: "OSL" };

/** "#favoritter" → favorites, "#screener" → screener, "#bors-STO" → exchange STO, else dashboard. */
export function viewFromHash(hash: string): { view: View; exchange: string } {
  const h = hash.replace(/^#/, "");
  if (h === "favoritter") return { ...DEFAULT, view: "favorites" };
  if (h === "screener") return { ...DEFAULT, view: "screener" };
  const m = /^bors-([A-Z]{3})$/.exec(h);
  if (m && VALID_EXCHANGES.includes(m[1])) return { view: "exchange", exchange: m[1] };
  return DEFAULT;
}

export function viewToHash(view: View, exchange: string): string {
  switch (view) {
    case "favorites": return "#favoritter";
    case "screener": return "#screener";
    case "exchange": return `#bors-${exchange}`;
    default: return "";
  }
}
