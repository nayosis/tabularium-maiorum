import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ouvrirBase } from "../serveur/base";
import { DOSSIER_IMAGES } from "../serveur/config";
import { cheminImage } from "../serveur/fichiers";

ouvrirBase(":memory:", join(import.meta.dir, "..", "drizzle"));

const actes = await import("../src/data/actes");
const individus = await import("../src/data/individus");
const recherches = await import("../src/data/recherches");
const releves = await import("../src/data/releves");
const photos = await import("../src/data/photos");

const doc = (fichier = `${crypto.randomUUID()}.jpg`, patch: Parameters<typeof actes.creerActe>[1] = {}) =>
  actes.creerActe([{ fichier, largeur: 10, hauteur: 10 }], patch);

describe("suppression groupée", () => {
  test("trois documents sans liaison sont supprimés", async () => {
    const ids = [await doc(), await doc(), await doc()];
    const r = await actes.supprimerActes(ids);
    expect(r.supprimes.sort()).toEqual([...ids].sort());
    expect(r.ecartes).toEqual([]);
    for (const id of ids) expect(await actes.chargerActe(id)).toBeNull();
  });

  test("relevés, zones et liens disparaissent, la personne reste", async () => {
    const x = await doc();
    const [p] = (await actes.chargerActe(x))!.pages;
    const releveId = await actes.creerZonePersonne(x, p.id, { x: 0, y: 0, w: 5, h: 5 });
    await actes.creerZoneNote(x, p.id, { x: 1, y: 1, w: 5, h: 5 });
    await actes.ajouterLien(x, "https://exemple.fr");
    const ind = await individus.creerIndividu({ nom: "Durand", prenoms: "Paul" });
    await releves.majReleve(releveId, { individuId: ind });
    await actes.supprimerActes([x]);
    expect(await releves.relevesActe(x)).toEqual([]);
    expect(await actes.annotationsPages([p.id])).toEqual([]);
    expect(await individus.chargerIndividu(ind)).not.toBeNull();
  });

  test("naissance, décès, mariage, filiation bloquent", async () => {
    const a = await individus.creerIndividu({ nom: "Martin", prenoms: "Anne" });
    const b = await individus.creerIndividu({ nom: "Martin", prenoms: "Luc" });
    const naiss = await doc();
    const dec = await doc();
    const mar = await doc();
    const fil = await doc();
    const libre = await doc();
    await individus.majIndividu(a, { acteNaissanceId: naiss, acteDecesId: dec });
    await individus.creerCouple(a, b, { acteId: mar });
    await individus.changerParent(b, null, a, { acteId: fil });
    const r = await actes.supprimerActes([naiss, dec, mar, fil, libre]);
    expect(r.supprimes).toEqual([libre]);
    const par = new Map(r.ecartes.map((e) => [e.id, e.raisons]));
    expect(par.get(naiss)?.[0]).toMatchObject({ type: "naissance", individuId: a, individuNom: "MARTIN Anne" });
    expect(par.get(dec)?.[0]).toMatchObject({ type: "deces", individuId: a });
    expect(par.get(mar)?.[0]).toMatchObject({ type: "mariage" });
    expect(par.get(fil)?.[0]).toMatchObject({ type: "filiation" });
    expect((await individus.chargerIndividu(a))!.acteNaissanceId).toBe(naiss);
    expect(await actes.chargerActe(naiss)).not.toBeNull();
  });

  test("renvois d'index : bloquant hors lot, ignoré dans le lot ou vers soi-même", async () => {
    const A = await doc(undefined, { titre: "Index A" });
    const B = await doc();
    const r = await releves.creerReleve(A);
    await releves.majReleve(r, { acteRenvoiId: B });

    const seul = await actes.supprimerActes([B]);
    expect(seul.supprimes).toEqual([]);
    expect(seul.ecartes[0].raisons[0]).toMatchObject({ type: "index", acteId: A, titre: "Index A" });

    const lot = await actes.supprimerActes([A, B]);
    expect(lot.supprimes.sort()).toEqual([A, B].sort());

    const A2 = await doc();
    const B2 = await doc();
    const r2 = await releves.creerReleve(A2);
    await releves.majReleve(r2, { acteRenvoiId: B2 });
    expect((await actes.supprimerActes([A2])).supprimes).toEqual([A2]);
    expect(await actes.chargerActe(B2)).not.toBeNull();

    const S = await doc();
    const rs = await releves.creerReleve(S);
    await releves.majReleve(rs, { acteRenvoiId: S });
    expect((await actes.supprimerActes([S])).supprimes).toEqual([S]);
  });

  test("renvoi depuis un index écarté du lot : la cible reste, en cascade", async () => {
    const p = await individus.creerIndividu({ nom: "Durand", prenoms: "Paul" });
    const A = await doc(undefined, { titre: "Index preuve" });
    const B = await doc(undefined, { titre: "Index intermédiaire" });
    const C = await doc();
    const libre = await doc();
    await individus.majIndividu(p, { acteNaissanceId: A });
    const ra = await releves.creerReleve(A);
    await releves.majReleve(ra, { acteRenvoiId: B });
    const rb = await releves.creerReleve(B);
    await releves.majReleve(rb, { acteRenvoiId: C });

    const r = await actes.supprimerActes([A, B, C, libre]);
    expect(r.supprimes).toEqual([libre]);
    const par = new Map(r.ecartes.map((e) => [e.id, e.raisons]));
    expect(par.get(A)?.[0]).toMatchObject({ type: "naissance" });
    expect(par.get(B)).toEqual([{ type: "index", acteId: A, titre: "Index preuve" }]);
    expect(par.get(C)?.[0]).toMatchObject({ type: "index", acteId: B });
    expect(await actes.chargerActe(C)).not.toBeNull();
    // La ligne de l'index conservé renvoie toujours à sa cible.
    const lignes = await actes.supprimerActes([B]);
    expect(lignes.supprimes).toEqual([]);
  });

  test("suppression forcée : les écartés cochés partent et les liens de preuve sont retirés", async () => {
    const a = await individus.creerIndividu({ nom: "Leroy", prenoms: "Marc" });
    const b = await individus.creerIndividu({ nom: "Leroy", prenoms: "Julie" });
    const naiss = await doc();
    const mar = await doc();
    const fil = await doc();
    const garde = await doc();
    await individus.majIndividu(a, { acteNaissanceId: naiss, acteDecesId: garde });
    await individus.creerCouple(a, b, { acteId: mar });
    await individus.changerParent(b, null, a, { acteId: fil });

    const apercu = await actes.apercuSuppressionActes([naiss, mar, fil, garde], [naiss, mar, fil]);
    expect(apercu.supprimables).toEqual([]);
    expect(apercu.ecartes.filter((e) => e.force).map((e) => e.id).sort()).toEqual([naiss, mar, fil].sort());
    expect(apercu.ecartes.find((e) => e.id === garde)?.force).toBe(false);

    const r = await actes.supprimerActes([naiss, mar, fil, garde], [naiss, mar, fil]);
    expect(r.supprimes.sort()).toEqual([naiss, mar, fil].sort());
    expect(r.ecartes.map((e) => e.id)).toEqual([garde]);
    const fiche = (await individus.chargerIndividu(a))!;
    expect(fiche.acteNaissanceId).toBeNull();
    expect(fiche.acteDecesId).toBe(garde);
    expect(await actes.chargerActe(mar)).toBeNull();
    // Le couple et la filiation restent, sans acte.
    const ficheB = (await individus.chargerIndividu(b))!;
    expect(ficheB.couples.length).toBe(1);
    expect(ficheB.couples[0].acteId).toBeNull();
  });

  test("index forcé : sa cible n'est plus retenue", async () => {
    const p = await individus.creerIndividu({ nom: "Petit", prenoms: "Léa" });
    const A = await doc(undefined, { titre: "Index preuve forcé" });
    const B = await doc();
    await individus.majIndividu(p, { acteNaissanceId: A });
    const ra = await releves.creerReleve(A);
    await releves.majReleve(ra, { acteRenvoiId: B });

    expect((await actes.apercuSuppressionActes([A, B])).supprimables).toEqual([]);
    const r = await actes.supprimerActes([A, B], [A]);
    expect(r.supprimes.sort()).toEqual([A, B].sort());
    expect((await individus.chargerIndividu(p))!.acteNaissanceId).toBeNull();
  });

  test("tâches et portraits : avertissements non bloquants", async () => {
    const ind = await individus.creerIndividu({ nom: "Roux" });
    const X = await doc();
    const tache = await recherches.creerRecherche(ind, { acteId: X });
    const apercu = await actes.apercuSuppressionActes([X]);
    expect(apercu.supprimables.map((a) => a.id)).toEqual([X]);
    expect(apercu.avertissements).toMatchObject([{ id: X, taches: 1, portraits: 0 }]);
    await actes.supprimerActes([X]);
    const t = (await recherches.toutesRecherches()).find((l) => l.id === tache)!;
    expect(t.acteId).toBeNull();

    const P = await doc(undefined, { nature: "photo" });
    const [p] = (await actes.chargerActe(P))!.pages;
    const rel = await actes.creerZonePersonne(P, p.id, { x: 0, y: 0, w: 5, h: 5 });
    void rel;
    const [ann] = await actes.annotationsPages([p.id]);
    await individus.majIndividu(ind, { portraitAnnotationId: ann.id });
    const ap = await actes.apercuSuppressionActes([P]);
    expect(ap.avertissements).toMatchObject([{ id: P, taches: 0, portraits: 1 }]);
    expect((await actes.supprimerActes([P])).supprimes).toEqual([P]);
    expect((await individus.chargerIndividu(ind))!.portraitAnnotationId).toBeNull();
  });

  test("image partagée : supprimée seulement quand plus aucun document ne l'utilise", async () => {
    mkdirSync(DOSSIER_IMAGES, { recursive: true });
    const nom = "partagee-a.jpg";
    writeFileSync(cheminImage(nom), "x");
    const X = await doc(nom);
    const pageId = (await actes.chargerActe(X))!.pages[0].id;
    const Y = await actes.creerActeSurPages([pageId]);
    await actes.supprimerActes([X]);
    expect((await actes.chargerActe(Y))!.pages).toHaveLength(1);
    expect(existsSync(cheminImage(nom))).toBe(true);
    // Dernier document : l'image part aussi (et ne reste pas dans le dossier commun à tous les tests).
    await actes.supprimerActes([Y]);
    expect(existsSync(cheminImage(nom))).toBe(false);

    const nom2 = "partagee-b.jpg";
    writeFileSync(cheminImage(nom2), "x");
    const X2 = await doc(nom2);
    const pageId2 = (await actes.chargerActe(X2))!.pages[0].id;
    const Y2 = await actes.creerActeSurPages([pageId2]);
    await actes.supprimerActes([X2, Y2]);
    expect(existsSync(cheminImage(nom2))).toBe(false);
    expect(await actes.chargerActe(Y2)).toBeNull();
  });

  test("l'aperçu ne modifie rien et correspond à la suppression", async () => {
    const a = await individus.creerIndividu({});
    const ids = [await doc(), await doc(), await doc()];
    await individus.majIndividu(a, { acteNaissanceId: ids[0] });
    const avant = (await actes.listeActes()).length;
    const apercu = await actes.apercuSuppressionActes(ids);
    expect((await actes.listeActes()).length).toBe(avant);
    const r = await actes.supprimerActes(ids);
    expect(r.supprimes).toEqual(apercu.supprimables.map((s) => s.id));
    expect(r.ecartes.map((e) => e.id)).toEqual(apercu.ecartes.map((e) => e.id));
  });

  test("inconnus, liste vide, doublons, lot entièrement écarté", async () => {
    const X = await doc();
    const inconnu = crypto.randomUUID();
    const r = await actes.supprimerActes([X, X, inconnu]);
    expect(r.supprimes).toEqual([X]);
    expect(r.inconnus).toEqual([inconnu]);
    expect(await actes.supprimerActes([])).toEqual({ supprimes: [], ecartes: [], inconnus: [] });

    const a = await individus.creerIndividu({});
    const E = await doc();
    await individus.majIndividu(a, { acteNaissanceId: E });
    const tout = await actes.supprimerActes([E]);
    expect(tout.supprimes).toEqual([]);
    expect(tout.ecartes).toHaveLength(1);
    expect(await actes.chargerActe(E)).not.toBeNull();
  });

  test("lot de 1200 documents (découpage en blocs)", async () => {
    const a = await individus.creerIndividu({});
    const ids: string[] = [];
    for (let i = 0; i < 1200; i++) ids.push(await doc(`gros-${i}.jpg`));
    await individus.majIndividu(a, { acteNaissanceId: ids[600] });
    const r = await actes.supprimerActes(ids);
    expect(r.supprimes).toHaveLength(1199);
    expect(r.ecartes.map((e) => e.id)).toEqual([ids[600]]);
    const restants = new Set((await actes.listeActes()).map((l) => l.id));
    expect(ids.filter((id) => restants.has(id))).toEqual([ids[600]]);
  }, 60000);

  test("supprimerActe reste sans garde", async () => {
    const A = await doc();
    const B = await doc();
    const r = await releves.creerReleve(A);
    await releves.majReleve(r, { acteRenvoiId: B });
    await actes.supprimerActe(B);
    expect(await actes.chargerActe(B)).toBeNull();
    expect((await releves.relevesActe(A)).find((l) => l.id === r)!.acteRenvoiId).toBeNull();

    const a = await individus.creerIndividu({});
    const N = await doc();
    await individus.majIndividu(a, { acteNaissanceId: N });
    await actes.supprimerActe(N);
    expect(await actes.chargerActe(N)).toBeNull();
    expect((await individus.chargerIndividu(a))!.acteNaissanceId).toBeNull();
  });

  test("photos", async () => {
    const P = await doc(undefined, { nature: "photo", titre: "Photo de test" });
    expect((await photos.listePhotos()).some((p) => p.id === P)).toBe(true);
    await actes.supprimerActes([P]);
    expect((await photos.listePhotos()).some((p) => p.id === P)).toBe(false);
  });
});
