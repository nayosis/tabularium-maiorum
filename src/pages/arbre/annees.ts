/*
 * Échelle des années : chaque case est placée à la hauteur de l'année de naissance (le temps descend).
 * Les colonnes ne changent pas. Sans date, l'année est estimée d'après les proches affichés ; deux cases
 * qui se gêneraient sont décalées vers le bas, `temps.y` gardant la hauteur de la vraie année.
 */
import { BOITE, RANG, type Lien, type Noeud, type Personne } from "./disposition";
import type { LienCouple } from "./famille";

/** Écart moyen entre un parent et son enfant, pour les estimations. */
export const GENERATION = 30;
const MARGE = 28;

type Disposition = { noeuds: Noeud[]; liens: Lien[]; couples: LienCouple[] };
export type Echelle = { min: number; max: number; y: (annee: number) => number };

const an = (d: string | null) => (d ? +d.slice(0, 4) : null);
const cleDe = (n: Noeud) => n.personne?.id ?? n.cle;

/** Année connue (ou milieu de la plage) ; null si la date manque ou n'a qu'une borne (« avant », « après »). */
function anneeConnue(p: Personne | null) {
  const min = an(p?.naissanceMin ?? null);
  const max = an(p?.naissanceMax ?? null);
  return min !== null && max !== null ? { annee: (min + max) / 2, min, max } : null;
}

/** Une estimation respecte ce qu'on sait : « avant 1790 », « après 1790 », décès. */
function borner(annee: number, p: Personne | null) {
  const min = an(p?.naissanceMin ?? null);
  const maxs = [an(p?.naissanceMax ?? null), an(p?.decesMax ?? null)].filter((x): x is number => x !== null);
  let a = annee;
  if (min !== null) a = Math.max(a, min);
  if (maxs.length) a = Math.min(a, ...maxs);
  return a;
}

/** Année de chaque personne affichée (clé : id, ou clé de la case vide). Null si aucune date n'est connue. */
function calculerAnnees(noeuds: Noeud[], liens: Lien[]) {
  const annees = new Map<string, number>();
  for (const n of noeuds) {
    const c = anneeConnue(n.personne);
    if (c) annees.set(cleDe(n), c.annee);
  }
  if (!annees.size) return null;

  const parCle = new Map(noeuds.map((n) => [cleDe(n), n]));
  const enfants = Map.groupBy(liens, (l) => cleDe(l.parent));
  const parents = Map.groupBy(liens, (l) => cleDe(l.enfant));
  // De proche en proche, à partir des dates connues.
  for (let suite = true; suite; ) {
    const trouves = new Map<string, number>();
    for (const [cle, n] of parCle) {
      if (annees.has(cle)) continue;
      const e = (enfants.get(cle) ?? []).map((l) => annees.get(cleDe(l.enfant))).filter((x) => x !== undefined);
      const p = (parents.get(cle) ?? []).map((l) => annees.get(cleDe(l.parent))).filter((x) => x !== undefined);
      const avis = [...(e.length ? [Math.min(...e) - GENERATION] : []), ...(p.length ? [Math.max(...p) + GENERATION] : [])];
      if (avis.length) trouves.set(cle, borner(avis.reduce((s, x) => s + x, 0) / avis.length, n.personne));
    }
    for (const [cle, a] of trouves) annees.set(cle, a);
    suite = trouves.size > 0;
  }
  // Case reliée à aucune date : d'après sa génération.
  const repere = noeuds.find((n) => annees.has(cleDe(n)))!;
  for (const [cle, n] of parCle) {
    if (!annees.has(cle)) annees.set(cle, borner(annees.get(cleDe(repere))! + ((n.y - repere.y) / RANG) * GENERATION, n.personne));
  }
  return annees;
}

export function placerParAnnees(d: Disposition, pixelsParAn: number): Disposition & { echelle: Echelle | null } {
  const annees = calculerAnnees(d.noeuds, d.liens);
  if (!annees) return { ...d, echelle: null };
  const racine = d.noeuds.find((n) => n.racine) ?? d.noeuds[0];
  const origine = annees.get(cleDe(racine))!;
  const y = (annee: number) => (annee - origine) * pixelsParAn;

  const nouveaux = new Map<Noeud, Noeud>();
  for (const n of d.noeuds) {
    const annee = annees.get(cleDe(n))!;
    const connue = anneeConnue(n.personne);
    nouveaux.set(n, { ...n, y: y(annee), temps: { annee, y: y(annee), plage: connue && connue.min !== connue.max ? { min: connue.min, max: connue.max } : null, estimee: !connue } });
  }
  // Du plus ancien au plus récent : descendre une case tant qu'elle en touche une autre.
  const poses: Noeud[] = [];
  for (const n of [...nouveaux.values()].sort((a, b) => a.y - b.y)) {
    for (let gene = true; gene; ) {
      gene = false;
      for (const p of poses) {
        if (Math.abs(p.x - n.x) < BOITE.l + 8 && Math.abs(p.y - n.y) < BOITE.h + MARGE - 0.01) {
          n.y = p.y + BOITE.h + MARGE;
          gene = true;
        }
      }
    }
    poses.push(n);
  }

  const valeurs = [...annees.values()];
  return {
    noeuds: d.noeuds.map((n) => nouveaux.get(n)!),
    liens: d.liens.map((l) => ({ ...l, parent: nouveaux.get(l.parent)!, enfant: nouveaux.get(l.enfant)! })),
    couples: d.couples.map((c) => ({ a: nouveaux.get(c.a)!, b: nouveaux.get(c.b)! })),
    echelle: { min: Math.min(...valeurs), max: Math.max(...valeurs), y },
  };
}

/** Écart entre deux lignes d'années pour qu'elles restent lisibles (`pixels` : hauteur d'une année à l'écran). */
export const pasAnnees = (pixels: number) => [5, 10, 25, 50, 100].find((p) => p * pixels >= 24) ?? 200;
