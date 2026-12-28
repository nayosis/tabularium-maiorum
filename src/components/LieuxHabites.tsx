import { Group, Paper, Text, Timeline } from "@mantine/core";
import { IconHome } from "@tabler/icons-react";
import { periode, type Sejour } from "../lib/domiciles";
import { cleTexte } from "../lib/synthese";
import { AnchorLink } from "./AnchorLink";

const MAX_SOURCES = 3;

/** Lieux d'habitation dans l'ordre des dates, chacun avec les actes qui l'indiquent. */
export function ListeLieuxHabites({ sejours }: { sejours: Sejour[] }) {
  return (
    <Timeline bulletSize={14} lineWidth={2} color="#f08c00" active={sejours.length}>
      {sejours.map((s, i) => (
        <Timeline.Item
          key={i}
          title={
            <Text size="sm" fw={600}>
              {periode(s) || "Sans date"}
            </Text>
          }
        >
          <Text size="sm">
            {s.lieu ? `${s.lieu.nom}${s.lieu.departement ? ` (${s.lieu.departement})` : ""}` : s.texte}
            {s.lieu && cleTexte(s.lieu.nom) !== cleTexte(s.texte) && (
              <Text span size="sm" c="dimmed">
                {" "}
                · « {s.texte} »
              </Text>
            )}
          </Text>
          <Group gap={8}>
            {s.sources.slice(0, MAX_SOURCES).map((x) => (
              <AnchorLink key={x.releveId} to="/actes/$acteId" params={{ acteId: x.acteId }} search={{ releve: x.releveId }} size="xs">
                {x.acteTitre}
              </AnchorLink>
            ))}
            {s.sources.length > MAX_SOURCES && (
              <Text size="xs" c="dimmed">
                + {s.sources.length - MAX_SOURCES}
              </Text>
            )}
          </Group>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

/** Fiche : le bloc « Lieux d'habitation » (rien si aucun relevé n'en indique). */
export function LieuxHabites({ sejours }: { sejours: Sejour[] }) {
  if (!sejours.length) return null;
  return (
    <Paper withBorder p="md">
      <Group gap="xs" mb="sm">
        <IconHome size={18} />
        <Text fw={600}>Lieux d'habitation</Text>
        <Text size="xs" c="dimmed">
          domiciles déclarés dans les actes et registres matricules
        </Text>
      </Group>
      <ListeLieuxHabites sejours={sejours} />
    </Paper>
  );
}
