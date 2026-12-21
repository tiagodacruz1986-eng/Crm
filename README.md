# 🔧 Garage Manager — logiciel de gestion de garage + bureau virtuel IA

Logiciel complet de gestion de garage automobile (pensé pour le Luxembourg), inspiré d'Odoo et des meilleurs logiciels d'atelier, avec une équipe de **6 agents IA** dans un **bureau virtuel 3D**.

## ✨ Fonctionnalités

| Module | Ce qu'il fait |
|---|---|
| 🏠 **Tableau de bord** | CA du mois/année, impayés et retards, trésorerie, OR en cours, stock bas, mécaniciens présents, rendez-vous du jour, contrôles techniques à venir, graphique 12 mois |
| 🔧 **Atelier (Kanban)** | Ordres de réparation en colonnes (À faire → En cours → Attente pièces → Terminé), glisser-déposer, retards signalés, qui travaille dessus en direct |
| 📺 **Écran de l'atelier (télévision)** | Atelier → bouton **Écran atelier** : un lien (et son QR code) à ouvrir sur la télévision de l'atelier, **sans compte**. En haut, **les mécaniciens avec leur photo** (ajoutée dans Paramètres → Utilisateurs) : présent ou non, **ce qu'il pointe en ce moment** (OR, intervention, chrono qui tourne contre le temps prévu), ses rendez-vous du jour. En dessous, les OR en **Kanban : Assigné · En réparation · En attente · À facturer** (terminés du jour), avec le **logo de la marque** en grand sur fond blanc, comme sur les cartes du Parc automobile d'Odoo, la plaque, la **date de livraison** (champ « Date de livraison » de l'OR : aujourd'hui, demain ou le jour, en orange dans les 2 heures, en rouge « en retard de… » une fois passée ; compteurs « à livrer aujourd'hui » et « livraison en retard » en haut), le mécanicien (ou « À attribuer »), l'**étape du suivi** (Véhicule reçu → Prêt) et, sur chaque OR : **temps passé / temps prévu**, ce qui reste ou le dépassement, et le détail **intervention par intervention** — vert dans le temps, orange au-delà de 80 %, rouge dès que le temps prévu est dépassé. Mise à jour toute seule toutes les 15 secondes (les chronos tournent à la seconde), défilement automatique des colonnes trop longues, écran qui ne se met pas en veille, double-clic pour le plein écran. **Thème sombre ou clair** (ou automatique, selon le réglage de la télévision) : choisi dans la fenêtre « Écran atelier » (il est écrit dans le lien et le QR code) ou avec le bouton en haut de l'écran. Lecture seule, **ni nom de client, ni téléphone, ni prix**. « Nouveau lien » désactive l'ancien (réservé aux administrateurs de l'Atelier) |
| 📅 **Planning** | Agenda hebdomadaire par mécanicien, création en un clic, « Véhicule arrivé → OR » |
| ⏱️ **Pointage mécaniciens** | Kiosque tablette (`/kiosk.html`) avec code PIN : arrivée/départ, cocher les travaux faits, diagnostic, km, notes. **Chrono par intervention** : sur l'OR, le gérant indique le **temps prévu** de chaque intervention (ligne de main-d'œuvre ou forfait ; laissé vide : les heures vendues pour la main-d'œuvre, pas de limite pour un forfait) ; le chrono se lance **directement sur l'OR**, d'un bouton par intervention (à la tablette par le mécanicien, ou sur la fiche de l'OR au bureau pour le mécanicien choisi), et **le temps passe en rouge dès que le temps prévu est dépassé** (tablette, fiche de l'OR, tableau de l'atelier). **Un mécanicien n'est pointé que sur un OR à la fois** : démarrer sur un nouvel OR arrête automatiquement le chrono de l'ancien (et le lui annonce). **Tableau de bord** : statistiques de chaque mécanicien (heures sur OR, temps prévu / temps passé, écart, nombre de dépassements) pour le jour, la semaine ou le mois ; détail par intervention dans « Feuilles de temps ». À plusieurs sur une intervention, le temps prévu est partagé selon le temps de chacun ; un chrono oublié (arrêté automatiquement) est signalé « à vérifier » au lieu d'être compté comme dépassement. **Rapports de fin de mois** (Feuilles de temps → Rapport du mois) : jours travaillés, présence, heures sur OR, interventions avec temps prévu / passé, écart et dépassements, par mécanicien et pour toute l'équipe ; à imprimer ou à **envoyer par e-mail : chaque mécanicien reçoit son propre rapport, les administrateurs celui de l'équipe** — à la main, ou automatiquement au début du mois suivant (Paramètres → Configuration → Atelier ; l'adresse du mécanicien se saisit dans sa fiche utilisateur) |
| 📝 **Devis → OR → Facture → Avoir** | Main-d'œuvre, pièces du stock, forfaits, remises, TVA 17/14/8/3 %, impression PDF avec **QR code de paiement SEPA**, signature « bon pour accord » |
| 🎨 **Mise en page des factures (comme Odoo)** | Paramètres → « Mise en page des documents » : **logo du garage** (glisser-déposer), **6 modèles** prêts (Moderne, Encadré, Audacieux, Rayé, Classique, Atelier) avec aperçus, **couleurs reprises automatiquement du logo** ou palettes, police, format A4/Letter, slogan, mention en en-tête, pied de page, **conditions générales en page 2**, choix des blocs affichés (véhicule avec plaque, QR de paiement, banque, remises, signature, tampon « PAYÉE »). **Aperçu en direct** sur un exemple de facture, devis, OR ou avoir. Le logo apparaît aussi dans les e-mails et sur la page de suivi du client |
| 👥 **Clients & véhicules** | Fiche client, historique complet par véhicule, **décodage VIN**, contrôle technique / entretien, consentement RGPD |
| 🖨️ **OR déjà imprimé ?** | Chaque impression est notée (date, heure, personne, nombre de fois). Sur l'OR, dans la liste des OR (filtre « Pas encore imprimés ») et sur le tableau de l'atelier, on voit si la feuille est déjà sortie ; avant de réimprimer un OR, le logiciel pose la question — plus de feuille en double dans l'atelier |
| ✉️ **Facture envoyée par mail** | Bouton « Envoyer par mail » en haut de chaque facture et note de crédit. Une fois envoyée (ou imprimée), le logiciel montre l'**original** — la facture telle qu'elle s'imprime — avec le bandeau « Envoyé par mail » (ou « Imprimé ») dans le coin, comme dans Odoo. Sous le titre : date, heure, destinataire et personne qui a envoyé. Dans la liste des factures, la colonne « Remise au client » et le filtre « Ni envoyées ni imprimées » montrent celles que le client n'a pas encore reçues. Tous les documents (devis, OR, factures) ont l'affichage « Fiche / Original ». |
| 🛞 **Gardiennage des roues** | Jeu été et jeu hiver par véhicule : marque, dimension, pneus à remplacer (avant / arrière), date, emplacement, une photo par roue. Rempli par le mécanicien sur la tablette ; un rappel « devis pneus à faire » arrive au gérant |
| 🚘 **Logos des marques (comme dans Odoo)** | Le logo de la marque du véhicule s'affiche dans le parc automobile, sur la fiche du véhicule et du client, sur les devis / OR / factures, dans l'atelier et sur la tablette. Parc automobile → **Logos des marques** : reprise en un clic des logos de votre Odoo (Parc automobile → marques ; ils suivent aussi l'import des véhicules), ajout ou remplacement d'une image par marque (PNG, JPEG, WebP), retrait. Les écritures d'une même marque sont regroupées (« VW », « Volkswagen »). Sans logo : une pastille avec les initiales de la marque. Le logiciel ne fournit aucun logo (ce sont des marques déposées) : ils restent dans le dossier de données du garage |
| 🎙️ **Écouter le client (résumé pour le mécanicien)** | Sur chaque devis et ordre de réparation, bouton **Écouter le client** à côté de « Demande du client » : le client explique ce qu'il veut, ses paroles s'écrivent à l'écran (français, allemand, portugais ou anglais), puis l'IA en fait un **résumé court et clair pour le mécanicien** — une ligne par demande, où, quand et depuis quand le problème apparaît, souhaits du client (délai, devis avant travaux…) — sans inventer de diagnostic. Elle propose aussi les **questions à poser tant que le client est là** (« Depuis quand ? »). Vous relisez, corrigez, puis le texte va dans l'OR (à la suite de la demande déjà écrite, ou à sa place) : il s'affiche sur la tablette de l'atelier, à l'impression et sur la page de suivi du client. Sans micro ou sans clé IA, on peut écrire la demande et la mettre telle quelle. Le logiciel n'enregistre aucun son (voir « Écouter le client » plus bas) |
| 🗂️ **Documents (comme l'application Documents d'Odoo)** | Tous les papiers du garage au même endroit : contrats, assurances, factures fournisseurs, courriers, papiers des véhicules… **Déposez-les** (glisser-déposer, plusieurs à la fois) ou **transférez-les par e-mail** à une adresse dédiée. L'IA **lit chaque document**, écrit sa fiche (titre, résumé, points clés, correspondant, montant), le **range dans le bon dossier** (par année pour les factures, la banque, le courrier) et retient son contenu. **Contrats** : fin, préavis et date limite de résiliation sont relevés, et un **rappel est planifié dans vos activités** avant l'échéance ; un calendrier montre toutes les échéances. **Factures fournisseurs** : encodées dans les Achats en brouillon à vérifier, comme dans Odoo. **Demander à l'IA** : « quel est le préavis de mon leasing ? » — elle cherche, répond et ouvre le document cité. Recherche par mots dans le contenu, dossiers à créer et renommer, corrections à la main jamais écrasées (voir « Documents » plus bas) |
| 📦 **Stock** | Articles, emplacements, seuils mini, marges, inventaire, mouvements, **réapprovisionnement automatique** par fournisseur |
| 🛒 **Achats** | Commandes fournisseurs, réception (entrée en stock), factures fournisseurs et frais généraux, paiements |
| 🏦 **Banque** | Import des relevés **CAMT.053** (toutes les banques luxembourgeoises) ou CSV, dédoublonnage, **rapprochement automatique** avec les factures clients et fournisseurs, affectation en 1 clic (frais, salaires, loyer, TVA…) |
| 📚 **Comptabilité** | Écritures automatiques (ventes, achats, banque, caisse), journal, balance, grand livre, **décompte TVA**, compte de résultat, créances clients, OD manuelles, export CSV pour la fiduciaire |
| 🧠 **Bureau IA « Neural Core »** | Cerveau holographique en 3D (réseau de neurones en particules posé sur une puce, filaments d'énergie) et 6 agents reliés au cerveau : Claire (experte-comptable), Léo (marketing), Sophie (secrétariat), Marco (chef d'atelier), Maître Laurent (avocat), Alex (CIO & stratégie). **Écrivez ou parlez-leur** (micro), ils répondent **à voix haute**, chacun avec sa voix. **Mode conversation vocale** : on parle comme au téléphone. **Historique** : toutes les conversations sont rangées, recherchables (mot, client, plaque…), épinglables et renommables. Le cerveau s'anime quand un agent écoute, réfléchit ou parle. Aussi : **tâches programmées**, rapports, **réunion d'équipe** avec synthèse du CIO |
| ✉️ **E-mails** | Bouton ✉️ sur chaque page et chaque fiche : modèles prêts (devis, facture avec QR code de paiement, relance, véhicule prêt, rappel contrôle technique, confirmation de rendez-vous, bon de commande fournisseur…), aperçu, **rédaction par l'IA**, **envoi programmé**, historique des envois |
| ⏰ **Activités (comme Odoo)** | Sur chaque fiche et chaque module : tâches, appels, relances, commandes… avec échéance, responsable et **répétition** (jour, semaine, mois, an). Page « Activités » (en retard / aujourd'hui / à venir) et cloche dans la barre du haut. Historique de chaque fiche avec notes internes |
| 📡 **Suivi en direct des OR** | Pour chaque ordre de réparation : un **lien mécanicien** (téléphone de l'atelier) pour envoyer photos, vidéos et messages, et un **lien client** avec une **jauge d'avancement en temps réel** (Véhicule reçu → Diagnostic → Accord client → Pièces → Réparation → Contrôle qualité → Prêt). Le client voit les photos et vidéos, répond, et **accepte ou refuse d'un clic les travaux supplémentaires** (ajoutés automatiquement à l'OR). Envoi du lien par e-mail, WhatsApp, SMS ou QR code |
| 📥 **Factures fournisseurs par e-mail + IA** | Transférez les factures à une adresse dédiée (ou déposez PDF / photos) : l'IA lit le document, retrouve ou crée le fournisseur, reconnaît vos articles, propose le compte de charge et la TVA, vérifie le total et signale les doublons. Le **document original reste en pièce jointe** et s'affiche à côté de la facture pour la vérification, comme dans Odoo |
| 🛒 **Bons de commande rattachés aux OR** | À la validation d'un bon de commande (bouton « Valider la commande »), le logiciel demande **pour quel ordre de réparation** il est fait : recherche par numéro, plaque, client ou véhicule. Si la commande n'est pas pour un OR, il faut **écrire la raison** (réassort du stock, outillage, consommables…) : sans l'un ou l'autre, la commande ne se valide pas, et la marchandise ne se réceptionne pas (même si la facture du fournisseur est déjà comptabilisée). Sur chaque OR, la carte **« Bons de commande »** liste toutes les commandes faites pour lui (fournisseur, statut, montant, articles) et le bouton « + Commande » en crée une déjà rattachée. La liste des achats a une colonne « Pour », et l'affectation se modifie à tout moment sur l'achat. Le réassort automatique du stock écrit sa raison tout seul. |
| 🚗 **Véhicule sur les factures** | Chaque devis, ordre de réparation, facture et note de crédit imprimé ou envoyé par e-mail mentionne le véhicule : **plaque, marque, modèle, numéro de châssis et kilométrage**. À la validation d'une facture sans kilométrage, le logiciel le signale avant qu'elle ne soit plus modifiable. |
| 💬 **Conversation par e-mail dans la fiche** | Comme dans Odoo : dans l'historique d'une facture, d'un devis ou d'un OR, le bouton **« Écrire au client »** envoie un message par e-mail et le garde dans la fiche. Quand le client **répond**, sa réponse et ses pièces jointes reviennent dans la même fiche (avec un rappel pour la personne qui lui avait écrit), et « Répondre » poursuit l'échange. La fiche montre ce qu'il a écrit ; « Afficher le message complet » montre aussi le message cité, au cas où il aurait répondu dedans. À activer dans **Paramètres → E-mails → Réponses des clients dans leurs fiches** : le logiciel lit la boîte de réception du garage **sans rien y modifier** (aucun e-mail marqué lu, déplacé ou supprimé) et ne garde que les réponses à ses propres envois. |
| 🕓 **Historique des modifications** | Comme dans Odoo : chaque fiche (devis, OR, facture, achat) garde **qui a changé quoi et quand** — ancienne valeur → nouvelle valeur pour le client, le véhicule, le kilométrage, les dates, le statut, le mécanicien ; lignes ajoutées, retirées ou modifiées (quantité, prix, remise, TVA) ; total avant/après. Ce que le mécanicien change à la tablette est noté à son nom, le chrono qui passe l'OR « En cours » aussi. Y figurent également : les paiements (saisis à la main ou par rapprochement bancaire) et leur annulation, les notes de crédit, les zones personnalisées, et les étapes des achats (commande validée, réception, comptabilisation, paiement). |
| 📱 **PC, tablette et téléphone** | Interface adaptée à chaque écran : menu à icônes sur tablette, barre de navigation en bas et bouton ＋ sur téléphone, listes en fiches, planning jour par jour, déplacement des OR au doigt. **Installable comme une application** (icône sur l'écran d'accueil). Menu « 📱 Sur téléphone / tablette » : QR code pour ouvrir le logiciel sur le réseau du garage |
| 🧠 **Nova — copilote IA qui écoute** | Bouton lumineux en bas à droite, sur toutes les pages. **Parlez-lui** (micro) ou écrivez : « rappelle-moi demain 9h d'appeler le fournisseur », « mets Muller jeudi 14h pour les pneus », « combien j'ai encaissé cette semaine ? » — elle **agit** (activités, rendez-vous, notes) avec vos vraies données et **répond à voix haute**. Mode **« écoute de la journée »** : tout ce que vous dites est noté dans le journal (dites « Nova, … » pour lui donner un ordre). Chaque soir (18:30 par défaut) elle fait le **résumé de fin de journée** (argent, atelier, mécaniciens, clients, stock, ce que vous avez dit) et **planifie automatiquement les priorités** du lendemain en activités 🧠. Résumé aussi envoyé par e-mail si souhaité |
| 🎨 **Design sobre, rendu « iPhone »** | Thème **clair** par défaut : fond gris clair uni, cartes blanches arrondies, un seul bleu, icônes au trait à la place des émojis. **Boutons et menus comme sur iPhone** (« verre liquide ») : boutons en pilule brillants comme une goutte d'eau, barre du haut et menus flottants en verre dépoli, barre d'onglets flottante sur téléphone, onglets en segments, interrupteurs verts, icônes d'applications comme sur l'écran d'accueil, pavé du code PIN en touches rondes sur la tablette. Thème **sombre** assorti, thème **Verre** inspiré de visionOS (panneaux en verre dépoli sur une photo floutée — votre photo de fond si vous en avez mis une), plus un mode **automatique** qui suit le réglage du téléphone ou de l'ordinateur. Changement d'un clic (bouton lune/soleil en haut, ou menu du compte → Apparence, avec aperçus), aussi sur la page de connexion et la tablette de l'atelier. Le choix est gardé sur chaque appareil |
| 🟦 **Menu des applications (comme Odoo)** | Après la connexion : grille d'applications (Atelier, Ventes, Contacts, Parc automobile, Inventaire, Achats, Banque, Comptabilité, Présences, Rendez-vous, To-do, Discussion, IA…) sur un fond personnalisable (photo du garage). Dans chaque application, barre du haut avec ses sous-menus ; bouton ▦ pour revenir au menu. Filtrer en tapant le nom. La barre latérale reste disponible (menu du compte) |
| 🔐 **Utilisateurs & droits d'accès (comme Odoo)** | Paramètres → Utilisateurs & accès : **inviter** quelqu'un par lien ou e-mail (il choisit son mot de passe), types Administrateur / Utilisateur interne / Mécanicien (kiosque), et pour chaque application : **Aucun accès, Lecture seule, Utilisateur, Administrateur**. Modèles prêts : Bureau, Chef d'atelier, Comptable / fiduciaire, Magasinier, Lecture seule. Les droits sont vérifiés par le serveur (pas seulement cachés), les menus et le tableau de bord s'adaptent |
| 🕘 **Présences (comme Odoo)** | Gros bouton **Arrivée / Départ** (page Présences ou icône 🕘 de la barre du haut), **kiosque** avec photos de l'équipe, code PIN ou **badge**, message de bienvenue ; tableau de l'équipe en direct ; **rapports** heures prévues / travaillées / supplémentaires / retards, corrections par le responsable, export CSV ; départ automatique si oubli |
| ⚙️ **Configuration (options d'Odoo)** | Paramètres → Configuration : validité des devis, remises sur lignes, **relances de paiement automatiques par niveaux**, **rappel de rendez-vous la veille**, heures et jours travaillés, badges, **date de verrouillage comptable**, périodicité TVA, **stock négatif interdit**, **approbation des achats** au-delà d'un montant, page d'accueil et fond d'écran |
| 🧩 **Personnalisation (comme Studio dans Odoo)** | Paramètres → Personnalisation, ou bouton **⚙ Personnaliser** sur chaque fiche : ajoutez vos propres **zones de texte** (une ligne ou grande zone), dates, nombres, cases à cocher, listes de choix, **zones de dépôt de PDF** (glisser-déposer) et **boutons** (ouvrir un lien avec la plaque ou le VIN, préparer un e-mail, créer une activité, inscrire la date du jour dans un champ). Disponible sur les fiches client, véhicule, devis, OR, facture, article, achat et opportunité, dans le bloc « Informations complémentaires ». Réservé à l'administrateur pour la création ; la saisie suit les droits d'accès de chaque fiche |
| 🤝 **CRM (comme Odoo)** | Pipeline en colonnes (Nouveau → Qualifié → Devis envoyé → Négociation → Gagné), glisser-déposer, création rapide, priorités ⭐, montant et probabilité, source (site web, téléphone, réseaux…), commercial, activités et historique ; **Gagnée / Perdue** (avec raison), **création du client et du devis en un clic** ; liste, perdues, analyse (pipeline pondéré, taux de réussite, sources) |
| 🌐 **Site web (comme Odoo)** | Page web du garage à l'adresse **/site** : blocs (bannière, services, offre, à propos, avis, galerie, FAQ, horaires, contact) à réordonner, masquer, modifier, photos ; **textes rédigés par l'IA** ; aperçu ordinateur / téléphone ; thème sombre ou clair aux couleurs du logo ; référencement Google ; **publication en un clic**. Le formulaire de contact crée une **opportunité dans le CRM** + une activité « à rappeler » (anti-robots et anti-abus). Les avis clients restent masqués tant que vous n'y avez pas recopié de vrais avis |
| 📣 **Marketing social (comme Odoo)** | Rédiger une publication avec aperçu, **l'IA l'adapte à chaque réseau** et propose des **idées selon la saison** ; programmer (calendrier) ou publier tout de suite. **Facebook et Instagram** : publication automatique après connexion de la page (jeton Meta). **Google Business, LinkedIn, TikTok** : texte prêt à copier + lien pour publier à la main |
| 🔍 **Recherche globale** | `Ctrl + K` : plaque, client, n° de facture, référence pièce |

## 🚀 Installation

### Le plus simple : le fichier d'installation

**Windows 10 ou 11**

1. Ouvrez la page du fichier [`Installer-Garage-Manager.bat`](Installer-Garage-Manager.bat) et cliquez sur **Download raw file** (la flèche ⬇ en haut à droite du fichier). Si le navigateur hésite à le garder, choisissez **Conserver**.
2. Double-cliquez sur le fichier téléchargé. Si Windows affiche « Windows a protégé votre ordinateur », cliquez sur **Informations complémentaires → Exécuter quand même**.
3. Laissez faire : le fichier installe Node.js si besoin (répondez **Oui** quand Windows demande l'autorisation), télécharge le logiciel dans le dossier `GarageManager` de votre session et crée le raccourci **Garage Manager** sur le bureau.
4. Double-cliquez sur **Garage Manager** : une fenêtre noire s'ouvre (laissez-la ouverte), puis le navigateur affiche le logiciel sur http://localhost:3000.

**Mac** — ouvrez l'application **Terminal**, collez cette ligne puis appuyez sur Entrée (Node.js LTS doit être installé depuis https://nodejs.org) :

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/tiagodacruz1986-eng/Crm/main/installer-mac.sh)
```

**Mettre à jour** : relancez le même fichier (ou la même commande), logiciel fermé. Avant de changer quoi que ce soit, une copie de la base est rangée dans le dossier `sauvegardes/` du logiciel ; le dossier `data/` (clients, factures, photos) et le fichier `.env` (réglages) ne sont jamais touchés. Si le logiciel a déjà servi sur ce PC, le fichier Windows retrouve son dossier (là où il se trouve, raccourci du bureau, Bureau, Téléchargements, Documents) et le met à jour sur place ; s'il en trouve plusieurs, il demande lequel.

### À la main (sans le fichier d'installation)

1. Installez **Node.js** (version LTS) depuis https://nodejs.org
2. Sur GitHub, bouton vert **Code → Download ZIP**, puis décompressez le dossier
3. Double-cliquez sur **`demarrer-windows.bat`** (Windows) ou **`demarrer-mac.command`** (Mac)
4. Le navigateur s'ouvre sur http://localhost:3000 — laissez la fenêtre noire ouverte tant que vous utilisez le logiciel

### En ligne de commande

Prérequis : **Node.js 22.13 ou plus récent** (https://nodejs.org, bouton « LTS »). Les fichiers de démarrage vérifient la version et lisent le port du fichier `.env` (`PORT=3001` si le port 3000 est déjà pris).

```bash
npm install
cp .env.example .env      # puis mettez votre clé API Claude dans .env
npm start
```

Ouvrez **http://localhost:3000** : au premier lancement, créez le compte du gérant.

- Tablette atelier : **http://localhost:3000/kiosk.html** (ou `http://IP-DU-PC:3000/kiosk.html` depuis le réseau du garage) — téléphones : voir [Installer sur téléphone](#-installer-sur-téléphone)
- Pour découvrir avec des données d'exemple (sur une base vide) : `npm run demo` → connexion `demo@garage.lu` / `demo1234`, PIN mécaniciens `1111`, `2222`, `3333`

Les données sont enregistrées dans le dossier `data/` (base SQLite `garage.db` + photos et pièces jointes). **Sauvegardez tout le dossier `data/` régulièrement**, de préférence logiciel arrêté.

## 🤖 Activer les agents IA

1. Créez une clé sur https://console.anthropic.com (compte à part d'un abonnement Claude.ai, avec un peu de crédit : l'IA est facturée à l'usage par Anthropic).
2. Dans le logiciel, ouvrez **Paramètres → Agents IA**, collez la clé et cliquez sur **Vérifier et enregistrer**. La clé est essayée tout de suite ; les fonctions IA sont actives sans redémarrer.

La clé est gardée sur l'ordinateur du garage (dossier des données, fichier `claude.key`), n'est plus jamais affichée (seulement ses 4 derniers caractères) et ne part que vers Anthropic. Réservé à l'administrateur.
Autre possibilité, pour un technicien : `ANTHROPIC_API_KEY=sk-ant-...` dans le fichier `.env`, puis redémarrage. La clé saisie dans le logiciel passe avant celle du fichier `.env`.

Les agents utilisent le modèle Claude `claude-opus-5` (modifiable via `CLAUDE_MODEL`), peuvent consulter les données du garage (lecture seule) et faire des recherches sur le web. Les tâches programmées tournent tant que le logiciel est allumé (fuseau `Europe/Luxembourg`).
Dans **Paramètres → Agents IA**, décrivez votre garage : ce contexte est partagé avec toute l'équipe.

## 📲 Installer sur téléphone

Le logiciel s'installe sur iPhone, Android et tablette **comme une application** : icône sur l'écran d'accueil, plein écran, l'interface s'ouvre même sans réseau (les données, elles, restent sur l'ordinateur du garage ou votre serveur).

Dans le logiciel : menu du compte → **📱 Sur téléphone / tablette** → scannez le QR code avec l'appareil photo du téléphone. La page qui s'ouvre détecte l'appareil et explique les étapes : bouton **Installer l'application** sur Android, *Partager → Sur l'écran d'accueil* sur iPhone / iPad. Le même écran propose aussi le **pointage atelier** pour la tablette des mécaniciens.

Quatre façons de rendre le logiciel joignable :

| | 1. Wi-Fi du garage | 2. Tailscale (privé) | 3. Serveur internet | 4. Render (en un clic) |
|---|---|---|---|---|
| Fonctionne | au garage | au garage **et en 4G** | partout | partout |
| Vraie application sur Android | raccourci seulement | ✅ | ✅ | ✅ |
| Liens de suivi pour les clients, site web | ❌ | ❌ (seulement vos appareils) | ✅ | ✅ |
| Mise en place | rien à faire | 5 minutes | nom de domaine + petit serveur | 10 minutes, sans serveur à gérer |
| Où sont les données | PC du garage | PC du garage | votre serveur | serveurs de Render (Francfort) |

### 1. Sur le Wi-Fi du garage (rien à configurer)

Le téléphone et le PC doivent être sur **le même Wi-Fi** : scannez le QR code « Sur le Wi-Fi du garage ». Sans https, l'iPhone ajoute quand même l'icône en plein écran ; Android ne crée qu'un **raccourci** (sans mode hors-ligne).
Si Windows demande l'autorisation du pare-feu au premier lancement, acceptez pour les **réseaux privés**, sinon les appareils ne pourront pas se connecter.

### 2. Tailscale : adresse https privée, au garage et en 4G

[Tailscale](https://tailscale.com) relie vos appareils par un réseau privé chiffré : **rien n'est ouvert sur internet**, seuls les appareils connectés à votre compte voient le logiciel.

1. Créez un compte Tailscale et installez Tailscale sur le PC du garage ([Windows](https://tailscale.com/download/windows) / [Mac](https://tailscale.com/download/mac)). Donnez au PC un nom neutre (ex. `atelier-pc`) : il apparaît dans l'adresse et dans les registres publics des certificats https.
2. Démarrez le logiciel (`demarrer-windows.bat` / `demarrer-mac.command`), puis double-cliquez sur **`acces-telephone-windows.bat`** (ou **`acces-telephone-mac.command`**). Le script active l'adresse `https://atelier-pc.<votre-réseau>.ts.net` et l'ouvre. Si Tailscale demande d'activer HTTPS, acceptez (console Tailscale → *DNS* → *MagicDNS* et *HTTPS Certificates*).
3. Sur chaque téléphone : installez l'app **Tailscale** (App Store / Google Play), connectez-vous avec **le même compte**, ouvrez l'adresse (ou, dans le logiciel ouvert avec cette adresse, scannez le QR code « Adresse sécurisée ») et installez l'application.

Bon à savoir : le PC doit rester allumé (veille désactivée) ; Tailscale doit être connecté sur le téléphone pendant l'utilisation. L'offre gratuite de Tailscale est réservée à un usage personnel : pour un garage, prenez une offre professionnelle (voir [tailscale.com/pricing](https://tailscale.com/pricing)). Pour couper l'accès : `tailscale serve --https=443 off`. N'utilisez pas `tailscale funnel`, qui rendrait le logiciel public.

### 3. Serveur internet avec votre nom de domaine

Nécessaire aussi pour le **site web public** et les **liens de suivi** envoyés aux clients. Sur un petit serveur Linux (VPS, de préférence situé dans l'UE) avec Docker :

1. Chez votre fournisseur de nom de domaine, créez un enregistrement DNS **A** `atelier.votre-garage.lu` → adresse IP du serveur. Les ports **80** et **443** doivent être ouverts.
2. Copiez le dossier du logiciel sur le serveur et créez un fichier `.env` :
   ```
   DOMAIN=atelier.votre-garage.lu
   ANTHROPIC_API_KEY=sk-ant-...
   ```
3. Lancez `docker compose up -d`. [Caddy](https://caddyserver.com) obtient et renouvelle automatiquement le certificat https.
4. Ouvrez `https://atelier.votre-garage.lu`. Pour créer le compte du gérant **depuis internet**, un **code d'installation** est demandé (sécurité) : il s'affiche avec `docker compose logs garage | grep "Code d'installation" | tail -n 1` (il reste le même après un redémarrage, jusqu'à la création du compte).
5. Sauvegarde (les données sont dans le volume Docker `garage-data`) :
   `docker compose stop garage && docker compose cp garage:/app/data ./sauvegarde-$(date +%F) && docker compose start garage`
6. Mise à jour : récupérez la nouvelle version, puis `docker compose up -d --build`.

Protections actives quand le logiciel est joint depuis internet : code d'installation pour le premier compte, **10 essais de mot de passe maximum** par adresse et 20 par compte sur un quart d'heure (un téléphone ou PC déjà connecté à ce compte n'est jamais bloqué), **code PIN toujours demandé** au kiosque de pointage (donnez un PIN à chaque mécanicien), cookies de session sécurisés. Utilisez des mots de passe solides. Si un compte reste bloqué, `docker compose restart garage` remet les compteurs à zéro.

*Variante sans serveur* : garder le logiciel sur le PC du garage et le publier avec un [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) nommé sur votre domaine, protégé par **Cloudflare Access**. Le tunnel rapide `trycloudflare.com` ne sert qu'à un essai : l'adresse change à chaque lancement (l'application installée cesse de marcher), le suivi en temps réel n'y fonctionne pas et l'adresse est publique.

### 4. En un clic sur Render (sans serveur à gérer)

[![Déployer sur Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/tiagodacruz1986-eng/Crm)

[Render](https://render.com) héberge le logiciel et lui donne une adresse **https://….onrender.com** qui fonctionne partout (Wi-Fi, 4G), sans PC allumé au garage. Le fichier `render.yaml` prépare tout : image Docker, centre de données de **Francfort** (UE), disque pour les données, protections « serveur internet ».

1. Cliquez sur le bouton ci-dessus et créez un compte Render (ou connectez-vous).
2. Render affiche le service **garage-manager** avec un disque de 1 Go : le disque demande une **offre payante** (tarifs : [render.com/pricing](https://render.com/pricing)) ; sans disque, tout serait effacé à chaque redémarrage. Validez.
3. Attendez la fin de la construction (quelques minutes), puis ouvrez l'adresse affichée en haut de la page du service.
4. Pour créer le compte du gérant, un **code d'installation** est demandé : il s'affiche dans l'onglet **Logs** du service, sur la ligne « Code d'installation ».
5. Agents IA (facultatif) : dans le logiciel, **Paramètres → Agents IA** → collez votre clé Claude et cliquez sur **Vérifier et enregistrer** (elle est gardée sur le disque du service, voir « Activer les agents IA »). Sans clé, les agents restent en mode démo.
6. Sur iPhone : ouvrez l'adresse dans **Safari** → *Partager* → *Sur l'écran d'accueil*. Sur Android : Chrome → *Installer l'application*.

Bon à savoir : chaque nouvelle version publiée sur GitHub est installée automatiquement (réglage *Auto-Deploy* du service pour le couper) ; pendant une mise à jour, le logiciel est brièvement indisponible. Vous pouvez ajouter votre propre nom de domaine dans *Settings → Custom Domains* de Render, puis le saisir comme adresse publique dans les Paramètres du logiciel. Les données sont chez Render : informez-en vos clients dans votre politique de confidentialité.

## ✉️ Configurer les e-mails

**Paramètres → E-mails** : serveur SMTP de votre messagerie (préréglages Gmail, Outlook/Microsoft 365, OVH, POST Luxembourg), adresse d'expédition et signature, puis **Tester**. Pour Gmail et Microsoft 365, utilisez un « mot de passe d'application ». Sans configuration, le bouton « Ouvrir dans ma messagerie » reste disponible.

**Réponses des clients dans leurs fiches** (même onglet) : indiquez le serveur de réception (IMAP) de la même adresse — par défaut avec le même identifiant et le même mot de passe que pour l'envoi —, cliquez sur **Tester**, puis cochez **Relève automatique**. Dès lors, quand un client répond à un e-mail parti d'une facture, d'un devis ou d'un OR, sa réponse apparaît dans l'historique de cette fiche. Votre boîte n'est pas modifiée : vous continuez à la lire normalement dans votre messagerie.


## 📥 Factures fournisseurs automatiques

1. Créez une adresse e-mail dédiée, par exemple **factures@votre-garage.lu**, et donnez-la à vos fournisseurs (ou transférez-y les factures reçues).
2. **Paramètres → E-mails → Réception des factures fournisseurs** : serveur IMAP, identifiant, mot de passe (mot de passe d'application pour Gmail / Microsoft 365), puis **Tester** et cochez **Vérification automatique**.
3. Toutes les X minutes, chaque PDF ou photo joint devient une **facture fournisseur en brouillon « 🤖 à vérifier »**, avec l'original en pièce jointe. Vous pouvez aussi glisser-déposer des fichiers dans **Achats**.
4. Ouvrez la facture : le document s'affiche à droite, les lignes à gauche. Corrigez si besoin, cliquez **✔ Vérifiée** puis **Comptabiliser**.

L'encodage IA nécessite la clé API Claude ; sans elle, la facture est créée en brouillon avec le document joint, à compléter à la main.

## 📡 Suivi en direct (liens mécanicien et client)

Dans un ordre de réparation, le panneau **Suivi en direct** crée deux liens secrets :
- **Lien mécanicien** : à ouvrir sur le téléphone de l'atelier (aussi accessible depuis le kiosque, bouton « 📷 Photos & messages »). Le mécanicien y fait avancer les étapes, coche les travaux, envoie photos et vidéos (visibles par le client ou internes) et peut **demander l'accord du client** avec un montant.
- **Lien client** : jauge d'avancement mise à jour en temps réel, photos et vidéos, messages, boutons **J'accepte / Refuser**. Il s'envoie par e-mail, WhatsApp, SMS ou QR code, et peut être désactivé à tout moment.

**Important : pour que le client ouvre le lien depuis chez lui, le logiciel doit être joignable depuis internet.** Sur le réseau Wi-Fi du garage, les liens fonctionnent tout de suite. Pour l'extérieur, installez le logiciel sur un serveur avec votre nom de domaine (voir [Installer sur téléphone → Serveur internet](#3-serveur-internet-avec-votre-nom-de-domaine)) ou publiez-le avec un Cloudflare Tunnel nommé. Le tunnel rapide `trycloudflare.com` ne convient pas : l'adresse change à chaque lancement et la mise à jour en temps réel n'y fonctionne pas.

Indiquez ensuite cette adresse dans **Paramètres → Atelier & factures → Adresse publique** (avec Docker, elle est réglée automatiquement). Utilisez un mot de passe solide pour les comptes du bureau.

## 🗂️ Documents

Application **Documents** (menu d'accueil). Le gérant y a accès d'office ; pour les autres, il l'accorde dans *Employés & accès* (aucun modèle de droits ne la donne, car elle peut contenir des papiers sensibles : banque, personnel, contrats).

- **L'original toujours sous les yeux** (comme dans Odoo) : en ouvrant un document, le PDF ou la photo s'affiche à gauche de la fiche — pages, zoom, sur ordinateur, tablette et téléphone, sans lecteur PDF à installer. Même afficheur sur une facture fournisseur dans les Achats. *Ouvrir* et *Télécharger* restent disponibles.
- **Déposer** : bouton *Déposer des documents* ou glisser-déposer sur la page (PDF, photos ; les autres formats sont gardés tels quels, sans lecture). Un fichier déjà présent n'est pas ajouté deux fois.
- **Par e-mail** : roue dentée → *Réception par e-mail*. Créez une adresse réservée (par exemple `documents@votre-garage.lu`), indiquez sa boîte IMAP, et transférez-y vos papiers. Renseignez les *expéditeurs acceptés* : sans cette liste, tout message reçu à cette adresse est importé. La liste compare l'adresse affichée par le message, et refuse un message que votre hébergeur signale comme falsifié : c'est un filtre, pas une preuve de qui écrit — gardez l'adresse pour vous. N'utilisez pas votre boîte personnelle.
- **Lecture par l'IA** (clé Claude nécessaire, voir « Activer les agents IA ») : le fichier est envoyé à Anthropic pour être lu ; la fiche, le résumé et le contenu utile sont gardés sur l'ordinateur du garage. Sans clé, les documents sont gardés dans « À classer » et se retrouvent par leur nom ; on remplit la fiche à la main.
- **Contrats** : vérifiez les dates relevées par l'IA sur la fiche (fin, préavis, « à résilier avant le »). Le rappel est créé dans vos activités 30 jours avant la date limite (réglable). Une date corrigée à la main n'est plus modifiée par l'IA.
- **Factures fournisseurs** : l'achat créé est un brouillon *à vérifier*, jamais comptabilisé tout seul (réglage pour couper l'encodage automatique). Les factures envoyées à l'ancienne boîte « factures » ou déposées dans les Achats continuent d'y être encodées, sans passer par Documents.
- **Droits** : *Lecture* pour consulter, chercher et interroger ; *Utilisateur* pour déposer et modifier ; *Administrateur* de l'application pour supprimer. Les réglages et la boîte e-mail sont réservés au gérant.

## 🛞 Gardiennage des roues

Dans le **Parc automobile**, chaque véhicule a une rubrique *Gardiennage des roues* avec un **jeu été** et un **jeu hiver**. Pour chaque jeu : marque des pneus, dimension, **pneus à remplacer pour la saison prochaine** (avant / arrière), date du gardiennage, emplacement, remarque et **une photo par roue**.

- **Le mécanicien** remplit la fiche sur la tablette de l'atelier : sur l'OR du véhicule, bouton **Roues**. Il coche *Avant* ou *Arrière*, prend les photos avec la tablette (elles sont réduites avant l'envoi), puis *Enregistrer*. Il n'a accès qu'au véhicule de l'OR ouvert.
- **Le rappel** : dès que des pneus sont cochés « à remplacer », une activité **« Devis pneus à faire »** est créée pour le gérant, à faire le jour même, avec le client, la marque, la dimension et le nom du mécanicien. Sur la fiche du véhicule, le bouton *+ Devis pneus* ouvre un devis prérempli. Un seul rappel par constat ; il est annulé si plus rien n'est à remplacer, et relancé à la mise en gardiennage suivante si les pneus sont toujours à remplacer.
- **Le bureau** remplit ou corrige la même fiche depuis la fiche du véhicule (droit *Utilisateur* sur le Parc automobile ; *Lecture* pour consulter).
- **Vue d'ensemble** : *Parc automobile → Gardiennage des roues* liste toutes les roues enregistrées, avec les filtres *En gardiennage* et *Pneus à remplacer* (pratique pour préparer les devis avant la saison).

## 🎙️ Écouter le client

Sur un devis ou un ordre de réparation, cliquez sur **Écouter le client** (à côté de « Demande du client ») : l'écoute démarre, laissez parler le client, puis **Résumer pour le mécanicien**.

- **Micro** : Chrome, Edge ou Safari. Les navigateurs n'accordent le micro que sur l'ordinateur où le logiciel est installé (`localhost`) ou sur une adresse sécurisée (`https`) ; ailleurs, écrivez la demande dans la fenêtre (sur téléphone, la touche micro du clavier dicte aussi).
- **Confidentialité** : la transcription est faite par le service de dictée du navigateur (celui de son éditeur : Google pour Chrome, Microsoft pour Edge, Apple pour Safari). Le logiciel n'enregistre pas le son et ne reçoit que le texte. Pour le résumé, ce texte est envoyé à l'IA avec la marque, le modèle, l'année, le carburant et le kilométrage du véhicule ; le logiciel n'y ajoute jamais le nom du client, la plaque ni le numéro de châssis. Ce que le client dit lui-même (son nom, son numéro de téléphone…) fait partie du texte envoyé : effacez-le dans la fenêtre avant de résumer si vous ne voulez pas l'envoyer. Prévenez le client que vous dictez sa demande.
- **Sans clé IA** (voir « Activer les agents IA ») : pas de résumé, mais le texte dicté peut être mis tel quel dans le document.
- **Droits** : ceux du document (Atelier pour un OR, Ventes pour un devis), niveau « Utilisateur ».

## 🧠 Nova, le copilote

- **Parler** : cliquez sur le micro dans la fenêtre de Nova (Chrome, Edge ou Safari ; autorisez le micro). La réponse est lue à voix haute (désactivable).
- **Écoute de la journée** : bouton 📝 dans la fenêtre de Nova. Chaque phrase est notée dans le **journal** (page « Nova — copilote »). Rien n'est envoyé à l'IA avant le résumé du soir.
- **Résumé de fin de journée** : automatique à l'heure choisie (page « Nova — copilote » → réglages), ou bouton « Résumer ma journée » sur le tableau de bord. Les priorités deviennent des activités 🧠 (sans doublons). Sans clé IA, un résumé chiffré et des priorités par règles sont quand même produits.

## 🔄 Importer depuis Odoo

**Paramètres → Import Odoo** : indiquez l'adresse de votre Odoo, le nom de la base, votre e-mail de connexion et une **clé API** (Odoo → votre profil → Sécurité du compte → Nouvelle clé API), puis **Tester la connexion** et **Lancer l'import**.

Sont importés : clients et fournisseurs (avec TVA, adresse), véhicules (plaque, VIN, marque/modèle, kilométrage, 1ère immatriculation, **prochain contrôle technique**, prochain entretien, dimension pneus, propriétaire) et articles (référence, EAN, prix d'achat/vente, TVA, catégorie, fournisseur principal, **quantité en stock**).
L'import peut être relancé : les fiches déjà importées sont mises à jour, jamais dupliquées. Les données restent sur votre ordinateur.

## 🏦 Banque

- **Aujourd'hui** : dans votre banque en ligne (Spuerkeess, BGL BNP Paribas, BIL, POST, Raiffeisen, ING…), téléchargez le relevé au format **CAMT.053 (XML)** et importez-le dans *Banque*. Les virements contenant le numéro de facture sont rapprochés automatiquement ; les autres vous sont proposés.
- **Synchronisation automatique** : nécessite un agrégateur bancaire agréé PSD2 (ex. Ponto / Isabel Group) et un contrat avec lui. Le connecteur est prévu dans `src/bank.js` (`syncAccount`) et s'active dès que vous disposez des identifiants API.

## ⚖️ Important

- Le plan comptable fourni est **inspiré du PCN luxembourgeois** et le décompte TVA est une aide : faites valider le paramétrage et vos déclarations par votre fiduciaire.
- Les réponses de l'avocat et de l'experte-comptable IA sont de l'information générale, pas un avis professionnel engageant.
- Une facture validée ne peut plus être modifiée ni supprimée (obligation légale) : utilisez une note de crédit.

## 🧱 Technique

- Serveur : Node.js + Express, base SQLite intégrée (`node:sqlite`), aucune installation de base de données
- Interface : Vue 3 + Three.js servis en local (fonctionne sans internet, sauf l'IA et le décodage VIN en ligne)
- IA : SDK officiel Anthropic (`@anthropic-ai/sdk`), outils de lecture des données + recherche web
- Tests : `npm test` (parcours complet achat → stock → devis → OR → pointage → facture → banque → comptabilité, et import Odoo)

```
server.js            API + serveur web
src/db.js            schéma, paramètres, numérotation, plan comptable
src/business.js      documents, stock, achats, écritures comptables, rapports
src/bank.js          import CAMT.053/CSV, rapprochement
src/agents.js        les 6 agents + outils d'accès aux données
src/claude.js        appels à l'API Claude, réunion d'équipe
src/scheduler.js     tâches programmées
src/odoo.js          import depuis Odoo (JSON-RPC)
src/mail.js          e-mails, historique des fiches, activités planifiées
src/live.js          suivi en direct des OR (liens, photos/vidéos, étapes, accord client)
src/bills.js         factures fournisseurs : boîte IMAP, encodage IA, pièces jointes
public/              interface (Vue) + kiosque + bureau 3D
```
