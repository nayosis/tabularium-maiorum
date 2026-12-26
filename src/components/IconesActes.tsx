import { Group, Tooltip } from "@mantine/core";
import { IconBabyCarriage, IconCross, IconRings } from "@tabler/icons-react";

export type SujetActes = {
  acteNaissanceId: string | null;
  /** Une union de la personne a son acte de mariage (0/1 ou booléen, selon la requête). */
  acteMariage: number | boolean | null;
  acteDecesId: string | null;
  /** « Aucune union » déclarée : pas d'acte de mariage à chercher, l'indicateur disparaît. */
  sansUnion?: boolean | number | null;
  /** Actes non reliés mais faciles à trouver : jour exact et lieu connus (voir lib/actesAPortee). */
  aPortee?: { naissance: boolean; deces: boolean };
};

/** Pastille « à portée » : fond orange, icône foncée (mêmes couleurs en thème clair et sombre). */
export const PASTILLE = { fond: "#ffa94d", icone: "#5c2b00" };

/** Texte de l'infobulle d'un indicateur. */
export const libelleActe = (a: { quoi: string; relie: boolean; portee: boolean }) =>
  a.relie ? `Acte ${a.quoi} relié` : a.portee ? `Acte ${a.quoi} à portée : jour et lieu connus` : `Pas d'acte ${a.quoi} relié`;

/**
 * Indicateurs d'actes de vie (naissance · mariage · décès) : règle unique pour toute l'application
 * (fiche, liste, cartes, arbre). `rang` garde la position d'origine (alignement dans les cases de l'arbre).
 */
export function actesDeVie(p: SujetActes) {
  return [
    { rang: 0, quoi: "de naissance", relie: !!p.acteNaissanceId, portee: !p.acteNaissanceId && !!p.aPortee?.naissance, Icone: IconBabyCarriage, couleur: "#12b886", attendu: true },
    { rang: 1, quoi: "de mariage", relie: !!p.acteMariage, portee: false, Icone: IconRings, couleur: "#e64980", attendu: !p.sansUnion },
    { rang: 2, quoi: "de décès", relie: !!p.acteDecesId, portee: !p.acteDecesId && !!p.aPortee?.deces, Icone: IconCross, couleur: "#495057", attendu: true },
  ].filter((a) => a.attendu);
}

const GRIS = "var(--t-inactif)";

/** Naissance · mariage · décès : en couleur si l'acte est relié, pastille orange s'il est à portée, grisé sinon. */
export function IconesActes({ taille = 16, ...p }: SujetActes & { taille?: number }) {
  return (
    <Group gap={4} wrap="nowrap">
      {actesDeVie(p).map((a) => {
        const { relie, portee, Icone, couleur, quoi } = a;
        return (
          <Tooltip key={quoi} label={libelleActe(a)}>
            <Icone
              size={taille}
              color={relie ? couleur : portee ? PASTILLE.icone : GRIS}
              stroke={relie || portee ? 2 : 1.5}
              aria-label={libelleActe(a)}
              style={portee ? { background: PASTILLE.fond, borderRadius: "50%", padding: 2, boxSizing: "content-box" } : undefined}
            />
          </Tooltip>
        );
      })}
    </Group>
  );
}
