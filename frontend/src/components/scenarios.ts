export type Impact = "winner" | "loser";

export interface ScenarioStock {
  symbol: string;
  name: string;
  exchange: string;
  impact: Impact;
  /** Why this company is exposed to the scenario */
  reason: string;
  /** Norwegian org. number — enables Brønnøysund data */
  orgnr?: string;
}

export interface Scenario {
  id: string;
  title: string;
  /** One line for the dashboard card */
  summary: string;
  thesis: string;
  /** Market price that drives the scenario; used to measure each stock's historical sensitivity */
  driver: {
    symbol: "BZ=F" | "TTF=F";
    label: string;
    /** +1: winners should rise when the driver rises. -1: winners should rise when it falls. */
    winnerSign: 1 | -1;
  };
  stocks: ScenarioStock[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "power",
    title: "Kraft blir mye dyrere (AI og datasentre)",
    summary: "Datasentre spiser strømmen raskere enn ny kraft og nett bygges ut.",
    thesis:
      "Etterspørselen etter strøm fra datasentre og AI vokser raskere enn ny kraftproduksjon og nett bygges ut. " +
      "Kraftprisene i Norden stiger varig, og selskap som eier produksjon eller bygger nett tjener på det. " +
      "Kraftkrevende industri uten langsiktige avtaler taper.",
    driver: { symbol: "TTF=F", label: "gassprisen (TTF)", winnerSign: 1 },
    stocks: [
      { symbol: "NHY.OL", name: "Norsk Hydro", exchange: "OSL", impact: "winner", orgnr: "914778271",
        reason: "Stor eier av vannkraft; mer verdt når prisene stiger (men bruker også mye strøm selv)." },
      { symbol: "SCATC.OL", name: "Scatec", exchange: "OSL", impact: "winner", orgnr: "990918546",
        reason: "Bygger og driver sol, vind og batterier; høyere priser gir bedre lønnsomhet på nye prosjekter." },
      { symbol: "FORTUM.HE", name: "Fortum", exchange: "HEL", impact: "winner",
        reason: "Nordisk kraftprodusent med vann- og kjernekraft; selger mye av produksjonen til markedspris." },
      { symbol: "ORSTED.CO", name: "Ørsted", exchange: "CSE", impact: "winner",
        reason: "Havvind; datasentre kjøper fornybar kraft på lange kontrakter." },
      { symbol: "VWS.CO", name: "Vestas", exchange: "CSE", impact: "winner",
        reason: "Vindturbiner; mer kraftbehov betyr flere turbiner." },
      { symbol: "NKT.CO", name: "NKT", exchange: "CSE", impact: "winner",
        reason: "Høyspentkabler; nettutbygging er flaskehalsen for nye datasentre." },
      { symbol: "ABB.ST", name: "ABB", exchange: "STO", impact: "winner",
        reason: "Strømnett, elektrifisering og kjøling til datasentre." },
      { symbol: "ELK.OL", name: "Elkem", exchange: "OSL", impact: "loser", orgnr: "911382008",
        reason: "Silisium og ferrolegeringer; svært kraftkrevende produksjon." },
      { symbol: "YAR.OL", name: "Yara", exchange: "OSL", impact: "loser", orgnr: "986228608",
        reason: "Gjødsel; høye energikostnader presser marginene." },
      { symbol: "BOL.ST", name: "Boliden", exchange: "STO", impact: "loser",
        reason: "Gruver og smelteverk; mye strøm i produksjonen." },
      { symbol: "STERV.HE", name: "Stora Enso", exchange: "HEL", impact: "loser",
        reason: "Papir og masse; energikrevende fabrikker." },
    ],
  },
  {
    id: "iran-peace",
    title: "Krigen med Iran tar slutt",
    summary: "Risikopremien på olje forsvinner, og skipsfarten i Gulfen normaliseres.",
    thesis:
      "En varig våpenhvile eller fredsavtale fjerner frykten for brudd i oljeforsyningen gjennom Hormuzstredet. " +
      "Oljeprisen faller når risikopremien forsvinner, tankrater og forsikringspremier normaliseres, og " +
      "forsvarsaksjer mister noe av krigspremien. Flyselskap og industri som bruker mye drivstoff og gass får lavere kostnader.",
    driver: { symbol: "BZ=F", label: "oljeprisen (Brent)", winnerSign: -1 },
    stocks: [
      { symbol: "NAS.OL", name: "Norwegian", exchange: "OSL", impact: "winner", orgnr: "965920358",
        reason: "Drivstoff er en av de største kostnadene; lavere oljepris slår rett inn på marginene." },
      { symbol: "FIA1S.HE", name: "Finnair", exchange: "HEL", impact: "winner",
        reason: "Lavere drivstoffpris, og luftrom i Midtøsten åpner igjen for kortere ruter til Asia." },
      { symbol: "YAR.OL", name: "Yara", exchange: "OSL", impact: "winner", orgnr: "986228608",
        reason: "Gass er hovedråvaren i gjødsel; roligere energimarked gir lavere kostnader." },
      { symbol: "ELK.OL", name: "Elkem", exchange: "OSL", impact: "winner", orgnr: "911382008",
        reason: "Energikrevende industri tjener på lavere og mer forutsigbare energipriser." },
      { symbol: "EQNR.OL", name: "Equinor", exchange: "OSL", impact: "loser", orgnr: "923609016",
        reason: "Lavere olje- og gasspris gir lavere inntekter og utbytteevne." },
      { symbol: "AKRBP.OL", name: "Aker BP", exchange: "OSL", impact: "loser", orgnr: "989795848",
        reason: "Ren oljeprodusent; svært følsom for oljeprisen." },
      { symbol: "VAR.OL", name: "Vår Energi", exchange: "OSL", impact: "loser", orgnr: "919160675",
        reason: "Olje og gass på norsk sokkel; høyt utbytte avhenger av høye priser." },
      { symbol: "FRO.OL", name: "Frontline", exchange: "OSL", impact: "loser",
        reason: "Råoljetankere; krigsrisiko og omveier har holdt ratene oppe." },
      { symbol: "OET.OL", name: "Okeanis Eco Tankers", exchange: "OSL", impact: "loser",
        reason: "Tankskip; ratene faller når seilingen i Gulfen normaliseres." },
      { symbol: "HAFNI.OL", name: "Hafnia", exchange: "OSL", impact: "loser",
        reason: "Produkttankere; færre omveier betyr mindre etterspørsel etter skip." },
      { symbol: "KOG.OL", name: "Kongsberg Gruppen", exchange: "OSL", impact: "loser", orgnr: "943753709",
        reason: "Forsvar; mindre akutt krigsrisiko kan ta noe av premien ut av kursen (Ukraina og NATO-budsjetter består)." },
      { symbol: "SAAB-B.ST", name: "Saab", exchange: "STO", impact: "loser",
        reason: "Forsvar; samme logikk som Kongsberg, men langsiktige kontrakter demper fallet." },
    ],
  },
];

export interface QuoteLike {
  symbol: string;
  changePercent: number;
}

/** Average change today for one side of a scenario; null when no quotes are available. */
export function averageChange(stocks: ScenarioStock[], impact: Impact, quotes: Map<string, QuoteLike>): number | null {
  const changes = stocks
    .filter(s => s.impact === impact)
    .map(s => quotes.get(s.symbol)?.changePercent)
    .filter((c): c is number => typeof c === "number" && isFinite(c));
  if (changes.length === 0) return null;
  return changes.reduce((a, b) => a + b, 0) / changes.length;
}

/** "Is the market pricing the scenario in today?" — winners' average minus losers' average. */
export function scenarioSpread(s: Scenario, quotes: Map<string, QuoteLike>): number | null {
  const w = averageChange(s.stocks, "winner", quotes);
  const l = averageChange(s.stocks, "loser", quotes);
  return w === null || l === null ? null : w - l;
}

export function allScenarioSymbols(): string[] {
  return [...new Set(SCENARIOS.flatMap(s => s.stocks.map(st => st.symbol)))];
}
