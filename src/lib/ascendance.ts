/*
 * Ascendance d'une personne : combien d'ancêtres sont connus dans l'arbre, et combien sont établis
 * par leur acte de naissance. Un ancêtre présent par plusieurs branches ne compte qu'une fois.
 */
import type { DonneesArbre } from "../data/individus";
import { index } from "../pages/arbre/disposition";

export type Ascendance = {
  /** Ancêtres distincts, sans la personne elle-même. */
  total: number;
  /** Ceux dont l'acte de naissance est relié. */
  avecActe: number;
  generations: number;
};

export function compterAncetres(d: DonneesArbre, id: string): Ascendance {
  const { pereMere } = index(d);
  const vus = new Set([id]);
  let rang = [id];
  let avecActe = 0;
  let generations = 0;
  while (rang.length) {
    const suivant: string[] = [];
    for (const enfant of rang) {
      const { pere, mere } = pereMere(enfant);
      for (const p of [pere, mere]) {
        if (!p || vus.has(p.id)) continue;
        vus.add(p.id);
        suivant.push(p.id);
        if (p.acteNaissanceId) avecActe++;
      }
    }
    if (suivant.length) generations++;
    rang = suivant;
  }
  return { total: vus.size - 1, avecActe, generations };
}
