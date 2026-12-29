import { describe, it, expect, vi } from "vitest";
import { isValidOrgnr, toBrregCompany, fetchBrregCompany } from "./brreg.js";

describe("isValidOrgnr", () => {
  it("accepts nine digits only", () => {
    expect(isValidOrgnr("914778271")).toBe(true);
    expect(isValidOrgnr("91477827")).toBe(false);
    expect(isValidOrgnr("91477827a")).toBe(false);
    expect(isValidOrgnr("../roller")).toBe(false);
  });
});

describe("toBrregCompany", () => {
  it("keeps CEO and board, skips deregistered and other roles", () => {
    const c = toBrregCompany(
      { organisasjonsnummer: "914778271", navn: "Norsk Hydro ASA", antallAnsatte: 397,
        organisasjonsform: { beskrivelse: "Allmennaksjeselskap" }, forretningsadresse: { kommune: "OSLO" } },
      { rollegrupper: [{ roller: [
        { type: { kode: "DAGL", beskrivelse: "Daglig leder" }, person: { navn: { fornavn: "Eivind", etternavn: "Kallevik" } } },
        { type: { kode: "LEDE", beskrivelse: "Styrets leder" }, avregistrert: true, person: { navn: { fornavn: "Old", etternavn: "Boss" } } },
        { type: { kode: "REVI", beskrivelse: "Revisor" }, enhet: { navn: ["KPMG AS"] } },
      ] }] },
    );
    expect(c.name).toBe("Norsk Hydro ASA");
    expect(c.employees).toBe(397);
    expect(c.roles).toEqual([{ role: "Daglig leder", name: "Eivind Kallevik" }]);
  });

  it("tolerates missing data", () => {
    const c = toBrregCompany({}, null);
    expect(c.roles).toEqual([]);
    expect(c.employees).toBeNull();
  });
});

describe("fetchBrregCompany", () => {
  it("returns null for unknown orgnr", async () => {
    const f = vi.fn().mockResolvedValue({ status: 404, ok: false });
    expect(await fetchBrregCompany("000000000", f as unknown as typeof fetch)).toBeNull();
  });
});
