# Journal des versions

Les changements notables de Tabularium Maiorum, version par version.
Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et la numérotation [SemVer](https://semver.org/lang/fr/).

## [Non publié]

## [1.14.0] — 2026-12-28

### Ajouté

- **Nombre d'ancêtres.** La fiche et le panneau de l'arbre indiquent combien d'ancêtres sont connus, combien sont sûrs
  (acte de naissance relié) et sur combien de générations. Un ancêtre présent par plusieurs branches compte une fois.
- **Relevés plus complets que la fiche.** Une ampoule jaune signale les personnes dont un relevé donne une date ou un
  lieu de naissance ou de décès absent de la fiche, ou une date plus précise. Elle apparaît sur la case de l'arbre
  (détail au survol) et sur la fiche, où « Utiliser » reporte la valeur sous le champ concerné. Le bouton « Relevés
  plus complets » les met en avant dans l'arbre et en donne la liste dans les individus. Une date qui contredit la
  fiche n'est pas signalée par l'ampoule.
- **Lieux d'habitation.** La fiche et le panneau de l'arbre retracent les domiciles par date, avec les actes qui les
  indiquent : domiciles déclarés dans les actes et adresses des registres matricules. « En cette commune » est compris
  comme la commune de l'acte. Le parcours de vie les place aussi sur sa carte, qui ne montrait que les adresses
  militaires.

### Modifié

- **Couleurs des relevés de mariage.** L'époux est en bleu et l'épouse en rose, au lieu du jaune commun ; leurs parents
  sont en bleu et rose, entourés de tirets du côté de l'époux et de pointillés du côté de l'épouse. Les actes déjà
  saisis changent d'eux-mêmes ; une couleur choisie à la main est conservée.

### English

- **Number of ancestors.** The person's page and the tree panel show how many ancestors are known, how many are certain
  (birth record linked) and over how many generations. An ancestor found through several branches counts once.
- **Transcriptions more complete than the person's page.** A yellow bulb marks people for whom a transcription gives a
  birth or death date or place missing from their page, or a more precise date. It appears on the tree box (details on
  hover) and on the person's page, where “Utiliser” copies the value into the field. The “Relevés plus complets” button
  highlights them in the tree and lists them on the people page. A date that contradicts the page is not marked.
- **Places of residence.** The person's page and the tree panel list homes by date, with the records that mention them:
  homes stated in records and addresses from military registers. “En cette commune” is read as the record's own place.
  The life journey map shows them too; it only showed military addresses before.
- **Colours in marriage records.** The groom is blue and the bride pink, instead of the same yellow; their parents are
  blue and pink, with a dashed outline on the groom's side and a dotted one on the bride's. Existing records change
  automatically; a colour chosen by hand is kept.

## [1.13.0] — 2026-12-26

### Ajouté

- **Arbre : ancêtres en double.** Quand un même couple est ancêtre par deux branches (mariage entre cousins), il n'est
  plus dessiné comme deux couples différents. Branches voisines : une seule case par personne, reliée en violet à ses
  enfants. Branches éloignées : le second exemplaire est réduit, en pointillé, avec « Même personne que 74 » ; un clic
  y mène, et ses ancêtres ne sont dessinés qu'une fois. La case principale porte tous ses numéros Sosa (« 74 · 76 »).
- **Arbre : échelle des années.** En option, chaque personne est placée à la hauteur de son année de naissance, avec
  les années à gauche. Point : année connue ; barre : date approximative ; case en pointillé : année estimée d'après
  les proches. Trois espacements au choix ; disponible aussi dans la vue « Famille élargie ».

### English

- **Tree: repeated ancestors.** A couple who are ancestors through two branches (cousins marrying) is no longer drawn
  as two different couples. Neighbouring branches: one box per person, linked in purple to their children. Distant
  branches: the second copy is reduced and dashed, with “Même personne que 74”; click it to go there, and its ancestors
  are drawn only once. The main box shows all its Sosa numbers (“74 · 76”).
- **Tree: year scale.** Optionally, each person is placed at the height of their birth year, with the years on the
  left. Dot: known year; bar: approximate date; dashed box: year estimated from relatives. Three spacings; also
  available in the “Famille élargie” view.

## [1.12.0] — 2026-12-26

### Ajouté

- **Arbre : actes à portée.** Une pastille orange signale les actes de naissance et de décès qui manquent alors que
  le jour exact et la commune sont déjà connus (par un acte de mariage, par exemple) : il ne reste qu'à ouvrir le bon
  registre. Le bouton « Actes à portée » les compte dans l'arbre affiché et atténue les autres personnes ; le panneau
  de la personne le rappelle sous la date et le lieu.
- **Photos : vue liste.** Une bascule Grille / Liste, mémorisée ; la liste montre la miniature, le titre, la date,
  l'album, les personnes et le lieu.
- **Suppression groupée** des photos (en vue liste) et des documents : cocher, puis « Supprimer ». La confirmation
  indique ce qui sera supprimé. Les documents qui servent de preuve (naissance, décès, mariage, filiation, ligne
  d'index) sont écartés, avec la raison ; on peut les cocher pour les supprimer quand même, ce qui retire les liens
  de preuve vers eux. Merci à Adrien Corvisier.

### English

- **Tree: records within reach.** An orange badge marks missing birth and death records when the exact day and the
  place are already known (from a marriage record, for instance): just open the right register. The “Actes à portée”
  button counts them in the displayed tree and dims everyone else; the person's panel repeats it under the date and
  place.
- **Photos: list view.** A remembered Grid / List switch; the list shows the thumbnail, title, date, album, people
  and place.
- **Bulk deletion** of photos (in list view) and documents: tick them, then “Supprimer”. The confirmation shows what
  will be deleted. Documents used as evidence (birth, death, marriage, parentage, index entry) are left out, with the
  reason; you can tick them to delete them anyway, which removes the evidence links to them. Thanks to Adrien
  Corvisier.

## [1.11.0] — 2026-10-29

### Ajouté

- **Lieux : ce qui s'y rattache.** Une colonne « Rattaché à » (personnes nées ou décédées, unions, documents, registres)
  et, pour le lieu choisi, la liste de chacun avec un lien : on voit ce qu'une faute d'orthographe concerne avant de
  corriger. Supprimer un lieu encore utilisé demande confirmation.
- **Filtres** sur la page Lieux : liés à une personne, à un document, à un registre, rattachés à rien, pas placés
  sur la carte, sans code INSEE ; et une recherche par nom, département ou code.
- **Codes INSEE** depuis le service officiel des communes (geo.api.gouv.fr, sans compte ; seuls le nom et le
  département sont envoyés), anciennes communes fusionnées comprises (communes déléguées et associées).
  - « Trouver la commune » remplit le code INSEE, le département s'il manque et le point s'il manque ; en cas de
    doute (homonymes, nom approchant), propose les communes au choix ; en dernier recours, OpenStreetMap pour le point.
  - « Compléter les codes INSEE » traite tous les lieux sans code, en n'appliquant que les correspondances sans
    ambiguïté ; les autres restent sous le filtre « Sans code INSEE ».
- **Tableau de bord** : « Communes à placer sur la carte », les plus utilisées d'abord, avec un lien vers chacune.

## [1.10.0] — 2026-10-27

### Ajouté

- **Calendrier républicain** : les dates se saisissent telles qu'écrites dans l'acte — « 3 brumaire an IV »,
  « 3 brum. an 4 », « brumaire an IV », « an IV », « 2e jour complémentaire an VII », « jour de la Révolution an III »,
  avec vers / avant / après / entre. Tabularium calcule la date grégorienne (table officielle des débuts d'année, an I
  à an XIV, années sextiles III, VII et XI) pour le tri, l'arbre, les âges et les doublons.
  - Affichage : le grégorien d'abord, « 25/10/1795 (3 brumaire an IV) », dans les fiches, listes, relevés, documents,
    registres, photos, titres automatiques et la recherche ; les citations gardent la date de l'acte en premier.
  - Recherche Ctrl+K : taper une date républicaine (ou grégorienne entre 1792 et 1805) affiche sa conversion ;
    Entrée la copie.
  - GEDCOM : dates exportées et importées en calendrier républicain (`@#DFRENCH R@`).
- **Aide → Calendrier révolutionnaire** (menu du compte, et « ? » dans les champs de date) : histoire, mois et
  abréviations, années et années sextiles, formes de saisie, pièges, convertisseur.

## [1.9.0] — 2026-10-27

### Ajouté

- **Homonymes distingués** : quand plusieurs personnes ont le même nom et le même premier prénom (accents et
  majuscules ignorés), leur nom est suivi du nom de leur mère et de leur année de naissance —
  « VEILLON François (Denault, °1742) », « (°v. 1742) » si la date est approximative, « (°1742) » si la mère est
  inconnue.
  - Partout où l'on choisit ou retrouve une personne : liste des individus, recherche Ctrl+K (« veillon denault »
    trouve le bon), menus de rattachement, doutes et doublons, fusion, recherches, titre de la fiche (bureau et
    téléphone), arbre (sur la ligne des prénoms), frise, cartographie.
  - Les titres des documents, les citations et les textes copiés restent tels que dans les actes.
  - Sur la fiche, une ligne « 3 homonymes : … » mène aux autres personnes du même nom.
- **Qualificatif** (fiche individu) : « l'aîné », « le jeune », « dit Gros-Jean »… Il remplace la mention automatique
  et s'affiche même sans homonyme. Exporté et importé en GEDCOM (`NICK`).

### Maintenance

- Publication GitHub : actions mises à jour pour Node.js 24 (checkout v7, artefacts v7/v8, Docker v4/v6/v7,
  release v3) ; plus d'avertissement « Node.js 20 is deprecated ».

## [1.8.0] — 2026-10-26

### Ajouté

- **Page « Archives »** (menu) : l'annuaire des services d'archives.
  - Les 101 départements et le site de leurs archives (adresses vérifiées ; quelques-unes restent à compléter, avec un
    renvoi vers l'annuaire de FranceArchives).
  - Les départements de votre arbre en premier, avec des liens détaillés (état civil, registres matricules,
    recensements…) pour ceux de l'auteur (49, 37, 53, 44, 92 ; portail commun 79/86).
  - Ressources nationales : FranceArchives, Mémoire des hommes, Léonore, fichier des décès INSEE, Archives nationales
    et d'outre-mer, Gallica, Geneanet, FamilySearch, Filae.
  - Chacun peut ajouter ses liens, corriger ou masquer un lien fourni (et le rétablir) ; ses choix sont gardés en base.

### Amélioré

- **Relevé contextuel** : pour la personne que l'acte concerne, l'événement de l'acte passe en premier — le décès
  pour le défunt d'un acte de décès ou de sépulture, le mariage pour les époux ; les autres dates (naissance…) vont
  dans les mentions, qui s'ouvrent d'elles-mêmes quand elles sont remplies. Les autres personnes (parents, témoins)
  gardent la naissance en premier.
- **Recopier la date de l'acte** d'un clic dans les dates du relevé (comme pour la commune).

### Corrigé

- Lien vers Mémoire des hommes : le site a changé d'adresse (memoiredeshommes.defense.gouv.fr).

### Mise à jour

- La base de données évolue (table des liens de l'annuaire) : appliqué automatiquement au démarrage.

## [1.7.0] — 2026-10-26

### Ajouté

- **Registres matricules** (service militaire) : rôle « conscrit » et, sur les relevés d'un registre matricule, une
  section « Service militaire » :
  - identification : classe, n° matricule, bureau de recrutement, canton et n° de tirage ;
  - signalement (taille, cheveux, yeux, front, nez, visage, marques particulières) et degré d'instruction ;
  - décision du conseil de révision et motif ; services, campagnes, blessures, décorations ; « Mort pour la France » ;
  - localités successives habitées (date et lieu).
- **Table alphabétique du registre matricule** (nouveau type d'index) : classe, matricule, bureau, renvoi vers la
  fiche matricule et recherche à créer.
- **Fiche** : section « Service militaire » (signalement, décision, services, localités) ; pour les morts pour la
  France, accès à Mémoire des hommes et copie du nom à y rechercher.
- **Parcours de vie** : les localités successives deviennent des étapes « Domicile », placées sur la carte quand la
  commune est connue.
- **Titres automatiques** : « Fiche matricule Nom Prénoms classe 1897 matricule 1234 bureau Angers », « Recensement
  1906 @ Brissac 49 — ménage Nom Prénoms ». Citation : « … fiche matricule n° 1234, vue 212 ».
- **Rôles selon le document** : recensements (chef de ménage, épouse, fils, fille, domestique…) et actes notariés
  (vendeur, acquéreur, testateur, légataire…).
- **Export GEDCOM** : service militaire (événement) et localités successives (résidences).

### Corrigé

- Thème sombre : fond des lignes d'index.

### Mise à jour

- La base de données évolue (nouvelle colonne sur les relevés) : appliqué automatiquement au démarrage.

## [1.6.0] — 2026-10-25

### Ajouté

- **Échange GEDCOM** avec les autres logiciels de généalogie (Geneanet, Heredis, Ancestris, Gramps, MyHeritage…),
  page Sauvegarde :
  - **Export** GEDCOM 5.5.1 : personnes, familles, dates (« vers 1826 » → ABT 1826), lieux avec coordonnées,
    professions, notes, et les sources — chaque fait cite son acte (archives, registre, cote, acte, vue, lien).
  - **Import** d'un fichier .ged (UTF-8 ou Windows-1252) : les personnes deviennent des fiches, les familles des unions
    et filiations (adoptions comprises), les lieux existants sont réutilisés ; chaque source citée devient un document
    « à transcrire », sans image, dans son registre, relié au fait et à la personne. Rien n'est fusionné : les
    ressemblances apparaissent dans « Doublons possibles ». Tout est importé en une seule transaction.

## [1.5.0] — 2026-10-25

### Ajouté

- **Doublons possibles détectés automatiquement** : Tabularium compare les fiches portant le même nom (graphies
  anciennes tolérées : Gouadon ≈ Goüaddon) et propose les paires dont les prénoms, les dates de naissance et de décès,
  le lieu de naissance et les parents sont compatibles, avec les raisons (« mêmes prénoms, naissances compatibles… »)
  et une mention « probable » ou « possible ».
  - En tête de l'onglet « Doutes » : signaler le doute, comparer et fusionner, ou écarter (« personnes
    différentes », retenu pour ne plus être proposé).
  - Frères et sœurs du même prénom (dates de naissance exactes différentes, seconds prénoms différents) ne sont pas
    proposés.
  - Compteur sur l'accueil et sur l'onglet.

## [1.4.0] — 2026-10-25

### Ajouté

- **Citations de sources** : chaque document se cite en une phrase normalisée (service d'archives, registre et
  période, cote, type et numéro de l'acte, date, vue, lien en ligne), prête à coller dans un courriel, un forum ou un
  autre logiciel.
  - Bouton « Copier la citation » dans l'atelier et la visionneuse du téléphone.
  - Bloc « Sources » sur la fiche : la source de la naissance, de chaque mariage et du décès, puis les autres
    documents où la personne apparaît, avec son rôle ; copie d'une citation ou de toutes.
  - Astuce : renseigner le service d'archives et la cote du registre (page du registre) complète toutes les citations.

## [1.3.0] — 2026-10-25

### Ajouté

- **Recherche globale** : <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> sur Mac) ou <kbd>/</kbd>, depuis
  n'importe quelle page : personnes, documents, registres et albums, lieux, recherches et pages, groupés et triés
  par pertinence ; flèches pour choisir, Entrée pour ouvrir. Aussi par le champ « Rechercher… » en haut du menu, la
  loupe sur tablette et le menu du téléphone.

## [1.2.0] — 2026-10-25

### Ajouté

- **Thème sombre** : clair, sombre ou automatique (selon le système), au choix dans le menu du compte ; mémorisé sur
  l'appareil. L'arbre, la frise, l'atelier et toutes les pages suivent le thème.
- **Nouvelle version disponible** : Tabularium consulte la page des versions du dépôt GitHub (au plus deux fois par
  jour, sans rien transmettre) et prévient les administrateurs sur l'accueil et dans le menu, avec la marche à
  suivre selon l'installation (serveur Docker, ordinateur, sources). Désactivable.
- **À propos** (page Présentation) : auteur, développement avec Claude (Anthropic) sous la supervision de l'auteur,
  version utilisée, liens vers le code source, les versions et le signalement des problèmes.
- Lien vers le dépôt GitHub dans le menu du compte et en pied de la page de connexion.

## [1.1.0] — 2026-10-25

### Ajouté

- **« Peut-être la même personne »** : marquer deux fiches entre lesquelles on hésite, sans les fusionner.
  - Sur la fiche : bouton « Peut-être la même personne… », puis un encart qui présente l'autre fiche (dates, lieux,
    nombre de relevés), la note expliquant le doute, qui l'a signalé et quand.
  - Actions : comparer côte à côte et fusionner (la fenêtre de fusion s'ouvre avec l'autre fiche déjà choisie),
    « personnes différentes » (la vérification est gardée avec sa note et peut être rouverte), créer une recherche
    pour lever le doute, retirer un doute signalé par erreur.
  - Page Individus : onglet « Doutes » avec les paires côte à côte, filtre par statut et par nom ; icône ⚠ sur les
    fiches concernées.
  - Accueil : nombre de doutes à lever. Fiche mobile et journal des modifications.
  - Une fusion lève le doute entre les deux fiches et reporte leurs autres doutes sur la fiche conservée.

### Corrigé

- Page Individus : le champ de recherche filtre aussi l'onglet « Relevés à rattacher » (nom, prénoms, document) ;
  l'onglet affiche « n / total » quand un filtre est actif.

### Mise à jour

- La base de données évolue (nouvelle table des doutes) : la mise à jour s'applique toute seule au démarrage.
  Télécharger une sauvegarde avant, par précaution.

## [1.0.0] — 2026-10-22

Première version publique.

- **Documents** : actes, tables décennales et photos de famille, rangés par registre ou album ; capture au téléphone
  aux archives.
- **Atelier d'annotation** : zones surlignées sur l'image, relevés tels qu'écrits, bulles numérotées.
  - Alt+clic (ou le bouton « retirer un rectangle ») retire un rectangle d'une zone ; sur le dernier rectangle, on
    propose de supprimer la zone.
  - Numéros posés sur les zones masquables quand ils cachent le texte (menu « Flèches et numéros »).
  - Titre automatique des documents ; pour un mariage : « Acte mariage Époux et Épouse date @ lieu ».
- **Individus** : fiches construites à partir des relevés, synthèse des sources, suggestions de rattachement, fusion
  de doublons.
- **Arbre** (ascendance seule possible), **cartographie** par génération avec animation dans le temps, **parcours de
  vie** sur carte.
- **Photos** : identification des personnes, portraits.
- **Recherches** : pistes à suivre et consultations aux archives.
- **Accueil** : tableau de bord de la recherche ; page de **présentation** de l'outil.
- **À plusieurs** : comptes lecture / écriture / admin, mises à jour en direct, journal, détection des conflits.
- **Téléphone et tablette** : écrans adaptés, installation sur l'écran d'accueil.
- **Installation** : version ordinateur (Windows, macOS, Linux) ou serveur Docker (amd64, arm64) ; compte
  administrateur créé au premier lancement.

[Non publié]: https://github.com/nayosis/tabularium-maiorum/compare/v1.14.0...HEAD
[1.14.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/nayosis/tabularium-maiorum/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/nayosis/tabularium-maiorum/releases/tag/v1.0.0
