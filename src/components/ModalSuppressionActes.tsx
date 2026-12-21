import { useEffect, useState } from "react";
import { Alert, Anchor, Button, Checkbox, Group, Loader, Modal, ScrollArea, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconTrash } from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apercuSuppressionActes, supprimerActes, type RaisonRefus } from "../data/actes";
import { ecrire } from "../lib/query";

export function libelleRaison(r: RaisonRefus): string {
  switch (r.type) {
    case "naissance":
      return `Acte de naissance de ${r.individuNom}`;
    case "deces":
      return `Acte de décès de ${r.individuNom}`;
    case "mariage":
      return "Acte de mariage d'un couple";
    case "filiation":
      return "Établit un lien de filiation";
    case "index":
      return `Cité par une ligne de l'index « ${r.titre} »`;
  }
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
/** « supprimé », « supprimées »… accordé avec le nombre et le genre (une photo, un document). */
const accord = (n: number, mot: string, feminin: boolean) => `${mot}${feminin ? "e" : ""}${n > 1 ? "s" : ""}`;

export function ModalSuppressionActes(props: {
  ids: string[];
  opened: boolean;
  onClose: () => void;
  onFait: () => void;
}) {
  const { ids, opened, onClose, onFait } = props;
  const [enCours, setEnCours] = useState(false);
  // Vider la sélection seulement une fois la modale refermée : sinon l'aperçu se recharge
  // sur une liste vide pendant l'animation de fermeture (« Supprimer 0 »).
  const [fait, setFait] = useState(false);
  // Écartés que l'utilisateur veut supprimer quand même (leurs liens de preuve seront retirés).
  const [forces, setForces] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (opened) setForces(new Set());
  }, [opened]);
  const forcer = [...forces].sort();
  const apercu = useQuery({
    queryKey: ["apercuSuppression", [...ids].sort(), forcer],
    queryFn: () => apercuSuppressionActes(ids, forcer),
    enabled: opened && ids.length > 0,
    staleTime: 0,
    gcTime: 0,
    // Cocher un écarté recalcule l'aperçu (un index forcé libère ses cibles) : on garde l'ancien pendant ce temps.
    placeholderData: keepPreviousData,
  });

  const supprimables = apercu.data?.supprimables ?? [];
  const ecartes = apercu.data?.ecartes ?? [];
  const forcesListe = ecartes.filter((e) => e.force);
  const avertissements = apercu.data?.avertissements ?? [];
  const aSupprimer = [...supprimables, ...forcesListe];
  const toutesPhotos = aSupprimer.length > 0 && aSupprimer.every((a) => a.nature === "photo");
  const mot = toutesPhotos ? "photo" : "document";
  const n = aSupprimer.length;
  const basculerForce = (id: string, coche: boolean) =>
    setForces((prec) => {
      const s = new Set(prec);
      if (coche) s.add(id);
      else s.delete(id);
      return s;
    });
  const taches = avertissements.reduce((s, a) => s + a.taches, 0);
  const portraits = avertissements.reduce((s, a) => s + a.portraits, 0);

  const confirmer = async () => {
    setEnCours(true);
    try {
      // Les forcés font partie du lot : le serveur ne supprime que les documents demandés.
      const res = await ecrire(() => supprimerActes(
          aSupprimer.map((a) => a.id),
          forcesListe.map((a) => a.id),
        ));
      if (!res) return;
      const ecart = res.supprimes.length !== n;
      notifications.show({
        color: ecart ? "orange" : "teal",
        message:
          `${pluriel(res.supprimes.length, mot)} ${accord(res.supprimes.length, "supprimé", toutesPhotos)}` +
          (res.ecartes.length ? ` · ${res.ecartes.length} écarté${res.ecartes.length > 1 ? "s" : ""}` : "") +
          (ecart ? " (le résultat diffère de l'aperçu : une liaison a changé entre-temps)" : ""),
      });
      setFait(true);
      onClose();
    } finally {
      setEnCours(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      onExitTransitionEnd={() => {
        if (!fait) return;
        setFait(false);
        onFait();
      }}
      title="Supprimer la sélection"
      size="lg"
    >
      <Stack gap="md">
        {apercu.isLoading && <Loader size="sm" />}
        {apercu.isError && <Alert color="red">{apercu.error instanceof Error ? apercu.error.message : String(apercu.error)}</Alert>}
        {apercu.data && (
          <>
            {n > 0 ? (
              <Text size="sm">
                {pluriel(n, mot)} {n > 1 ? "seront" : "sera"} {accord(n, "supprimé", toutesPhotos)} définitivement (images, relevés et zones compris). Les personnes identifiées restent dans l'arbre.
              </Text>
            ) : (
              <Text size="sm">
                {ecartes.length ? "Aucun document ne peut être supprimé sans retirer de liens de preuve." : "Aucun document ne peut être supprimé."}
              </Text>
            )}
            {ecartes.length > 0 && (
              <Alert
                color="orange"
                title={`${ecartes.length} servant de preuve, ${ecartes.length > 1 ? "écartés" : "écarté"} sauf si ${ecartes.length > 1 ? "cochés" : "coché"}`}
              >
                <Stack gap={8}>
                  <Checkbox
                    size="xs"
                    label="Supprimer quand même tous ceux-ci"
                    checked={forcesListe.length === ecartes.length}
                    indeterminate={forcesListe.length > 0 && forcesListe.length < ecartes.length}
                    onChange={(e) => {
                      const coche = e.currentTarget.checked;
                      setForces(coche ? new Set(ecartes.map((a) => a.id)) : new Set());
                    }}
                  />
                  <ScrollArea.Autosize mah={220}>
                    <Stack gap={6}>
                      {ecartes.map((a) => (
                        <Group key={a.id} gap="xs" wrap="nowrap" align="flex-start">
                          <Checkbox
                            size="xs"
                            mt={3}
                            aria-label={`Supprimer quand même ${a.titre}`}
                            checked={a.force}
                            onChange={(e) => basculerForce(a.id, e.currentTarget.checked)}
                          />
                          <div>
                            <Anchor size="sm" fw={600} href={`/actes/${a.id}`} target="_blank" rel="noreferrer">
                              {a.titre || "(sans titre)"}
                            </Anchor>
                            {a.raisons.map((r, i) => (
                              <Text key={i} size="xs" c="dimmed">
                                {libelleRaison(r)}
                              </Text>
                            ))}
                          </div>
                        </Group>
                      ))}
                    </Stack>
                  </ScrollArea.Autosize>
                  {forcesListe.length > 0 && (
                    <Text size="xs" c="red">
                      {forcesListe.length > 1 ? "Ces documents seront supprimés" : "Ce document sera supprimé"} : les fiches (naissance, décès, mariage,
                      filiation) et les lignes d'index qui les citent perdront ce lien de preuve.
                    </Text>
                  )}
                </Stack>
              </Alert>
            )}
            {(taches > 0 || portraits > 0) && (
              <Text size="sm" c="dimmed">
                {[
                  taches > 0 && `${pluriel(taches, "recherche")} ${taches > 1 ? "perdront leur" : "perdra son"} document associé`,
                  portraits > 0 && `${pluriel(portraits, "portrait")} de ${portraits > 1 ? "personnes seront retirés" : "personne sera retiré"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            )}
            {apercu.data.inconnus.length > 0 && (
              <Text size="xs" c="dimmed">
                {apercu.data.inconnus.length} déjà supprimé{apercu.data.inconnus.length > 1 ? "s" : ""}
              </Text>
            )}
          </>
        )}
        <Group justify="flex-end">
          {apercu.data && n === 0 ? (
            <Button variant="default" onClick={onClose}>
              Fermer
            </Button>
          ) : (
            <>
              <Button variant="default" onClick={onClose}>
                Annuler
              </Button>
              <Button color="red" leftSection={<IconTrash size={16} />} loading={enCours} disabled={!apercu.data || n === 0} onClick={confirmer}>
                Supprimer {n}
              </Button>
            </>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}
