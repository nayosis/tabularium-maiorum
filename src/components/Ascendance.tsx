import { useMemo } from "react";
import { Text, Tooltip } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { donneesArbre } from "../data/individus";
import { compterAncetres } from "../lib/ascendance";

/** « 42 ancêtres : 18 sûrs, 24 sans acte · 7 générations » */
export function Ascendance({ individuId }: { individuId: string }) {
  const { data } = useQuery({ queryKey: ["arbre"], queryFn: donneesArbre });
  const a = useMemo(() => (data ? compterAncetres(data, individuId) : null), [data, individuId]);
  if (!a?.total) return null;
  const s = (n: number) => (n > 1 ? "s" : "");
  const sans = a.total - a.avecActe;
  return (
    <Tooltip
      label="Ancêtres présents dans l'arbre, sans compter cette personne. Sûr : son acte de naissance est relié. Un ancêtre présent par plusieurs branches compte une fois."
      multiline
      w={320}
    >
      <Text size="sm" c="dimmed" w="fit-content">
        {a.total} ancêtre{s(a.total)} :{" "}
        <Text span size="sm" c="teal.7" fw={600}>
          {a.avecActe} sûr{s(a.avecActe)}
        </Text>
        , {sans} sans acte · {a.generations} génération{s(a.generations)}
      </Text>
    </Tooltip>
  );
}
