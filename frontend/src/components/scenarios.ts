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
  thesis: string;
  stocks: ScenarioStock[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "power",
    title: "Kraft blir mye dyrere (AI og datasentre)",
    thesis:
      "Etterspørselen etter strøm fra datasentre og AI vokser raskere enn ny kraftproduksjon og nett bygges ut. " +
      "Kraftprisene i Norden stiger varig, og selskap som eier produksjon eller bygger nett tjener på det. " +
      "Kraftkrevende industri uten langsiktige avtaler taper.",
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
      { symbol: "ELMRA.OL", name: "Elmera Group", exchange: "OSL", impact: "winner",
        reason: "Strømsalg til forbrukere; høyere og mer svingende priser kan gi bedre marginer, men også mer risiko." },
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
];
