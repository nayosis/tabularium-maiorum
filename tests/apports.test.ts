import { describe, expect, test } from "bun:test";
import { apportsReleves, phraseApport, type SujetApports } from "../src/lib/apports";
import { analyserDate } from "../src/lib/dates";
import type { ReleveSynthese } from "../src/lib/synthese";

const fiche = (naissance: string | null, plus: Partial<SujetApports> = {}): SujetApports => {
  const b = analyserDate(naissance);
  return { naissance, naissanceMin: b?.min ?? null, naissanceMax: b?.max ?? null, naissanceLieuId: "l", deces: null, decesMin: null, decesMax: null, decesLieuId: "l", ...plus };
};
let n = 0;
const releve = (naissance: string | null, plus: Partial<ReleveSynthese> = {}): ReleveSynthese => {
  const b = analyserDate(naissance);
  n++;
  return {
    id: `r${n}`, acteId: `a${n}`, acteTitre: `Acte ${n}`, acteType: "mariage", acteDate: null, acteDateMax: null, acteLieuId: null, acteLieuNom: null, role: "époux",
    nom: null, nomEcrit: null, prenoms: null, prenomsEcrits: null, sexe: null, profession: null, naissance, naissanceMin: b?.min ?? null, naissanceMax: b?.max ?? null,
    naissanceLieu: null, deces: null, decesMin: null, decesMax: null, decesLieu: null, ...plus,
  };
};
const date = (f: string | null, ...rs: (string | null)[]) => apportsReleves(fiche(f), rs.map((r) => releve(r)))[0];

describe("apportsReleves", () => {
  test("date absente de la fiche", () => {
    const a = date(null, "12/03/1820");
    expect(a).toMatchObject({ champ: "naissance", absent: true, discordant: false });
    expect(phraseApport(a)).toBe("Naissance : 12/03/1820 (absente de la fiche)");
  });

  test("date plus précise que la fiche", () => {
    for (const f of ["1820", "mars 1820", "vers 1821", "avant 1825"]) expect(date(f, "12/03/1820")).toMatchObject({ absent: false });
  });

  test("rien à signaler : même date, moins précise, ou contradictoire", () => {
    expect(date("12/03/1820", "12/03/1820")).toBeUndefined();
    expect(date("12/03/1820", "1820")).toBeUndefined();
    expect(date("1820", "12/03/1821")).toBeUndefined();
  });

  test("la date la plus précise est retenue ; désaccord signalé", () => {
    expect(date(null, "vers 1820", "12/03/1820")).toMatchObject({ discordant: false, proposition: { valeur: "12/03/1820" } });
    expect(date(null, "12/03/1820", "13/03/1820").discordant).toBe(true);
  });

  test("lieu manquant, lu ou déduit de l'acte ; lieu déjà sur la fiche ignoré", () => {
    const lu = releve(null, { naissanceLieu: "Brissac" });
    const acte = releve(null, { role: "défunt", acteType: "deces", acteLieuId: "s", acteLieuNom: "Saumur" });
    expect(apportsReleves(fiche("1820", { naissanceLieuId: null, decesLieuId: null }), [lu, acte]).map((a) => [a.champ, a.proposition.valeur])).toEqual([
      ["naissanceLieu", "Brissac"],
      ["decesLieu", "Saumur"],
    ]);
    expect(apportsReleves(fiche("1820"), [lu, acte])).toEqual([]);
  });

  test("âge contredit par l'acte de naissance : écarté", () => {
    const naissance = releve("01/03/1785", { role: "enfant", acteType: "naissance", acteDate: "01/03/1785", acteDateMax: "1785-03-01" });
    const [a] = apportsReleves(fiche(null), [releve("12/05/1790"), naissance]);
    expect(a).toMatchObject({ discordant: false, proposition: { valeur: "01/03/1785" } });
  });
});
