import { describe, expect, test } from "bun:test";
import { actesAPortee, type SujetPortee } from "../src/lib/actesAPortee";
import { analyserDate } from "../src/lib/dates";

const sujet = (naissance: string | null, plus: Partial<SujetPortee> = {}): SujetPortee => {
  const b = analyserDate(naissance);
  return {
    naissanceMin: b?.min ?? null, naissanceMax: b?.max ?? null, naissanceLieu: "Nueil-sous-Faye", acteNaissanceId: null,
    decesMin: null, decesMax: null, decesLieu: null, acteDecesId: null, ...plus,
  };
};

describe("actesAPortee", () => {
  test("jour exact et lieu connus, sans acte", () => {
    for (const d of ["12/03/1819", "12 mars 1819", "3 brumaire an IV"]) expect(actesAPortee(sujet(d)).naissance).toBe(true);
  });

  test("date imprécise ou absente", () => {
    for (const d of ["1819", "mars 1819", "vers 1819", "vers 12/03/1819", "avant 12/03/1819", "après 1819", "entre 1818 et 1820", "brumaire an IV", "vers 1819 (8 jours le 12/03/1819)", null])
      expect(actesAPortee(sujet(d)).naissance).toBe(false);
  });

  test("lieu manquant ou acte déjà relié", () => {
    expect(actesAPortee(sujet("12/03/1819", { naissanceLieu: null })).naissance).toBe(false);
    expect(actesAPortee(sujet("12/03/1819", { acteNaissanceId: "a1" })).naissance).toBe(false);
  });

  test("décès : même règle, indépendante de la naissance", () => {
    const deces = { decesMin: "1890-05-02", decesMax: "1890-05-02", decesLieu: "Saumur" };
    expect(actesAPortee(sujet("1819", deces))).toEqual({ naissance: false, deces: true });
    expect(actesAPortee(sujet("1819", { ...deces, acteDecesId: "a2" })).deces).toBe(false);
  });
});
