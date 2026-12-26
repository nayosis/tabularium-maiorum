import { describe, expect, test } from "bun:test";
import { BOITE, disposerArbre, type Personne } from "../src/pages/arbre/disposition";
import { GENERATION, pasAnnees, placerParAnnees } from "../src/pages/arbre/annees";
import type { DonneesArbre } from "../src/data/individus";

const p = (id: string, sexe: string, an: string | null = null, plus: Partial<Personne> = {}): Personne => ({
  id, nom: id, prenoms: null, sexe, naissance: null, naissanceMin: an && `${an}-01-01`, naissanceMax: an && `${an}-12-31`, deces: null, decesMin: null,
  decesMax: null, pereInconnu: false, mereInconnue: false, sansUnion: false, naissanceLieu: null, naissanceLieuId: null, decesLieu: null,
  acteNaissanceId: null, acteDecesId: null, acteMariage: 0, portrait: null, ...plus,
});
const liens = (l: string[]) => l.map((x) => { const [enfantId, parentId] = x.split("<"); return { enfantId, parentId, type: "biologique" }; });

// Augustine : ses parents, Auguste et Clarisse, sont cousins germains (Madelaine et Jean sont frère et sœur).
const cousins: DonneesArbre = {
  personnes: [
    p("augustine", "F", "1886"), p("auguste", "M", "1849"), p("clarisse", "F", "1852"),
    p("vincent", "M", "1819"), p("madelaine", "F", "1821"), p("jean", "M", "1815"), p("jeanne", "F", "1825"),
    p("bibault", "M", null, { naissanceMin: "1789-01-01", naissanceMax: "1793-12-31" }), p("lecomte", "F", "1794"), p("aieul", "M"),
    p("herigault", "M", null, { decesMin: "1825-01-01", decesMax: "1825-12-31" }),
  ],
  filiations: liens([
    "augustine<auguste", "augustine<clarisse", "auguste<vincent", "auguste<madelaine", "clarisse<jean", "clarisse<jeanne",
    "madelaine<bibault", "madelaine<lecomte", "jean<bibault", "jean<lecomte", "bibault<aieul", "vincent<herigault",
  ]),
  couples: [],
};
const cases = (r: { noeuds: ReturnType<typeof disposerArbre>["noeuds"] }, id: string) => r.noeuds.filter((n) => n.personne?.id === id);
const sansChevauchement = (noeuds: ReturnType<typeof disposerArbre>["noeuds"]) =>
  noeuds.every((a, i) => noeuds.slice(i + 1).every((b) => Math.abs(a.x - b.x) >= BOITE.l || Math.abs(a.y - b.y) >= BOITE.h));

describe("ancêtres en double", () => {
  test("branches voisines : un seul couple, relié à ses deux enfants", () => {
    const r = disposerArbre(cousins, "augustine", { ascendants: 5, descendants: 0 });
    for (const [id, sosa, autre] of [["bibault", 10, 12], ["lecomte", 11, 13], ["aieul", 20, 24]] as const) {
      expect(cases(r, id)).toHaveLength(1);
      expect(cases(r, id)[0]).toMatchObject({ sosa, autresSosa: [autre] });
    }
    const duCouple = r.liens.filter((l) => l.parent.personne?.id === "bibault");
    expect(duCouple.map((l) => [l.enfant.personne?.id, l.implexe])).toEqual([["madelaine", true], ["jean", true]]);
    expect(sansChevauchement(r.noeuds)).toBe(true);
  });

  test("à la limite des générations aussi", () => {
    expect(cases(disposerArbre(cousins, "augustine", { ascendants: 3, descendants: 0 }), "bibault")).toHaveLength(1);
    expect(cases(disposerArbre(cousins, "augustine", { ascendants: 2, descendants: 0 }), "bibault")).toHaveLength(0);
  });

  test("branches séparées : renvoi vers la case principale, ancêtres dessinés une fois", () => {
    // Jean passe de père à mère de Clarisse (sexe F) : les parents de Jeanne s'intercalent.
    const d = { ...cousins, personnes: cousins.personnes.map((x) => (x.id === "jean" ? { ...x, sexe: "F" } : x.id === "jeanne" ? { ...x, sexe: "M" } : x)) };
    const r = disposerArbre(d, "augustine", { ascendants: 5, descendants: 0 });
    expect(cases(r, "bibault").map((n) => [n.sosa, n.double?.sosa])).toEqual([[10, undefined], [14, 10]]);
    expect(cases(r, "aieul")).toHaveLength(1);
    expect(r.noeuds.some((n) => n.cle === cases(r, "bibault")[1].double!.cle)).toBe(true);
    expect(sansChevauchement(r.noeuds)).toBe(true);
  });

  test("ancêtre à deux générations différentes : la case principale est la plus proche", () => {
    // Le père de la racine est aussi le grand-père maternel de sa mère… par la branche la plus longue.
    const d: DonneesArbre = {
      personnes: [p("r", "M"), p("pere", "M"), p("mere", "F"), p("gp", "M"), p("anc", "M"), p("haut", "M")],
      filiations: liens(["r<pere", "r<mere", "pere<gp", "gp<anc", "mere<anc", "anc<haut"]),
      couples: [],
    };
    const r = disposerArbre(d, "r", { ascendants: 4, descendants: 0 });
    expect(cases(r, "anc").map((n) => [n.sosa, n.double?.sosa]).sort()).toEqual([[6, undefined], [8, 6]]);
    expect(cases(r, "haut")).toHaveLength(1);
  });
});

describe("échelle des années", () => {
  const base = { ...disposerArbre(cousins, "augustine", { ascendants: 5, descendants: 0 }), couples: [] };
  const r = placerParAnnees(base, 6);
  const temps = (id: string) => cases(r, id)[0].temps!;

  test("la hauteur suit l'année de naissance", () => {
    expect(temps("augustine")).toEqual({ annee: 1886, y: 0, plage: null, estimee: false });
    expect(temps("auguste").y).toBe((1849 - 1886) * 6);
    expect(temps("bibault")).toMatchObject({ annee: 1791, plage: { min: 1789, max: 1793 }, estimee: false });
  });

  test("sans date : estimée d'après les proches, sans dépasser le décès", () => {
    expect(temps("aieul")).toMatchObject({ annee: 1791 - GENERATION, estimee: true });
    expect(temps("herigault")).toMatchObject({ annee: 1789, estimee: true });
  });

  test("aucune case ne se chevauche, même avec des années serrées", () => {
    for (const k of [4, 6, 9]) expect(sansChevauchement(placerParAnnees(base, k).noeuds)).toBe(true);
  });

  test("les liens suivent les cases déplacées ; la disposition d'origine ne change pas", () => {
    for (const l of r.liens) expect(r.noeuds).toContain(l.enfant);
    expect(base.noeuds.every((n) => !n.temps)).toBe(true);
  });

  test("aucune date : disposition par génération", () => {
    const d = { ...cousins, personnes: cousins.personnes.map((x) => ({ ...x, naissanceMin: null, naissanceMax: null })) };
    expect(placerParAnnees({ ...disposerArbre(d, "augustine", { ascendants: 3, descendants: 0 }), couples: [] }, 6).echelle).toBeNull();
  });

  test("lignes d'années lisibles selon le zoom", () => {
    expect([6, 3, 1, 0.3].map(pasAnnees)).toEqual([5, 10, 25, 100]);
  });
});
