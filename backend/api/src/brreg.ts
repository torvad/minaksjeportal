// Brønnøysundregistrene (data.brreg.no) — free, open API, Norwegian companies only.
// Company data changes rarely, so responses are cached for a day.

export interface BrregRole {
  role: string;
  name: string;
}

export interface BrregCompany {
  orgnr: string;
  name: string;
  orgForm: string;
  employees: number | null;
  municipality: string;
  industry: string;
  founded: string;
  website: string;
  roles: BrregRole[];
}

const ORGNR_RE = /^\d{9}$/;
const BRREG_BASE = "https://data.brreg.no/enhetsregisteret/api/enheter";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const KEY_ROLES = new Set(["DAGL", "LEDE", "NEST", "MEDL"]);

export function isValidOrgnr(orgnr: string): boolean {
  return ORGNR_RE.test(orgnr);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toBrregCompany(enhet: any, roller: any): BrregCompany {
  const roles: BrregRole[] = [];
  for (const group of roller?.rollegrupper ?? []) {
    for (const r of group.roller ?? []) {
      if (r.avregistrert || !KEY_ROLES.has(r.type?.kode)) continue;
      const n = r.person?.navn;
      const name = n ? [n.fornavn, n.mellomnavn, n.etternavn].filter(Boolean).join(" ") : r.enhet?.navn?.join?.(" ");
      if (name) roles.push({ role: r.type?.beskrivelse ?? r.type?.kode, name });
    }
  }
  return {
    orgnr: String(enhet?.organisasjonsnummer ?? ""),
    name: enhet?.navn ?? "",
    orgForm: enhet?.organisasjonsform?.beskrivelse ?? "",
    employees: typeof enhet?.antallAnsatte === "number" ? enhet.antallAnsatte : null,
    municipality: enhet?.forretningsadresse?.kommune ?? "",
    industry: enhet?.naeringskode1?.beskrivelse ?? "",
    founded: enhet?.stiftelsesdato ?? "",
    website: enhet?.hjemmeside ?? "",
    roles,
  };
}

const cache = new Map<string, { expires: number; body: BrregCompany }>();

export async function fetchBrregCompany(orgnr: string, fetchFn: typeof fetch = fetch): Promise<BrregCompany | null> {
  const hit = cache.get(orgnr);
  if (hit && hit.expires > Date.now()) return hit.body;
  const [enhetRes, rollerRes] = await Promise.all([
    fetchFn(`${BRREG_BASE}/${orgnr}`),
    fetchFn(`${BRREG_BASE}/${orgnr}/roller`),
  ]);
  if (enhetRes.status === 404) return null;
  if (!enhetRes.ok) throw new Error(`Brreg ${enhetRes.status}`);
  const enhet = await enhetRes.json();
  const roller = rollerRes.ok ? await rollerRes.json() : null;
  const body = toBrregCompany(enhet, roller);
  cache.set(orgnr, { expires: Date.now() + CACHE_TTL_MS, body });
  return body;
}
