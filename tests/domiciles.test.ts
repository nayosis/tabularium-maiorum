import { expect, test } from "bun:test";
import { domicilesParcours, lieuxHabites, periode, type ReleveDomicile } from "../src/lib/domiciles";

const lieux = ["Angers", "Brissac", "Saumur"].map((nom) => ({ id: nom, nom, departement: "49", latitude: 47, longitude: 0 }));
let n = 0;
const releve = (domicile: string | null, acteDate: string | null, plus: Partial<ReleveDomicile> = {}): ReleveDomicile => ({
  id: `r${++n}`, acteId: `a${n}`, acteTitre: `Acte ${n}`, acteNature: "acte", acteType: "naissance", acteDate, acteLieuId: "Saumur", role: "père", domicile,
  militaire: null, naissance: null, mariage: null, deces: null, ...plus,
});
const resume = (rs: ReleveDomicile[]) => lieuxHabites(rs, lieux).map((s) => [periode(s), s.texte, s.lieu?.id ?? null]);

test("dans l'ordre des dates, mentions identiques réunies, retour gardé à part", () => {
  const rs = [releve("Angers", "1900"), releve("Brissac", "12/05/1890"), releve("brissac", "3/2/1895"), releve("Brissac", "1910"), releve(null, "1911"), releve("Angers, rue Basse", null)];
  expect(resume(rs)).toEqual([
    ["12/05/1890 → 3/2/1895", "Brissac", "Brissac"],
    ["1900", "Angers", "Angers"],
    ["1910", "Brissac", "Brissac"],
    ["", "Angers, rue Basse", "Angers"],
  ]);
  expect(lieuxHabites(rs, lieux)[0].sources).toHaveLength(2);
});

test("« en cette commune » : le lieu de l'acte ; hameau inconnu : pas de commune inventée", () => {
  expect(resume([releve("en cette commune", "1850"), releve("La Haye", "1860")])).toEqual([
    ["1850", "en cette commune", "Saumur"],
    ["1860", "La Haye", null],
  ]);
});

test("registre matricule et ligne de table", () => {
  const matricule = releve(null, "1897", { acteType: "matricule", militaire: { adresses: [{ date: "1901", lieu: "Angers" }] } });
  const table = releve("Brissac", "1873-1882", { acteNature: "index", role: "défunt", deces: "4/6/1880" });
  expect(resume([matricule, table])).toEqual([["4/6/1880", "Brissac", "Brissac"], ["1901", "Angers", "Angers"]]);
  expect(domicilesParcours(lieuxHabites([matricule], lieux))).toEqual([{ date: "1901", lieu: "Angers", lieuId: "Angers", min: "1901-01-01" }]);
});
