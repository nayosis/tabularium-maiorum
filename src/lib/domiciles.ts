/*
 * Lieux d'habitation d'une personne, d'après ses relevés : domicile déclaré à la date de chaque acte,
 * et localités successives des registres matricules. Mentions identiques qui se suivent : un seul séjour.
 */
import type { ReleveAvecActe } from "../data/releves";
import { afficherDate, analyserDate } from "./dates";
import { EVENEMENT_INDEX } from "./libelles";
import { aDuMilitaire } from "./militaire";
import { lieuDansTexte, type Domicile, type LieuGps } from "./parcours";
import { cleTexte } from "./synthese";

export type ReleveDomicile = Pick<
  ReleveAvecActe,
  "id" | "acteId" | "acteTitre" | "acteNature" | "acteType" | "acteDate" | "acteLieuId" | "role" | "domicile" | "militaire" | "naissance" | "mariage" | "deces"
>;

export type Sejour = {
  /** Tel qu'écrit dans le relevé. */
  texte: string;
  /** Commune reconnue dans le texte. */
  lieu: LieuGps | null;
  /** Première et dernière dates où ce domicile est attesté (saisies d'origine). */
  debut: string | null;
  fin: string | null;
  min: string | null;
  sources: { releveId: string; acteId: string; acteTitre: string }[];
};

/** « en cette commune », « audit lieu », « de cette paroisse » : le lieu de l'acte. */
const ICI = /(^|\s)(cette|cete|ladite|dite) (commune|paroisse|ville)\b|(^|\s)(audit|ce) lieu\b/;

export function lieuxHabites(releves: ReleveDomicile[], lieux: LieuGps[]): Sejour[] {
  const mentions: Sejour[] = [];
  const ajouter = (r: ReleveDomicile, ecrit: string | null | undefined, date: string | null) => {
    const texte = ecrit?.trim();
    if (!texte) return;
    const lieu = lieuDansTexte(texte, lieux) ?? (ICI.test(cleTexte(texte)) ? (lieux.find((l) => l.id === r.acteLieuId) ?? null) : null);
    const b = analyserDate(date);
    mentions.push({ texte, lieu, debut: date, fin: date, min: b?.min ?? b?.max ?? null, sources: [{ releveId: r.id, acteId: r.acteId, acteTitre: r.acteTitre }] });
  };
  for (const r of releves) {
    // Ligne de table : la date de l'événement, pas celle de la table.
    const evenement = r.acteNature === "index" ? EVENEMENT_INDEX[(r.role ?? "").trim().toLowerCase()] : null;
    ajouter(r, r.domicile, r.acteNature === "index" ? (evenement ? r[evenement] : null) : r.acteDate);
    if ((r.acteType === "matricule" || r.acteType === "table_matricule") && aDuMilitaire(r.militaire)) {
      for (const a of r.militaire?.adresses ?? []) ajouter(r, a.lieu, a.date);
    }
  }
  // Sans date : à la fin.
  mentions.sort((a, b) => (a.min ?? "9999").localeCompare(b.min ?? "9999"));

  const sejours: Sejour[] = [];
  for (const m of mentions) {
    const precedent = sejours.at(-1);
    const memeLieu = precedent && cleTexte(precedent.texte) === cleTexte(m.texte) && precedent.lieu?.id === m.lieu?.id;
    if (!memeLieu || !precedent.min !== !m.min) {
      sejours.push(m);
      continue;
    }
    precedent.fin = m.fin;
    for (const s of m.sources) if (!precedent.sources.some((x) => x.acteId === s.acteId)) precedent.sources.push(s);
  }
  return sejours;
}

/** « 1897 », ou « 12/05/1921 → 3/2/1925 » quand plusieurs actes donnent le même domicile. */
export const periode = (s: Sejour) =>
  s.debut === s.fin ? afficherDate(s.debut) : `${afficherDate(s.debut)} → ${afficherDate(s.fin)}`;

/** Pour le parcours de vie : une étape par séjour, à sa première date. */
export const domicilesParcours = (sejours: Sejour[]): Domicile[] =>
  sejours.map((s) => ({ date: s.debut, lieu: s.texte, lieuId: s.lieu?.id ?? null, min: s.min }));
