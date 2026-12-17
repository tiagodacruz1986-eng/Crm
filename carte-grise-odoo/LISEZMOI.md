# Carte Grise → Odoo

Petit programme Windows pour le garage : on **glisse la carte grise** (photo, scan ou PDF) dans la fenêtre. L'IA la lit, on vérifie, et le programme crée dans Odoo :

- le **client** (contact) ;
- le **véhicule** (Parc automobile), relié au client, avec la carte grise jointe ;
- la **job card** (projet Mécanique), avec les travaux demandés dans « Instructions » et dans « Symptômes client ».

Rien n'est créé avant le clic sur **« Créer dans Odoo »**.

## Installation (Windows 10 ou 11)

1. Double-cliquez sur **`Installer-Carte-Grise-Odoo.bat`**. Le programme installe Node.js si besoin, puis crée le raccourci **« Carte Grise Odoo »** sur le bureau.
2. Ouvrez le raccourci. Au premier lancement, la fenêtre **Réglages** s'ouvre :
   - **Adresse Odoo** : par exemple `https://autogap.odoo.com` ;
   - **Base de données** (sur odoo.com → Se connecter → « Mes bases de données » ; laissez vide pour que le programme essaie de la trouver seul) et **identifiant** (l'e-mail de connexion à Odoo) ;
   - **Clé API Odoo** : dans Odoo, *Mon profil → Sécurité du compte → Nouvelle clé API* ;
   - **Clé Anthropic** (`sk-ant-…`) : c'est la clé qui permet à l'IA de lire la carte grise.
3. Cliquez sur **Tester** (deux coches vertes), puis sur **Enregistrer**.

Les réglages restent sur ce PC, dans `%APPDATA%\CarteGriseOdoo`. Une mise à jour ne les efface pas. Les clés ne s'affichent plus jamais à l'écran.

Pour **mettre à jour** le programme : relancez `Installer-Carte-Grise-Odoo.bat`.

## Utilisation

1. Glissez la carte grise dans la fenêtre. Vous pouvez glisser le recto et le verso ensemble (4 fichiers au maximum), ou faire Ctrl+V après une capture d'écran.
2. Après quelques secondes, le formulaire est rempli. La carte grise s'affiche à gauche pour comparer.
3. Vérifiez les points signalés en jaune :
   - **VIN** : il doit avoir 17 caractères, et jamais les lettres I, O ni Q. Le champ le contrôle pendant la saisie.
   - **Leasing** : si le titulaire est LeasePlan, Arval, Ayvens…, choisissez le vrai client à facturer.
   - **Déjà dans Odoo** : si la plaque, le VIN ou le client existent déjà, le programme propose de les réutiliser au lieu d'en créer un doublon. Il signale aussi une job card déjà ouverte pour ce véhicule.
4. Ajoutez le téléphone, l'e-mail et le kilométrage, ainsi que les travaux : boutons du catalogue GAP, ou texte libre.
5. Cliquez sur **Créer dans Odoo**. Des liens ouvrent ensuite la job card, le client et le véhicule.

## Règles appliquées automatiquement

- Code postal avec le préfixe du pays et un tiret : `L-1465`, `F-57100`, `B-4700`.
- Plaque en majuscules sans espace : `VC5796`.
- Carburant rempli dans les deux champs : le champ GAP « Type de carburant » et le champ standard d'Odoo.
- Job card nommée `Marque/MODÈLE/PLAQUE`, projet Mécanique, compte analytique Mécanique, case « Job Card » cochée, **aucun assigné**.
- Travaux en MAJUSCULES. Chacun crée une ligne « Instructions » et le symptôme client qui la référence.
- Une valeur qu'Odoo refuserait (choix inconnu) est laissée vide, avec un avertissement.
- En cas d'erreur à mi-chemin, le programme indique ce qui a déjà été créé. En réessayant, il réutilise ce client et ce véhicule au lieu de les recréer.

## Bon à savoir

- **Coût** : chaque lecture de carte grise utilise l'IA Claude (modèle `claude-opus-5-5`), soit quelques centimes par carte.
- **Données personnelles** : la carte grise est envoyée au service Anthropic pour être lue. Le programme ne la garde pas sur le PC, et la joint à la fiche du véhicule dans Odoo. Côté Anthropic, la durée de conservation dépend des conditions de votre compte API.
- **Photos d'iPhone (HEIC)** : elles ne sont pas lues. Sur l'iPhone, réglez *Réglages → Appareil photo → Formats → Le plus compatible*, ou envoyez un PDF.
- Le programme ne répond qu'à ce PC (adresse `127.0.0.1:5199`) : on ne peut pas l'ouvrir depuis un autre ordinateur du réseau.

## Pour les développeurs

```
npm install
npm test        # règles + création dans un faux Odoo
npm start       # http://127.0.0.1:5199
```
