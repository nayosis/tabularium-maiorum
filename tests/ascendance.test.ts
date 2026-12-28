import { expect, test } from "bun:test";
import type { DonneesArbre } from "../src/data/individus";
import { compterAncetres } from "../src/lib/ascendance";

const donnees = (liens: [string, string][], actes: string[] = []) => {
  const ids = [...new Set(liens.flat())];
  return {
    personnes: ids.map((id) => ({ id, sexe: id.endsWith("m") ? "F" : "M", acteNaissanceId: actes.includes(id) ? "acte" : null })),
    filiations: liens.map(([enfantId, parentId]) => ({ enfantId, parentId, type: "biologique" })),
    couples: [],
  } as unknown as DonneesArbre;
};

test("ancêtres, avec ou sans acte de naissance, sans compter la personne", () => {
  const d = donnees([["moi", "p"], ["moi", "m"], ["p", "pp"], ["p", "pm"]], ["moi", "p", "pm"]);
  expect(compterAncetres(d, "moi")).toEqual({ total: 4, avecActe: 2, generations: 2 });
  expect(compterAncetres(d, "pp")).toEqual({ total: 0, avecActe: 0, generations: 0 });
});

test("ancêtre par plusieurs branches : compté une fois ; boucle de saisie sans blocage", () => {
  const d = donnees([["moi", "p"], ["moi", "m"], ["p", "commun"], ["m", "commun"]], ["commun"]);
  expect(compterAncetres(d, "moi")).toEqual({ total: 3, avecActe: 1, generations: 2 });
  expect(compterAncetres(donnees([["a", "b"], ["b", "a"]]), "a").total).toBe(1);
});
