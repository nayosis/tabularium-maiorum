import { useMemo } from "react";
import { Badge, Group, Stack, Text, Tooltip } from "@mantine/core";
import { IconBulb } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { relevesRattaches } from "../data/releves";
import { apportsReleves, LIBELLES_APPORT, phraseApport, valeurApport, type Apport, type ChampApport } from "../lib/apports";
import { useIndividus } from "./selects";

/** Ampoule « les relevés en disent plus » : mêmes couleurs en thème clair et sombre. */
export const AMPOULE = { fond: "#ffe066", icone: "#5c4400" };

/** Pour chaque individu dont les relevés complètent la fiche : ce qu'ils apportent. */
export function useApports(): Map<string, Apport[]> {
  const { data: individus } = useIndividus();
  const { data: releves } = useQuery({ queryKey: ["releves-rattaches"], queryFn: relevesRattaches });
  return useMemo(() => {
    const res = new Map<string, Apport[]>();
    if (!individus || !releves) return res;
    const parIndividu = Map.groupBy(releves, (r) => r.individuId);
    for (const i of individus) {
      const siens = parIndividu.get(i.id);
      const apports = siens ? apportsReleves(i, siens) : [];
      if (apports.length) res.set(i.id, apports);
    }
    return res;
  }, [individus, releves]);
}

const Details = ({ apports }: { apports: Apport[] }) => (
  <Stack gap={0}>
    <Text size="xs" fw={600}>
      Dans les relevés :
    </Text>
    {apports.map((a) => (
      <Text key={a.champ} size="xs">
        {phraseApport(a)}
        {a.discordant ? " — les relevés ne concordent pas" : ""}
      </Text>
    ))}
  </Stack>
);

/** Sous le nom d'une fiche : « Relevés plus complets : naissance, lieu de décès ». */
export function BadgeApports({ apports }: { apports: Apport[] }) {
  if (!apports.length) return null;
  return (
    <Tooltip label={<Details apports={apports} />} multiline maw={380}>
      <Badge
        tt="none"
        size="md"
        leftSection={<IconBulb size={13} />}
        style={{ background: AMPOULE.fond, color: AMPOULE.icone, cursor: "help" }}
      >
        Relevés plus complets : {apports.map((a) => LIBELLES_APPORT[a.champ]).join(", ")}
      </Badge>
    </Tooltip>
  );
}

/** Dans une liste ou un panneau : la valeur trouvée dans les relevés, sous celle de la fiche. */
export function LignesApport({ apports = [], champs }: { apports?: Apport[]; champs: ChampApport[] }) {
  const siens = apports.filter((a) => champs.includes(a.champ));
  if (!siens.length) return null;
  const ligne = (signe: string, quoi: "naissance" | "deces") => {
    const valeurs = siens.filter((a) => a.champ === quoi || a.champ === `${quoi}Lieu`).map(valeurApport);
    return valeurs.length ? `${signe} ${valeurs.join(" · ")}` : null;
  };
  return (
    <Tooltip label={<Details apports={siens} />} multiline maw={380}>
      <Group gap={4} wrap="nowrap" w="fit-content" px={4} style={{ background: AMPOULE.fond, color: AMPOULE.icone, borderRadius: 4 }}>
        <IconBulb size={13} style={{ flexShrink: 0 }} />
        <Text size="xs">{[ligne("°", "naissance"), ligne("†", "deces")].filter(Boolean).join("  ")}</Text>
      </Group>
    </Tooltip>
  );
}
