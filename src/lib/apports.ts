/*
 * Ce que les relevés d'une personne apportent de plus que sa fiche : date ou lieu de naissance / décès
 * absents de la fiche, ou date plus précise. Une valeur qui contredit la fiche n'est pas un apport.
 */
import type { Individu } from "../db/schema";
import { afficherDate } from "./dates";
import { propositions, type Proposition, type ReleveSynthese } from "./synthese";

export type ChampApport = "naissance" | "naissanceLieu" | "deces" | "decesLieu";

export type Apport = {
  champ: ChampApport;
  /** Rien sur la fiche ; sinon la fiche a une date, moins précise. */
  absent: boolean;
  proposition: Proposition;
  /** Les relevés donnent aussi d'autres valeurs, inconciliables avec celle-ci. */
  discordant: boolean;
};

export type SujetApports = Pick<
  Individu,
  "naissance" | "naissanceMin" | "naissanceMax" | "naissanceLieuId" | "deces" | "decesMin" | "decesMax" | "decesLieuId"
>;

type Plage = { min: string; max: string };
/** Borne ouverte = très loin : « avant 1790 » contient « 1785 ». */
const plage = (min?: string | null, max?: string | null): Plage => ({ min: min ?? "0000-01-01", max: max ?? "9999-12-31" });
const jours = (p: Plage) => Date.parse(p.max) - Date.parse(p.min);
const contient = (a: Plage, b: Plage) => a.min <= b.min && b.max <= a.max;
const disjointes = (a: Plage, b: Plage) => a.max < b.min || b.max < a.min;

export function apportsReleves(fiche: SujetApports, releves: ReleveSynthese[]): Apport[] {
  const ps = propositions(releves).filter((p) => !p.incompatible);
  const res: Apport[] = [];
  for (const quoi of ["naissance", "deces"] as const) {
    const actuelle = plage(fiche[`${quoi}Min`], fiche[`${quoi}Max`]);
    const absent = !fiche[quoi]?.trim() && !fiche[`${quoi}Min`] && !fiche[`${quoi}Max`];
    const dates = ps
      .filter((p) => p.champ === quoi)
      .map((p) => ({ p, plage: plage(p.patch?.[`${quoi}Min`], p.patch?.[`${quoi}Max`]) }))
      .filter((d) => absent || (contient(actuelle, d.plage) && jours(d.plage) < jours(actuelle)))
      .sort((a, b) => jours(a.plage) - jours(b.plage));
    if (dates.length) {
      const [meilleure, ...autres] = dates;
      res.push({ champ: quoi, absent, proposition: meilleure.p, discordant: autres.some((a) => disjointes(a.plage, meilleure.plage)) });
    }
    if (!fiche[`${quoi}LieuId`]) {
      const lieux = ps.filter((p) => p.champ === `${quoi}Lieu`).sort((a, b) => b.sources.length - a.sources.length);
      if (lieux.length) res.push({ champ: `${quoi}Lieu`, absent: true, proposition: lieux[0], discordant: lieux.length > 1 });
    }
  }
  return res;
}

export const LIBELLES_APPORT: Record<ChampApport, string> = {
  naissance: "naissance",
  naissanceLieu: "lieu de naissance",
  deces: "décès",
  decesLieu: "lieu de décès",
};

export const valeurApport = (a: Apport) => (a.proposition.lieu ? a.proposition.valeur : afficherDate(a.proposition.valeur));

/** « Naissance : 12/03/1820 (absente de la fiche) » */
export const phraseApport = (a: Apport) => {
  const quoi = LIBELLES_APPORT[a.champ];
  const manque = a.champ === "naissance" ? "absente de la fiche" : "absent de la fiche";
  return `${quoi[0].toUpperCase()}${quoi.slice(1)} : ${valeurApport(a)} (${a.absent ? manque : "plus précis que la fiche"})`;
};
