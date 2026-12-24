# Luna – Mon journal de cycle

Application web progressive (PWA) de suivi du cycle, installable sur iPhone.
Chaque utilisatrice a ses propres données, enregistrées **uniquement sur son appareil** (IndexedDB) : aucun compte, aucun serveur, aucune synchronisation.

**Technologies** : React, TypeScript, Vite, Tailwind CSS, Recharts, date-fns, Lucide React.

---

## Mettre Luna en ligne sur GitHub Pages

### 1. Créer le dépôt GitHub
1. Connectez-vous sur [github.com](https://github.com) (un compte gratuit suffit).
2. Cliquez sur **New repository**.
3. Nom : `luna` (ou un autre nom : l'adresse finale en dépend).
4. Visibilité : **Public** (GitHub Pages est gratuit pour les dépôts publics). Le code est public, mais **aucune donnée personnelle** n'y figure : les données restent dans le téléphone de chaque utilisatrice.
5. Ne cochez rien d'autre, puis cliquez sur **Create repository**.

### 2. Envoyer le code
**Sans ligne de commande :** sur la page du dépôt vide, cliquez sur **uploading an existing file**. Glissez-déposez le **contenu** du dossier `luna`, sans le dossier lui-même, puis cliquez sur **Commit changes**.
⚠️ Le dossier caché `.github` doit être envoyé aussi : il contient le déploiement automatique. Sur Mac, affichez les fichiers cachés avec `Cmd + Maj + .` dans le Finder.

**Avec Git :**
```bash
cd luna
git init
git add .
git commit -m "Luna : première version"
git branch -M main
git remote add origin https://github.com/VOTRE-PSEUDO/luna.git
git push -u origin main
```

### 3. Activer GitHub Pages
1. Dans le dépôt : **Settings → Pages**.
2. Sous **Build and deployment → Source**, choisissez **GitHub Actions**.
3. Ouvrez l'onglet **Actions** : le workflow « Déployer Luna sur GitHub Pages » se lance. S'il ne démarre pas, cliquez dessus puis sur **Run workflow**.
4. Après 1 à 2 minutes, l'adresse s'affiche (coche verte) : `https://VOTRE-PSEUDO.github.io/luna/`

### 4. Installer Luna sur iPhone
1. Ouvrez l'adresse dans **Safari** (pas dans un autre navigateur).
2. Touchez **Partager** (carré avec une flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Lancez Luna **depuis l'icône** et commencez à saisir vos données **à partir de là**.

> **Important.** Sur iPhone, l'application installée et Safari ont des données séparées. Les données saisies dans Safari ne se retrouvent pas dans l'application installée, et inversement. Installez Luna d'abord, puis utilisez toujours l'icône.

Partagez simplement l'adresse avec vos amies : chacune installe Luna et a ses propres données sur son téléphone.

### 5. Mettre à jour l'application
Chaque modification envoyée sur la branche `main` redéploie Luna automatiquement. Les iPhones récupèrent la nouvelle version au lancement suivant, avec une connexion internet. **Les données ne sont pas touchées par les mises à jour.**

---

## Où sont les données, et quand peuvent-elles disparaître ?
- Elles sont stockées dans la base IndexedDB `luna-db` de l'appareil. Elles restent après la fermeture de l'application et après le redémarrage du téléphone.
- Luna demande au navigateur de les conserver durablement (`navigator.storage.persist()`).
- Elles sont **perdues** si l'on supprime l'icône Luna de l'écran d'accueil, ou si l'on efface les données de sites web dans les réglages de l'iPhone.
- Il n'existe pas de copie ailleurs : pas de sauvegarde, pas de synchronisation entre appareils. L'ordinateur et le téléphone ont donc chacun leurs propres données.

---

## Développer en local (facultatif)
Prérequis : [Node.js](https://nodejs.org) 20.19 ou plus récent (22 conseillé).
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # version de production dans dist/
npm run preview    # tester la version de production (hors ligne compris)
npm run typecheck  # vérification TypeScript
```

## Organisation du code
```
src/
├── domain/      Logique pure : dates (date-fns), calcul des cycles, phases, prévisions, pleines lunes, modèle de données
├── data/        Stockage local IndexedDB (db.ts), état de l'application (useLuna.ts), données de démonstration
├── ui/          Système de design : couleurs, composants, tableau « jour par jour »
├── features/    Écrans : home, calendar, journal, period (confirmation des règles), reports (Recharts), settings
├── sw.js        Service worker (hors ligne), complété automatiquement au build
├── App.tsx      Navigation (barre inférieure sur mobile, latérale sur ordinateur)
└── main.tsx     Point d'entrée
```

**Faire évoluer le format des données :** incrémentez `DB_VERSION` dans `src/data/db.ts` et ajoutez une étape de migration dans `upgrade()`. Les données existantes des utilisatrices sont ainsi conservées.

## Règles de calcul
- **Cycle** : du 1er jour des règles à la veille des règles suivantes. Deux jours de règles séparés d'au plus un jour sans règles appartiennent aux mêmes règles.
- **Durées habituelles** : moyenne des 6 derniers cycles ou des 6 dernières règles. Elles sont modifiables à la main jusqu'au cycle complet suivant, et n'agissent que sur les prévisions.
- **Ovulation estimée** : 14 jours avant les règles suivantes.
- **SPM** : les 4 jours qui précèdent le début estimé des règles (jamais en même temps que les règles).
- **Confirmation des règles** : le jour estimé, Luna demande « Tes règles ont-elles commencé aujourd'hui ? ».
  - *Oui* : le jour même et les 2 jours suivants sont enregistrés comme règles.
  - *Non* : la date estimée passe au lendemain, la durée estimée du cycle en cours gagne un jour, et la question revient le lendemain.
  - La question n'est posée qu'une fois par jour. Les réponses sont enregistrées sur l'appareil (IndexedDB, clé `confirmation`).
  - Une erreur se corrige avec « Modifier mes règles » dans le calendrier.
- **Durées** : la durée *réelle* d'un cycle est mesurée entre deux débuts de règles enregistrés. La durée *estimée* du cycle en cours vaut la durée habituelle, plus les éventuels décalages.
- **Pleine lune** : petite lune dans le calendrier, uniquement le jour de la pleine lune (heure locale de l'appareil). Elle est calculée sur l'appareil, hors ligne (algorithme de Meeus).
- **Forte libido** : jour où la libido a été notée 4 ou 5.

*Les estimations sont indicatives. Elles ne constituent ni un avis médical ni une méthode de contraception.*
