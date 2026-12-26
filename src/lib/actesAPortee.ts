/*
 * Acte « à portée » : il n'est pas relié à la personne, mais on connaît déjà le jour exact et le lieu de
 * l'événement (souvent par un autre acte, un mariage par exemple). Il ne reste qu'à ouvrir le bon registre.
 */

export type SujetPortee = {
  naissanceMin: string | null;
  naissanceMax: string | null;
  naissanceLieu: string | null;
  acteNaissanceId: string | null;
  decesMin: string | null;
  decesMax: string | null;
  decesLieu: string | null;
  acteDecesId: string | null;
};

/** Une date au jour près : ses deux bornes sont le même jour (« 1819 », « mars 1819 », « vers 1819 » n'en sont pas). */
export const jourExact = (min: string | null, max: string | null) => !!min && min === max;

export function actesAPortee(p: SujetPortee) {
  return {
    naissance: !p.acteNaissanceId && !!p.naissanceLieu && jourExact(p.naissanceMin, p.naissanceMax),
    deces: !p.acteDecesId && !!p.decesLieu && jourExact(p.decesMin, p.decesMax),
  };
}
