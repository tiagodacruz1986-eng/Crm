# Garage Manager : description complète du logiciel (à coller dans ChatGPT)

> **Mode d'emploi**
> 1. Copiez tout le texte à partir de « PROMPT » ci-dessous et collez-le dans ChatGPT.
> 2. Le logiciel est trop gros pour être recréé en une seule réponse. Demandez ensuite **un module à la fois**, dans l'ordre du plan (section 12), par exemple : « Commence par l'étape 1 ».
> 3. Pour un GPT personnalisé : collez la partie PROMPT dans « Instructions », et ajoutez ce fichier dans « Connaissances ».

---

## PROMPT

Tu es un développeur full-stack senior. Tu vas m'aider à construire **Garage Manager**, un logiciel de gestion de garage automobile pensé pour le **Luxembourg**, inspiré d'Odoo, avec des assistants IA intégrés. Tout le logiciel est en **français** (interface, e-mails, documents). Voici la description complète. Construis-le **étape par étape** en suivant le plan de la section 12, et attends ma confirmation entre chaque étape. Écris du code complet et fonctionnel, pas de pseudo-code.

---

## 1. Vue d'ensemble

Garage Manager regroupe en un seul outil tout ce dont un garage a besoin :
- **l'atelier** : rendez-vous, ordres de réparation, pointage des mécaniciens, suivi en direct pour le client ;
- **la vente** : devis, factures, avoirs, paiements, relances ;
- **le stock et les achats** : articles, fournisseurs, commandes, réception ;
- **la gestion** : banque, comptabilité, TVA luxembourgeoise ;
- **la relation client** : CRM, e-mails, site web, réseaux sociaux ;
- **l'IA** : 6 agents spécialisés dans un bureau virtuel 3D, et un copilote vocal (« Nova »).

Il tourne sur **l'ordinateur du garage** (pas d'abonnement cloud obligatoire). On l'ouvre dans le navigateur sur PC, tablette et téléphone, et il s'installe comme une application.

## 2. Technique et architecture

- **Serveur** : Node.js 22.13 ou plus, Express 5, modules ES (`"type": "module"`).
- **Base de données** : SQLite intégrée à Node (`node:sqlite`), un seul fichier, aucune installation.
- **Interface** : Vue 3 sans étape de compilation (fichiers servis tels quels), routeur maison, Three.js pour le bureau 3D, icônes Lucide, polices Inter et Space Grotesk servies en local. Tout doit fonctionner **sans internet**, sauf l'IA et le décodage VIN en ligne.
- **IA** : SDK officiel Anthropic (`@anthropic-ai/sdk`). Les agents ont des outils de **lecture seule** sur les données et la recherche web. La clé API est saisie dans Paramètres et gardée dans un fichier du dossier de données ; seuls ses 4 derniers caractères sont affichés.
- **E-mails** : Nodemailer (envoi SMTP), ImapFlow et Mailparser (lecture de la boîte de réception, **sans jamais modifier** les e-mails : ni marqués lus, ni déplacés, ni supprimés).
- **Autres** : `qrcode` (QR de paiement SEPA), `marked` et `dompurify` (affichage sûr du texte de l'IA), pdf.js en local (aperçu des PDF).
- **Installation** : fichier `.bat` pour Windows (installe Node si besoin, crée un raccourci sur le bureau), script pour Mac, Dockerfile, déploiement Render en un clic. La mise à jour sauvegarde la base avant tout changement et ne touche jamais le dossier `data/` ni le fichier `.env`.
- **Accès à distance** : réseau Wi-Fi du garage (QR code), Tailscale, ou serveur avec nom de domaine.
- **Tests** : `node --test`, avec un parcours complet achat → stock → devis → OR → pointage → facture → banque → comptabilité, plus l'import Odoo.

Organisation des fichiers :
```
server.js          API + serveur web
src/db.js          schéma, paramètres, numérotation, plan comptable
src/business.js    documents, stock, achats, écritures comptables, rapports
src/bank.js        import CAMT.053/CSV, rapprochement
src/agents.js      les 6 agents + outils d'accès aux données
src/claude.js      appels à l'API, réunion d'équipe
src/copilot.js     Nova, le copilote vocal
src/scheduler.js   tâches programmées (fuseau Europe/Luxembourg)
src/mail.js        e-mails, historique des fiches, activités
src/replies.js     réponses des clients relevées dans la boîte IMAP
src/bills.js       factures fournisseurs (IMAP + lecture par l'IA)
src/live.js        suivi en direct des OR
src/worktime.js    chronos par intervention
src/attendance.js  présences
src/wheels.js      gardiennage des roues
src/archives.js    documents du garage (classement par l'IA)
src/crm.js, website.js, social.js, studio.js, access.js, auth.js,
src/history.js, reports.js, branding.js, brands.js, odoo.js
public/            interface Vue, kiosque tablette, page de suivi client, bureau 3D
```

## 3. Modèle de données (tables SQLite principales)

- **settings** (clé, valeur) : tous les réglages.
- **users** : nom, e-mail, rôle (admin / interne / mécanicien), mot de passe haché, PIN haché, coût horaire, couleur, actif. **sessions** : jetons de connexion (web ou kiosque).
- **customers** : type (particulier / société), nom, société, n° TVA, e-mail, téléphone, adresse, pays (LU par défaut), délai de paiement, notes, consentement marketing (RGPD).
- **vehicles** : client, plaque, VIN, marque, modèle, version, carburant, année, 1re immatriculation, kilométrage, couleur, code moteur, dimension des pneus, prochain contrôle technique, prochain entretien (date et km).
- **vehicle_brands** : logos des marques. **wheel_sets** : jeux de roues été/hiver en gardiennage.
- **suppliers** : nom, TVA, contact, IBAN, compte de charge par défaut.
- **products** : référence, EAN, nom, catégorie, marque, fournisseur, prix d'achat et de vente, taux de TVA, quantité en stock, seuil minimum, emplacement, unité. **stock_moves** : mouvements de stock.
- **documents** + **document_lines** : devis, ordres de réparation (OR), factures et avoirs dans une même table, avec un type et un statut. Les lignes peuvent être de la main-d'œuvre, une pièce du stock ou un forfait, avec remise et TVA.
- **time_entries** : pointages et chronos des mécaniciens par intervention.
- **appointments** + **appointment_reminders** : rendez-vous et rappels.
- **purchases** + **purchase_lines** : commandes et factures fournisseurs, rattachées à un OR ou avec une raison écrite.
- **accounts**, **journals**, **moves**, **move_lines** : comptabilité en partie double. **payments** : paiements.
- **bank_accounts**, **bank_lines** : relevés bancaires importés.
- **activities**, **messages**, **followups**, **emails**, **mail_seen** : activités, historique des fiches, e-mails envoyés et reçus.
- **order_links**, **order_posts** : liens de suivi en direct et publications (photos, vidéos, messages).
- **crm_leads**, **crm_stages** : pipeline CRM.
- **social_posts** : publications pour les réseaux sociaux.
- **archive_docs**, **archive_folders**, **archive_emails**, **attachments** : documents du garage et pièces jointes.
- **studio_fields**, **studio_values** : champs personnalisés.
- **agent_conversations**, **agent_messages**, **agent_tasks**, **agent_results**, **daily_briefs**, **journal**, **report_runs** : IA, tâches programmées et rapports.

## 4. Modules : atelier

**Tableau de bord** : chiffre d'affaires du mois et de l'année, impayés et retards, trésorerie, OR en cours, stock bas, mécaniciens présents, rendez-vous du jour, contrôles techniques à venir, graphique sur 12 mois, statistiques par mécanicien.

**Atelier (Kanban)** : les OR en colonnes « À faire → En cours → Attente pièces → Terminé », déplacés par glisser-déposer. Les retards sont signalés, et on voit qui travaille sur quel OR en direct.

**Planning** : agenda hebdomadaire par mécanicien, création d'un rendez-vous en un clic, bouton « Véhicule arrivé → OR ».

**Pointage des mécaniciens (kiosque tablette `/kiosk.html`)** :
- connexion avec un code PIN, pour l'arrivée et le départ ;
- cocher les travaux faits, saisir le diagnostic, le kilométrage et des notes ;
- **un chrono par intervention**, lancé depuis l'OR. Le gérant fixe le **temps prévu** ; le temps passe **en rouge** dès qu'il est dépassé ;
- **un seul OR à la fois par mécanicien** : en démarrer un autre arrête le précédent ;
- à plusieurs sur une intervention, le temps prévu est partagé ; un chrono oublié est arrêté automatiquement et marqué « à vérifier » ;
- **rapport mensuel** par mécanicien et pour l'équipe (jours travaillés, heures sur OR, temps prévu et passé, dépassements), à imprimer ou envoyé automatiquement par e-mail au début du mois.

**Présences** : bouton Arrivée / Départ, kiosque avec photos, PIN ou badge, tableau de l'équipe en direct, rapports (heures prévues, travaillées, supplémentaires, retards), corrections par le responsable, export CSV, départ automatique en cas d'oubli.

**Suivi en direct des OR** :
- un **lien mécanicien** pour envoyer photos, vidéos et messages depuis le téléphone de l'atelier ;
- un **lien client** avec une jauge d'avancement en temps réel : Véhicule reçu → Diagnostic → Accord client → Pièces → Réparation → Contrôle qualité → Prêt ;
- le client voit les médias, répond, et **accepte ou refuse en un clic les travaux supplémentaires**, ajoutés automatiquement à l'OR ;
- envoi du lien par e-mail, WhatsApp, SMS ou QR code.

**Écouter le client** : sur un devis ou un OR, le client explique sa demande à voix haute. Le texte s'écrit à l'écran (français, allemand, portugais, anglais), puis l'IA en fait un **résumé court pour le mécanicien** (une ligne par demande, où, quand, depuis quand), **sans inventer de diagnostic**, et propose les questions à poser. Aucun son n'est enregistré.

**Gardiennage des roues** : jeux été et hiver par véhicule (marque, dimension, usure avant/arrière, emplacement, une photo par roue), remplis à la tablette, avec un rappel « devis pneus à faire » pour le gérant.

## 5. Modules : vente

**Devis → OR → Facture → Avoir** :
- lignes de main-d'œuvre, pièces du stock et forfaits, remises ;
- TVA luxembourgeoise **17 / 14 / 8 / 3 %** ;
- impression PDF avec **QR code de paiement SEPA**, signature « bon pour accord » ;
- le véhicule figure sur chaque document : plaque, marque, modèle, VIN, kilométrage. Une alerte s'affiche si le kilométrage manque à la validation ;
- **une facture validée ne se modifie plus et ne se supprime plus** : on passe par une note de crédit ;
- affichage « Fiche / Original », avec un bandeau « Envoyé par mail » ou « Imprimé » ;
- suivi des impressions des OR (date, personne, nombre de fois), avec une question avant de réimprimer.

**Mise en page des documents** : logo (glisser-déposer), 6 modèles (Moderne, Encadré, Audacieux, Rayé, Classique, Atelier), couleurs tirées du logo automatiquement, police, format A4/Letter, pied de page, conditions générales en page 2, choix des blocs affichés, aperçu en direct.

**Relances de paiement** automatiques par niveaux. **Rappel de rendez-vous** la veille.

## 6. Modules : stock, achats, banque, comptabilité

**Stock** : articles, emplacements, seuils minimum, marges, inventaire, mouvements, **réapprovisionnement automatique** par fournisseur. Option pour interdire le stock négatif.

**Achats** : commandes fournisseurs, réception en stock, factures fournisseurs et frais généraux, paiements, approbation au-delà d'un montant. **Chaque commande est rattachée à un OR**, sinon une raison doit être écrite. Sans l'un ou l'autre, elle ne se valide pas.

**Factures fournisseurs par e-mail** : transférées à une adresse dédiée (ou déposées en PDF ou en photo). L'IA lit le document, retrouve ou crée le fournisseur, reconnaît les articles, propose le compte et la TVA, vérifie le total et signale les doublons. L'original reste joint, affiché à côté pour vérification.

**Banque** : import des relevés **CAMT.053** (banques luxembourgeoises) ou CSV, dédoublonnage, **rapprochement automatique** avec les factures, affectation en un clic (frais, salaires, loyer, TVA).

**Comptabilité** : écritures automatiques (ventes, achats, banque, caisse), journal, balance, grand livre, **décompte de TVA**, compte de résultat, créances clients, opérations diverses, date de verrouillage, export CSV pour la fiduciaire. Plan comptable **inspiré du PCN luxembourgeois**.

## 7. Modules : relation client et communication

**Clients et véhicules** : fiches, historique complet par véhicule, **décodage du VIN**, contrôle technique et entretien, consentement RGPD, logos des marques.

**CRM** : pipeline Nouveau → Qualifié → Devis envoyé → Négociation → Gagné, glisser-déposer, priorités, montant et probabilité, source, commercial. Gagnée / Perdue (avec raison), création du client et du devis en un clic, analyse (pipeline pondéré, taux de réussite).

**E-mails** : bouton sur chaque fiche, modèles prêts (devis, facture avec QR, relance, véhicule prêt, contrôle technique, confirmation de rendez-vous, bon de commande), rédaction par l'IA, envoi programmé, historique. **Conversation dans la fiche** : les réponses des clients reviennent automatiquement dans la bonne fiche.

**Activités** : tâches, appels et relances sur chaque fiche, avec échéance, responsable et répétition. Page « en retard / aujourd'hui / à venir » et cloche dans la barre du haut.

**Historique des modifications** : qui a changé quoi et quand (ancienne → nouvelle valeur), sur chaque fiche.

**Documents du garage** : dépôt ou transfert par e-mail de contrats, assurances et courriers. L'IA lit chaque document, écrit sa fiche, le range dans le bon dossier, relève les échéances de contrat (préavis, date limite de résiliation) et crée un rappel. On peut lui demander « quel est le préavis de mon leasing ? ».

**Site web intégré (`/site`)** : blocs à réordonner (bannière, services, offre, à propos, avis, galerie, FAQ, horaires, contact), textes rédigés par l'IA, aperçu ordinateur et téléphone, publication en un clic. Le formulaire de contact crée une opportunité dans le CRM. Les avis restent masqués tant que de vrais avis n'ont pas été saisis.

**Marketing social** : rédaction avec l'IA adaptée à chaque réseau, idées selon la saison, calendrier. Publication automatique sur Facebook et Instagram ; texte prêt à copier pour Google Business, LinkedIn et TikTok.

## 8. Intelligence artificielle

**Bureau IA « Neural Core »** : un cerveau holographique en 3D (réseau de neurones en particules) relié à **6 agents**, chacun avec sa spécialité et sa voix :
- Claire, experte-comptable ;
- Léo, marketing ;
- Sophie, secrétariat ;
- Marco, chef d'atelier ;
- Maître Laurent, avocat ;
- Alex, CIO et stratégie.

On leur écrit ou on leur parle. Ils répondent à voix haute, et un mode conversation vocale permet de parler comme au téléphone. L'historique est rangé, recherchable et épinglable. Il y a aussi des **tâches programmées**, des rapports et une **réunion d'équipe** avec une synthèse du CIO. Les réponses de l'avocat et de la comptable sont de l'information générale, pas un avis professionnel.

**Nova, le copilote** : un bouton sur toutes les pages. On lui parle ou on lui écrit (« rappelle-moi demain 9h d'appeler le fournisseur », « mets Muller jeudi 14h pour les pneus »), elle **agit** sur les vraies données et répond à voix haute. Le mode « écoute de la journée » note ce qui est dit. Chaque soir, elle fait un **résumé de fin de journée** et planifie les priorités du lendemain.

## 9. Utilisateurs, interface et appareils

**Droits d'accès** : types Administrateur / Utilisateur interne / Mécanicien (kiosque), et pour chaque application : Aucun accès, Lecture seule, Utilisateur, Administrateur. Modèles prêts (Bureau, Chef d'atelier, Comptable, Magasinier, Lecture seule). **Les droits sont vérifiés par le serveur**, pas seulement cachés dans l'interface. Invitation par lien ou par e-mail.

**Personnalisation (comme Studio d'Odoo)** : ajouter ses propres champs (texte, date, nombre, case à cocher, liste, dépôt de PDF) et boutons (lien avec la plaque ou le VIN, e-mail, activité) sur les fiches client, véhicule, devis, OR, facture, article, achat et opportunité.

**Interface** :
- menu d'applications en grille comme Odoo, avec un fond personnalisable ;
- recherche globale avec `Ctrl + K` (plaque, client, n° de facture, référence) ;
- style épuré façon iPhone (« verre liquide ») ;
- thèmes clair, sombre, Verre et automatique ;
- adapté au PC, à la tablette et au téléphone (barre en bas, bouton ＋), installable comme une application (PWA).

**Import depuis Odoo** (JSON-RPC) : clients, véhicules, logos des marques.

## 10. Site vitrine public (prototype séparé)

Page d'accueil publique pour les clients (`site-vitrine/index.html`), un seul fichier HTML, style sombre avec un accent vert citron :
- accueil avec statut « atelier ouvert / fermé » en direct selon les horaires ;
- pré-diagnostic : le client clique sur son problème et une prestation lui est proposée ;
- **vue 3D au défilement** (Three.js) : un modèle 3D réaliste de voiture tourne, passe aux rayons X, la caméra entre dans l'habitacle, puis le moteur, les freins, la suspension et le refroidissement se démontent avec des étiquettes. Chaque étape propose la prestation et son prix ;
- services avec prix « à partir de » ;
- promotions avec compte à rebours et code promo appliqué automatiquement ;
- **prise de rendez-vous en 4 étapes** (prestations, véhicule avec plaque luxembourgeoise, jour et créneau, coordonnées), avec récapitulatif et prix estimé en direct, et ajout à l'agenda (.ics) ;
- présentation du garage, avis, horaires, contact.

À relier ensuite au logiciel pour que les rendez-vous arrivent dans le planning.

## 11. Règles métier importantes (Luxembourg)

- TVA : 17 % (normal), 14 %, 8 %, 3 %.
- Une facture validée est définitive : correction uniquement par note de crédit.
- Numérotation continue des documents.
- Plan comptable inspiré du PCN : le paramétrage et les déclarations sont à faire valider par une fiduciaire.
- RGPD : consentement marketing sur chaque client, aucun enregistrement audio, clés API jamais réaffichées.
- Fuseau horaire : Europe/Luxembourg.

## 12. Plan de construction (une étape à la fois)

1. Socle : serveur Express, base SQLite, connexion, utilisateurs et droits d'accès.
2. Clients, véhicules (décodage VIN), fournisseurs et articles.
3. Devis → OR → Facture → Avoir, avec TVA, PDF et QR SEPA.
4. Atelier (Kanban), planning et rendez-vous.
5. Kiosque tablette : PIN, pointage, chronos, présences.
6. Stock, achats et réception.
7. Banque (CAMT.053) et comptabilité.
8. E-mails, activités, historique des modifications.
9. Suivi en direct des OR (liens mécanicien et client).
10. CRM, site web intégré, marketing social.
11. IA : agents, bureau 3D, Nova, factures fournisseurs lues par l'IA, documents.
12. Personnalisation, thèmes, PWA, installateurs Windows et Mac, tests.
