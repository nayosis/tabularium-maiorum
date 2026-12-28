import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { ActionIcon, Box, Button, Center, Drawer, Group, Paper, SegmentedControl, Select, Stack, Text, Tooltip } from "@mantine/core";
import { useElementSize } from "@mantine/hooks";
import { IconAdjustmentsHorizontal, IconArrowsMaximize, IconBinaryTree2, IconBulb, IconFileSearch, IconTimeline, IconZoomIn, IconZoomOut } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { arbreRoute } from "../../router";
import { changerParent, creerIndividu, donneesArbre } from "../../data/individus";
import { IndividuSelect, useIndividus, useNoms } from "../../components/selects";
import { nomComplet } from "../../lib/libelles";
import { ecrire } from "../../lib/query";
import { LECTURE_SEULE } from "../../lib/mode";
import { BOITE, couleurUnion, COULEURS_UNIONS, disposerArbre, ligneDeces, ligneNaissance, type Lien, type Noeud } from "./disposition";
import { disposerFamille, type LienCouple } from "./famille";
import { pasAnnees, placerParAnnees, type Echelle } from "./annees";
import { PanneauFiche } from "./PanneauFiche";
import { actesDeVie, libelleActe, PASTILLE } from "../../components/IconesActes";
import { actesAPortee } from "../../lib/actesAPortee";
import { AMPOULE, useApports } from "../../components/Apports";
import { phraseApport, type Apport } from "../../lib/apports";
import { PortraitSvg } from "../../components/Portrait";
import { useMemoire } from "../../lib/onglets";
import { useEcran } from "../../lib/ecran";
import { creerPincement } from "../../lib/pincement";
import { utilisateur } from "../../lib/session";

const CLE_RACINE = "tabularium.arbre.racine";
const lireRacine = () => {
  try {
    return localStorage.getItem(CLE_RACINE);
  } catch {
    return null;
  }
};
const ecrireRacine = (id: string) => {
  try {
    localStorage.setItem(CLE_RACINE, id);
  } catch {
    // stockage indisponible : sans importance
  }
};


/** Largeur à l'écran de la bande des années (vue « échelle des années »). */
const BANDE_ANNEES = 44;
/** Ancêtre commun à plusieurs branches, et repères des années. */
const VIOLET = "#7950f2";
const COULEUR_SEXE: Record<string, string> = { M: "#1c7ed6", F: "#d6336c" };
const GENERATIONS = ["1", "2", "3", "4", "5", "6", "7", "8"].map((v) => ({ value: v, label: v }));
/** Descendants : 0 pour ne montrer que l'ascendance. */
const GENERATIONS_DESC = [{ value: "0", label: "0" }, ...GENERATIONS];
const tronquer = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** En dessous de ce zoom, les cases ne montrent plus que le nom et les prénoms, en gros. */
const SEUIL_SIMPLE = 0.6;

/** Découpe un texte en lignes de `max` caractères au plus (mots entiers), `n` lignes au plus. */
function lignes(texte: string, max: number, n: number) {
  const res: string[] = [];
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    const derniere = res[res.length - 1];
    if (derniere !== undefined && `${derniere} ${mot}`.length <= max) res[res.length - 1] = `${derniere} ${mot}`;
    else res.push(mot);
  }
  if (res.length > n) res.splice(n - 1, res.length - n + 1, tronquer(res.slice(n - 1).join(" "), max));
  return res.map((l) => tronquer(l, max));
}

type Vue = { x: number; y: number; s: number };

export function Arbre() {
  const navigate = useNavigate();
  const recherche = arbreRoute.useSearch();
  const { data: individus = [] } = useIndividus();
  const { data } = useQuery({ queryKey: ["arbre"], queryFn: donneesArbre });
  const [ascendants, setAscendants] = useMemoire("arbre.ascendants", "4");
  const [descendants, setDescendants] = useMemoire("arbre.descendants", "2");
  const [selection, setSelection] = useState<Noeud | null>(null);
  const { telephone } = useEcran();
  const [reglages, setReglages] = useState(false);

  // Par défaut : la dernière personne affichée, sinon la fiche liée au compte, sinon la première.
  const racineId = recherche.racine ?? lireRacine() ?? utilisateur()?.individuId ?? individus[0]?.id ?? null;
  useEffect(() => {
    if (racineId) ecrireRacine(racineId);
    setSelection(null);
  }, [racineId]);

  const [vueArbre, setVueArbre] = useMemoire<"sablier" | "famille">("arbre.vue", "sablier");
  const [remonter, setRemonter] = useMemoire("arbre.remonter", "2");
  const [descendre, setDescendre] = useMemoire("arbre.descendre", "1");
  const [parAnnees, setParAnnees] = useMemoire("arbre.annees", false);
  const [espacement, setEspacement] = useMemoire("arbre.annees.espacement", "6");
  const { noeuds, liens, couples, echelle } = useMemo(() => {
    if (!data || !racineId) return { noeuds: [], liens: [], couples: [], echelle: null };
    const d =
      vueArbre === "famille"
        ? disposerFamille(data, racineId, { remonter: +remonter, descendre: +descendre })
        : { ...disposerArbre(data, racineId, { ascendants: +ascendants, descendants: +descendants }), couples: [] };
    return parAnnees && d.noeuds.length ? placerParAnnees(d, +espacement) : { ...d, echelle: null };
  }, [data, racineId, ascendants, descendants, vueArbre, remonter, descendre, parAnnees, espacement]);

  // Personnes affichées dont un acte est à portée (une personne peut occuper plusieurs cases).
  const aPortee = useMemo(() => {
    const ids = new Set<string>();
    for (const { personne } of noeuds) {
      if (!personne) continue;
      const a = actesAPortee(personne);
      if (a.naissance || a.deces) ids.add(personne.id);
    }
    return ids;
  }, [noeuds]);
  const [filtrePortee, setFiltrePortee] = useMemoire("arbre.aPortee", false);
  // Personnes affichées dont les relevés en disent plus que la fiche.
  const apports = useApports();
  const aCompleter = useMemo(() => new Set(noeuds.flatMap(({ personne: p }) => (p && apports.has(p.id) ? [p.id] : []))), [noeuds, apports]);
  const [filtreApports, setFiltreApports] = useMemoire("arbre.apports", false);
  const misEnAvant = useMemo(
    () => (filtrePortee || filtreApports ? new Set([...(filtrePortee ? aPortee : []), ...(filtreApports ? aCompleter : [])]) : null),
    [filtrePortee, filtreApports, aPortee, aCompleter],
  );

  const changerRacine = (id: string | null) => id && navigate({ to: "/arbre", search: { racine: id } });
  const ouvrirFiche = (id: string) => navigate({ to: "/individus/$individuId", params: { individuId: id } });

  const ajouterParent = async (n: Noeud) => {
    if (!n.manquant || n.manquant.inconnu || !data) return;
    const enfant = data.personnes.find((p) => p.id === n.manquant!.enfantId);
    const sexe = n.manquant.role === "pere" ? "M" : "F";
    const id = await ecrire(async () => {
      const nouveau = await creerIndividu({ sexe, nom: sexe === "M" ? (enfant?.nom ?? null) : null });
      await changerParent(n.manquant!.enfantId, null, nouveau);
      return nouveau;
    });
    if (id) ouvrirFiche(id);
  };

  const reglagesArbre = (
    <>
        <SegmentedControl
            size="xs"
            value={vueArbre}
            onChange={(v) => setVueArbre(v as "sablier" | "famille")}
            data={[
              { value: "sablier", label: "Ascendants et descendants" },
              { value: "famille", label: "Famille élargie" },
            ]}
          />
          {vueArbre === "sablier" ? (
            <>
              <Select w={{ base: "100%", sm: 110 }} data={GENERATIONS} value={ascendants} onChange={(v) => v && setAscendants(v)} leftSection={<Text size="xs">↑</Text>} aria-label="Générations d'ascendants" allowDeselect={false} />
              <Select w={{ base: "100%", sm: 110 }} data={GENERATIONS_DESC} value={descendants} onChange={(v) => v && setDescendants(v)} leftSection={<Text size="xs">↓</Text>} aria-label="Générations de descendants" allowDeselect={false} />
              <Text size="xs" c="dimmed">
                générations ↑ ascendants · ↓ descendants
              </Text>
            </>
          ) : (
            <>
              <Select
                w={{ base: "100%", sm: 250 }}
                data={[
                  { value: "1", label: "Depuis les parents (frères, sœurs)" },
                  { value: "2", label: "Depuis les grands-parents (oncles, cousins)" },
                  { value: "3", label: "Depuis les arrière-grands-parents" },
                ]}
                value={remonter}
                onChange={(v) => v && setRemonter(v)}
                aria-label="Remonter jusqu'à"
                allowDeselect={false}
              />
              <Select
                w={{ base: "100%", sm: 230 }}
                data={[
                  { value: "0", label: "Jusqu'à sa génération" },
                  { value: "1", label: "+ enfants, neveux, nièces" },
                  { value: "2", label: "+ petits-enfants" },
                ]}
                value={descendre}
                onChange={(v) => v && setDescendre(v)}
                aria-label="Descendre jusqu'à"
                allowDeselect={false}
              />
            </>
          )}
          <Tooltip label="Met en avant les personnes dont le jour et le lieu de naissance ou de décès sont connus, sans l'acte" multiline w={280}>
            <Button
              size="xs"
              variant={filtrePortee ? "light" : "default"}
              color="orange"
              leftSection={<IconFileSearch size={14} />}
              aria-pressed={filtrePortee}
              onClick={() => setFiltrePortee(!filtrePortee)}
            >
              Actes à portée ({aPortee.size})
            </Button>
          </Tooltip>
          <Tooltip label="Met en avant les personnes dont un relevé donne une date ou un lieu de naissance ou de décès absent de la fiche, ou une date plus précise" multiline w={280}>
            <Button
              size="xs"
              variant={filtreApports ? "light" : "default"}
              color="yellow"
              leftSection={<IconBulb size={14} />}
              aria-pressed={filtreApports}
              onClick={() => setFiltreApports(!filtreApports)}
            >
              Relevés plus complets ({aCompleter.size})
            </Button>
          </Tooltip>
          <Tooltip label="Place chaque personne à la hauteur de son année de naissance. Point : année connue ; barre : date approximative ; case en pointillé : année estimée d'après les proches" multiline w={300}>
            <Button
              size="xs"
              variant={parAnnees ? "light" : "default"}
              color="violet"
              leftSection={<IconTimeline size={14} />}
              aria-pressed={parAnnees}
              onClick={() => setParAnnees(!parAnnees)}
            >
              Échelle des années
            </Button>
          </Tooltip>
          {parAnnees && (
            <Select
              size="xs"
              w={{ base: "100%", sm: 150 }}
              data={[
                { value: "4", label: "Années serrées" },
                { value: "6", label: "Années normales" },
                { value: "9", label: "Années espacées" },
              ]}
              value={espacement}
              onChange={(v) => v && setEspacement(v)}
              aria-label="Espacement des années"
              allowDeselect={false}
            />
          )}
          {parAnnees && !echelle && noeuds.length > 0 && (
            <Text size="xs" c="dimmed">
              Aucune date de naissance connue dans cet arbre.
            </Text>
          )}
    </>
  );

  const fiche = selection?.personne && (
    <PanneauFiche
      key={selection.personne.id}
      individuId={selection.personne.id}
      pleineLargeur={telephone}
      sousTitre={[selection.parente, selection.sosa && vueArbre === "sablier" ? `Sosa ${[selection.sosa, ...(selection.autresSosa ?? [])].join(", ")}` : null].filter(Boolean).join(" · ") || null}
      estRacine={!!selection.racine}
      onFermer={() => setSelection(null)}
      onCentrer={() => changerRacine(selection.personne!.id)}
      onChoisir={(id) => {
        // Dans l'arbre affiché : on la sélectionne ; sinon on recentre l'arbre sur elle.
        const n = noeuds.find((x) => x.personne?.id === id && !x.double);
        if (n) setSelection(n);
        else changerRacine(id);
      }}
    />
  );

  return (
    <Stack gap={0} h="100%">
      <Group px={telephone ? "xs" : "md"} py="xs" gap={telephone ? "xs" : "md"} wrap={telephone ? "nowrap" : "wrap"} style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}>
        {!telephone && (
          <Group gap={6}>
            <IconBinaryTree2 size={22} />
            <Text fw={600} size="lg">
              Arbre
            </Text>
          </Group>
        )}
        <IndividuSelect
          w={telephone ? undefined : 320}
          style={telephone ? { flex: 1 } : undefined}
          placeholder="Personne racine (Sosa 1)"
          value={racineId}
          onChange={changerRacine}
          clearable={false}
        />
        {telephone ? (
          <ActionIcon variant="default" size="lg" onClick={() => setReglages(true)} aria-label="Réglages de l'arbre">
            <IconAdjustmentsHorizontal size={18} />
          </ActionIcon>
        ) : (
          reglagesArbre
        )}
      </Group>

      {!racineId ? (
        <Center flex={1}>
          <Text c="dimmed">Créez un individu pour commencer l'arbre.</Text>
        </Center>
      ) : (
        <Group gap={0} wrap="nowrap" align="stretch" flex={1} style={{ minHeight: 0 }}>
        <Box pos="relative" flex={1} style={{ minHeight: 0, minWidth: 0 }}>
          <Dessin
            cle={`${racineId}-${vueArbre}-${ascendants}-${descendants}-${remonter}-${descendre}-${parAnnees ? espacement : ""}`}
            noeuds={noeuds}
            liens={liens}
            couples={couples}
            echelle={echelle}
            selection={selection}
            misEnAvant={misEnAvant}
            apports={apports}
            onSelect={(n) => (n?.manquant ? (LECTURE_SEULE ? null : ajouterParent(n)) : setSelection(n))}
            onOuvrir={(n) => n.personne && ouvrirFiche(n.personne.id)}
          />
        </Box>
          {!telephone && fiche}
        </Group>
      )}
      {telephone && (
        <Drawer opened={!!fiche} onClose={() => setSelection(null)} position="bottom" size="75%" withCloseButton={false} padding={0}>
          {fiche}
        </Drawer>
      )}
      <Drawer opened={reglages} onClose={() => setReglages(false)} position="bottom" size="auto" title="Réglages de l'arbre">
        <Stack gap="sm" pb="md">
          {reglagesArbre}
        </Stack>
      </Drawer>
    </Stack>
  );
}

type DessinProps = {
  /** Change quand l'arbre change : on recadre alors l'affichage. */
  cle: string;
  noeuds: Noeud[];
  liens: Lien[];
  /** Parents dessinés dans deux branches : reliés par un pointillé. */
  couples?: LienCouple[];
  /** Vue « échelle des années » : lignes et étiquettes des années. */
  echelle: Echelle | null;
  selection: Noeud | null;
  /** Personnes à mettre en avant : les autres cases sont atténuées. Null : tout l'arbre normalement. */
  misEnAvant: Set<string> | null;
  /** Ce que les relevés ajoutent aux fiches : ampoule sur la case. */
  apports: Map<string, Apport[]>;
  onSelect: (n: Noeud | null) => void;
  onOuvrir: (n: Noeud) => void;
};

function Dessin({ cle, noeuds, liens, couples = [], echelle, selection, misEnAvant, apports, onSelect, onOuvrir }: DessinProps) {
  const { ref, width: cw, height: ch } = useElementSize();
  const svgRef = useRef<SVGSVGElement>(null);
  const [vue, setVue] = useState<Vue>({ x: 0, y: 0, s: 1 });
  const geste = useRef<{ cx: number; cy: number; vue: Vue; bouge: boolean; noeud: Noeud | null } | null>(null);
  const pincement = useRef(creerPincement()).current;
  const { tactile } = useEcran();
  const { nom, distinction } = useNoms();

  const ajuster = useCallback(() => {
    if (!cw || !ch || !noeuds.length) return;
    const minX = Math.min(...noeuds.map((n) => n.x)) - BOITE.l / 2 - 20;
    const maxX = Math.max(...noeuds.map((n) => n.x)) + BOITE.l / 2 + 20;
    const minY = Math.min(...noeuds.map((n) => n.y)) - BOITE.h / 2 - 20;
    const maxY = Math.max(...noeuds.map((n) => n.y)) + BOITE.h / 2 + 20;
    // À gauche, la bande des années ne doit pas recouvrir les cases.
    const bande = echelle ? BANDE_ANNEES : 0;
    const s = Math.min((cw - bande) / (maxX - minX), ch / (maxY - minY), 1.2);
    setVue({ s, x: (minX + maxX) / 2 - (cw + bande) / s / 2, y: (minY + maxY) / 2 - ch / s / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cw, ch, cle, noeuds.length]);
  /** Clic sur un exemplaire réduit : aller à la case principale. Le double-clic, lui, ouvre la fiche. */
  const saut = useRef<{ quand: number; noeud: Noeud } | null>(null);
  const vientDeSauter = () => !!saut.current && Date.now() - saut.current.quand < 500;
  const centrer = (n: Noeud) => setVue((v) => ({ ...v, x: n.x - cw / v.s / 2, y: n.y - ch / v.s / 2 }));
  useEffect(() => {
    // Le panneau qui s'ouvre change la largeur : rester sur la case où l'on vient d'aller.
    if (vientDeSauter()) centrer(saut.current!.noeud);
    else ajuster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ajuster]);

  const zoomer = (f: number, cx = cw / 2, cy = ch / 2) =>
    setVue((v) => {
      const s = Math.min(Math.max(v.s * f, 0.05), 4);
      return { s, x: v.x + cx / v.s - cx / s, y: v.y + cy / v.s - cy / s };
    });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const molette = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomer(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    svg.addEventListener("wheel", molette, { passive: false });
    return () => svg.removeEventListener("wheel", molette);
  });

  const noeudSous = (e: RPointerEvent) => {
    const c = (e.target as Element).closest("[data-noeud]")?.getAttribute("data-noeud");
    return noeuds.find((n) => n.cle === c) ?? null;
  };

  const h = BOITE.h;
  const l = BOITE.l;
  const simple = vue.s < SEUIL_SIMPLE;

  const choisir = (n: Noeud | null) => {
    const principal = n?.double && noeuds.find((x) => x.cle === n.double!.cle);
    if (!principal) return onSelect(n);
    saut.current = { quand: Date.now(), noeud: principal };
    centrer(principal);
    onSelect(principal);
  };

  // Bas du plus bas des parents de chaque case : les traits d'un couple se rejoignent à la même hauteur.
  const basParents = useMemo(() => {
    const m = new Map<string, number>();
    for (const { parent, enfant } of liens) m.set(enfant.cle, Math.max(m.get(enfant.cle) ?? -Infinity, parent.y + BOITE.h / 2));
    return m;
  }, [liens]);

  const annees = useMemo(() => {
    if (!echelle) return [];
    const pas = pasAnnees((echelle.y(1) - echelle.y(0)) * vue.s);
    const res: number[] = [];
    for (let a = Math.floor(echelle.min / pas) * pas - pas; a <= echelle.max + pas * 2; a += pas) res.push(a);
    return res;
  }, [echelle, vue.s]);

  return (
    <Box ref={ref} h="100%" style={{ overflow: "hidden", background: "var(--t-fond-doux)" }}>
      <svg
        ref={svgRef}
        width={cw}
        height={ch}
        viewBox={`${vue.x} ${vue.y} ${cw / vue.s || 1} ${ch / vue.s || 1}`}
        style={{ display: "block", cursor: geste.current?.bouge ? "grabbing" : "grab", userSelect: "none", touchAction: "none" }}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.button !== 1) return;
          pincement.poser(e);
          // Deuxième doigt : c'est un zoom, pas un glisser ni un toucher de case.
          if (pincement.actif()) {
            geste.current = null;
            return;
          }
          geste.current = { cx: e.clientX, cy: e.clientY, vue, bouge: false, noeud: noeudSous(e) };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // sans importance
          }
        }}
        onPointerMove={(e) => {
          const z = pincement.bouger(e);
          if (z) {
            const r = e.currentTarget.getBoundingClientRect();
            zoomer(z.facteur, z.cx - r.left, z.cy - r.top);
            return;
          }
          const g = geste.current;
          if (!g) return;
          const dx = e.clientX - g.cx;
          const dy = e.clientY - g.cy;
          if (!g.bouge && Math.hypot(dx, dy) < 4) return;
          g.bouge = true;
          setVue({ ...g.vue, x: g.vue.x - dx / g.vue.s, y: g.vue.y - dy / g.vue.s });
        }}
        onPointerUp={(e) => {
          pincement.retirer(e);
          const g = geste.current;
          geste.current = null;
          if (g && !g.bouge && !vientDeSauter()) choisir(g.noeud);
        }}
        onPointerCancel={(e) => {
          pincement.retirer(e);
          geste.current = null;
        }}
        onDoubleClick={(e) => {
          const n = vientDeSauter() ? saut.current!.noeud : noeudSous(e as unknown as RPointerEvent);
          if (n?.personne) onOuvrir(n);
        }}
      >
        {echelle &&
          annees.map((a) => (
            <line key={a} x1={vue.x} x2={vue.x + cw / vue.s} y1={echelle.y(a)} y2={echelle.y(a)} stroke="var(--t-trait)" strokeWidth={1 / vue.s} strokeDasharray={`${2 / vue.s} ${5 / vue.s}`} />
          ))}
        <g opacity={misEnAvant ? 0.35 : undefined}>
        {/* Couples dans deux branches : pointillé rose entre les deux cases, au-dessus. */}
        {couples.map((c, i) => {
          const [g, dr] = c.a.x < c.b.x ? [c.a, c.b] : [c.b, c.a];
          const yh = g.y - h / 2 - 18;
          return (
            <path
              key={`c${i}`}
              d={`M${g.x},${g.y - h / 2} V${yh} H${dr.x} V${dr.y - h / 2}`}
              fill="none"
              stroke="#e64980"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              opacity={0.7}
            />
          );
        })}
        {/* Liens en équerre : du bas du parent au haut de l'enfant. */}
        {liens.map((lk, i) => {
          const y1 = lk.parent.y + h / 2;
          const y2 = lk.enfant.y - h / 2;
          // À l'échelle des années, les hauteurs varient : on passe juste sous le couple.
          const bas = basParents.get(lk.enfant.cle) ?? y1;
          const ym = echelle && bas + 14 < y2 ? bas + 14 : (bas + y2) / 2;
          // Plusieurs unions : un départ décalé sous la case et une couleur par union.
          const u = lk.union;
          const decalage = u ? Math.min(48, (l - 60) / Math.max(1, u.total - 1)) : 0;
          const x1 = u ? lk.parent.x + (u.rang - (u.total - 1) / 2) * decalage : lk.parent.x;
          return (
            <path
              key={i}
              d={`M${x1},${y1} V${ym} H${lk.enfant.x} V${y2}`}
              fill="none"
              stroke={u ? couleurUnion(u) : lk.implexe ? VIOLET : "#adb5bd"}
              strokeWidth={u || lk.implexe ? 2 : 1.5}
              strokeDasharray={lk.parent.manquant ? "4 4" : undefined}
            />
          );
        })}

        </g>
        {noeuds.map((n) => {
          const attenue = misEnAvant && !(n.personne && misEnAvant.has(n.personne.id)) && selection?.cle !== n.cle ? 0.25 : undefined;
          const x = n.x - l / 2;
          const y = n.y - h / 2;
          if (n.manquant?.inconnu) {
            return (
              <g key={n.cle} opacity={attenue}>
                <rect x={x} y={y} width={l} height={h} rx={10} fill="var(--t-case-vide)" stroke="var(--t-trait)" strokeDasharray="2 3" />
                <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={13} fontStyle="italic" fill="var(--t-texte-doux)">
                  {n.manquant.role === "pere" ? "Père inconnu" : "Mère inconnue"}
                </text>
              </g>
            );
          }
          if (n.manquant) {
            return (
              <g key={n.cle} data-noeud={n.cle} opacity={attenue} style={{ cursor: "pointer" }}>
                <rect x={x} y={y} width={l} height={h} rx={10} fill="var(--t-case)" fillOpacity={0.6} stroke="var(--t-trait)" strokeDasharray="6 4" />
                <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={14} fill="var(--t-texte-doux)">
                  {LECTURE_SEULE ? "" : "+ "}
                  {n.manquant.role === "pere" ? "Père" : "Mère"}
                  {LECTURE_SEULE ? " ?" : ""}
                </text>
              </g>
            );
          }
          const p = n.personne!;
          const couleur = COULEUR_SEXE[p.sexe ?? ""] ?? "#adb5bd";
          const sel = selection?.personne?.id === p.id;
          if (n.double) {
            return (
              <g key={n.cle} data-noeud={n.cle} opacity={attenue} style={{ cursor: "pointer" }}>
                <title>{`${nom(p)} : même personne que le Sosa ${n.double.sosa} (cliquer pour y aller)`}</title>
                <rect x={x} y={y} width={l} height={h} rx={10} fill="var(--t-case)" stroke={sel ? "#0ca678" : couleur} strokeWidth={sel ? 3 : 1.5} strokeDasharray="5 4" />
                <text x={x + 14} y={y + (simple ? 34 : 22)} fontSize={simple ? 22 : 14} fontWeight={700} fill="var(--t-texte-2)">
                  {tronquer((p.nom ?? "?").toUpperCase(), simple ? 12 : 16)}
                </text>
                {!simple && (
                  <>
                    <text x={x + l - 8} y={y + 16} textAnchor="end" fontSize={11} fill="var(--t-texte-doux)">
                      {n.sosa}
                    </text>
                    <text x={x + 14} y={y + 40} fontSize={13} fill="var(--t-texte-3)">
                      {tronquer(p.prenoms ?? "", 24)}
                    </text>
                  </>
                )}
                <text x={x + 14} y={y + (simple ? 68 : 74)} fontSize={simple ? 20 : 12} fontWeight={600} fill={VIOLET}>
                  {simple ? `= ${n.double.sosa}` : `Même personne que ${n.double.sosa}`}
                </text>
              </g>
            );
          }
          const numeros = [n.sosa, ...(n.autresSosa ?? [])];
          // Homonymes : le qualificatif ou le nom de la mère après les prénoms (les dates sont déjà dans la case).
          const d = distinction(p.id);
          const marque = d?.qualificatif ?? d?.mere ?? null;
          const plus = apports.get(p.id);
          const rayon = simple ? 16 : 11;
          return (
            <g key={n.cle} data-noeud={n.cle} opacity={attenue} style={{ cursor: "pointer" }}>
              <title>{nom(p)}</title>
              <rect
                x={x}
                y={y}
                width={l}
                height={h}
                rx={10}
                fill={n.racine ? "var(--t-case-racine)" : "var(--t-case)"}
                stroke={sel ? "#0ca678" : couleur}
                strokeWidth={sel || n.racine ? 3 : 1.5}
                strokeDasharray={n.temps?.estimee ? "5 4" : undefined}
              />
              {n.parente && !simple && (
                <text x={n.x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill="#0ca678">
                  {n.parente}
                </text>
              )}
              <rect x={x} y={y + 8} width={4} height={h - 16} rx={2} fill={couleur} />
              {n.sosa && !simple && (
                <text x={x + l - 8} y={y + 16} textAnchor="end" fontSize={11} fontWeight={n.autresSosa ? 600 : undefined} fill={n.autresSosa ? VIOLET : "var(--t-texte-doux)"}>
                  {n.autresSosa && <title>{`Même ancêtre par plusieurs branches : Sosa ${numeros.join(", ")}`}</title>}
                  {numeros.length > 2 ? `${n.sosa} +${numeros.length - 1}` : numeros.join(" · ")}
                </text>
              )}
              {/* Actes reliés : naissance, mariage, décès (couleur = relié, pastille orange = à portée, gris = à trouver). */}
              {actesDeVie({ ...p, aPortee: actesAPortee(p) }).map(({ Icone, couleur, quoi, relie, portee, rang }) => (
                <g key={quoi}>
                  <title>{libelleActe({ quoi, relie, portee })}</title>
                  {portee && (
                    <circle cx={simple ? x + l - 18 : x + l - 15} cy={y + (simple ? 24 + rang * 26 : 31 + rang * 18)} r={simple ? 13 : 9} fill={PASTILLE.fond} />
                  )}
                  {simple ? (
                    <Icone x={x + l - 28} y={y + 14 + rang * 26} size={20} stroke={relie || portee ? 2.2 : 1.5} color={relie ? couleur : portee ? PASTILLE.icone : "var(--t-inactif)"} />
                  ) : (
                    <Icone x={x + l - 22} y={y + 24 + rang * 18} size={14} stroke={relie || portee ? 2 : 1.5} color={relie ? couleur : portee ? PASTILLE.icone : "var(--t-inactif)"} />
                  )}
                </g>
              ))}
              {simple ? (
                // Vue d'ensemble : nom et prénoms seulement, en gros.
                <>
                  {p.portrait && <PortraitSvg portrait={p.portrait} cx={x + 38} cy={n.y} r={26} couleur={couleur} />}
                  <text x={x + (p.portrait ? 72 : 14)} y={y + 34} fontSize={22} fontWeight={700} fill="var(--t-texte)">
                    {tronquer((p.nom ?? "?").toUpperCase(), p.portrait ? 8 : 12)}
                  </text>
                  {lignes(p.prenoms ?? "", p.portrait ? 10 : 15, 2).map((ligne, k) => (
                    <text key={k} x={x + (p.portrait ? 72 : 14)} y={y + 62 + k * 22} fontSize={18} fill="var(--t-texte-2)">
                      {ligne}
                    </text>
                  ))}
                </>
              ) : (
                <>
                {/* Portrait en haut à gauche ; nom et prénoms décalés à sa droite. */}
                {p.portrait && <PortraitSvg portrait={p.portrait} cx={x + 32} cy={y + 30} r={20} couleur={couleur} />}
                <text x={x + (p.portrait ? 58 : 14)} y={y + 22} fontSize={14} fontWeight={700} fill="var(--t-texte)">
                  {tronquer((p.nom ?? "?").toUpperCase(), (p.portrait ? 11 : 16) - (n.autresSosa ? 4 : 0))}
                </text>
                <text x={x + (p.portrait ? 58 : 14)} y={y + 40} fontSize={13} fill="var(--t-texte-2)">
                  {marque ? (
                    <>
                      {tronquer(p.prenoms ?? "", Math.max(6, (p.portrait ? 15 : 21) - Math.min(marque.length, 10) - 3))}
                      <tspan fill="var(--t-texte-3)">{` (${tronquer(marque, 10)})`}</tspan>
                    </>
                  ) : (
                    tronquer(p.prenoms ?? "", p.portrait ? 15 : 21)
                  )}
                </text>
                <text x={x + 14} y={y + 60} fontSize={12} fill="var(--t-texte-3)">
                  {tronquer(ligneNaissance(p), 24)}
                </text>
                <text x={x + 14} y={y + 77} fontSize={12} fill="var(--t-texte-3)">
                  {tronquer(ligneDeces(p), 24)}
                </text>
                {!!n.conjoints?.length && (!n.sosa || n.racine) && (
                  <text x={x + 14} y={y + 96} fontSize={11} fill="var(--t-texte-doux)">
                    {n.conjoints.length === 1 ? (
                      `∞ ${tronquer(nomComplet(n.conjoints[0]), 24)}`
                    ) : (
                      // Plusieurs unions : les noms, dans la couleur des traits de chaque union.
                      <>
                        ∞{" "}
                        {n.conjoints.slice(0, 3).map((c, k) => (
                          <tspan key={c.id} fill={COULEURS_UNIONS[k]} fontWeight={600}>
                            {k > 0 ? " · " : ""}
                            {tronquer(c.nom ?? c.prenoms ?? "?", n.conjoints!.length > 2 ? 9 : 13)}
                          </tspan>
                        ))}
                        {n.conjoints.length > 3 ? " …" : ""}
                      </>
                    )}
                  </text>
                )}
                </>
              )}
              {/* Ampoule dans le coin : les relevés en disent plus que la fiche. */}
              {plus && (
                <g>
                  <title>{["Dans les relevés :", ...plus.map(phraseApport)].join("\n")}</title>
                  <circle cx={x + 5} cy={y + 2} r={rayon} fill={AMPOULE.fond} stroke="var(--t-case)" strokeWidth={2} />
                  <IconBulb x={x + 5 - rayon * 0.7} y={y + 2 - rayon * 0.7} size={rayon * 1.4} stroke={2} color={AMPOULE.icone} />
                </g>
              )}
            </g>
          );
        })}
        {/* Année de naissance sur le bord gauche : point (connue) ou barre (plage) ; trait si la case est décalée. */}
        {echelle &&
          noeuds.map((n) => {
            if (!n.temps || !n.personne) return null;
            const { y: ya, plage, estimee } = n.temps;
            const x = n.x - l / 2;
            return (
              <g key={`t${n.cle}`} opacity={misEnAvant && !misEnAvant.has(n.personne.id) ? 0.25 : undefined} pointerEvents="none">
                {Math.abs(n.y - ya) > h / 2 && <path d={`M${x},${ya} V${n.y}`} stroke={VIOLET} strokeWidth={1.5} strokeDasharray="2 3" />}
                {plage ? (
                  <rect x={x - 3} y={echelle.y(plage.min)} width={6} height={echelle.y(plage.max) - echelle.y(plage.min)} rx={3} fill={VIOLET} fillOpacity={0.55} />
                ) : (
                  <circle cx={x} cy={ya} r={5} fill={estimee ? "var(--t-case)" : VIOLET} stroke={VIOLET} strokeWidth={1.5} />
                )}
              </g>
            );
          })}
        {/* Étiquettes des années, toujours au bord gauche de l'écran. */}
        {echelle && (
          <g transform={`translate(${vue.x} 0)`} pointerEvents="none">
            <rect x={0} y={vue.y} width={BANDE_ANNEES / vue.s} height={ch / vue.s} fill="var(--t-fond-doux)" />
            {annees.map((a) => (
              <g key={a} transform={`translate(0 ${echelle.y(a)}) scale(${1 / vue.s})`}>
                <text x={8} y={4} fontSize={12} fill="var(--t-texte-3)">
                  {a}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>

      <Paper pos="absolute" bottom={12} left={12} shadow="sm" p={6} withBorder>
        <Group gap={6}>
          <Tooltip label="Dézoomer">
            <ActionIcon variant="default" onClick={() => zoomer(1 / 1.25)}>
              <IconZoomOut size={16} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Zoomer">
            <ActionIcon variant="default" onClick={() => zoomer(1.25)}>
              <IconZoomIn size={16} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Tout afficher">
            <ActionIcon variant="default" onClick={ajuster}>
              <IconArrowsMaximize size={16} />
            </ActionIcon>
          </Tooltip>
          <Text size="xs" c="dimmed" px={4}>
            {tactile ? "Toucher : détails · deux doigts : zoom" : "Clic : détails · double-clic : fiche"}
            {LECTURE_SEULE ? "" : " · case pointillée : ajouter le parent"}
          </Text>
        </Group>
      </Paper>
    </Box>
  );
}
