# 🍲 MyMeal — « Qu'est-ce qu'on mange ? »


Application mobile (PWA) qui répond à la seule vraie question de la semaine.
Roulette russe de repas **healthy**, calibrée marocain : poke bowls, tacos maison,
tagines, et tout ce qui se fait à l'**airfryer**, au **four** ou à la **poêle**.

Chaque proposition arrive avec :

- les **calories par personne**, et les macros (protéines / glucides / lipides) ;
- les **grammages exacts**, ajustables au doigt, et le total pour 1 à 4 couverts ;
- un **minutage de cuisson** où tout finit en même temps (température, durée, quand secouer le panier) ;
- une **astuce par aliment et par mode de cuisson**.

Et surtout : vous fixez un **plafond de calories**, et la roulette ne propose
que ce qui rentre dedans. Si un plat dépasse, elle réduit d'elle-même les
portions de glucides — jamais les protéines ni les légumes.

---

## Ce qu'il y a dedans

| | |
|---|---|
| **🎰 Roulette** | Tire un plat complet, ou compose une assiette au hasard (protéine + légumes + glucide + sauce) avec les grammages calculés pour tomber pile dans le budget. |
| **🥗 Composer** | Construis ton assiette toi-même. Bouton « Caler sur X kcal » pour que l'app fasse les grammages à ta place. |
| **📓 Journal** | Ce que chacun a mangé, par repas, avec le compteur du jour et les macros. |
| **⚙️ Réglages** | Objectifs par personne, matériel disponible, familles de plats, et la liste de ce que vous ne mangez pas. |

**68 aliments** et **23 plats signature**, avec les noms en darija (kefta, qar3a,
seksou, zaalouk, hamed mrakad, loubia, l3ades…).

Deux profils par défaut, chacun avec son plafond quotidien et son plafond par repas.

---

## Déployer sur Vercel — 10 minutes

### 1. Mettre le code sur GitHub

```bash
cd mymeal
git init
git add .
git commit -m "MyMeal"
```

Crée un dépôt vide sur github.com, puis :

```bash
git remote add origin https://github.com/TON-COMPTE/mymeal.git
git branch -M main
git push -u origin main
```

### 2. Importer dans Vercel

1. Va sur [vercel.com/new](https://vercel.com/new) et connecte-toi avec GitHub.
2. Choisis le dépôt `mymeal` → **Import**.
3. Ne touche à rien (Vercel détecte Next.js tout seul) → **Deploy**.

Au bout d'une minute, l'app est en ligne. Elle **marche déjà**, en mode local :
les données restent sur le téléphone. Passe à l'étape 3 pour que vos deux
téléphones voient les mêmes données.

> Alternative sans GitHub : `npm i -g vercel` puis `vercel` dans le dossier.

### 3. Ajouter la base de données (Neon)

1. Dans ton projet Vercel → onglet **Storage** → **Create Database** → **Neon** (Postgres).
2. Choisis la région la plus proche, plan **Free**.
3. **Connect** au projet `mymeal`, sur les trois environnements.

Vercel injecte alors `DATABASE_URL` automatiquement. L'app la détecte,
**crée ses tables toute seule** au premier chargement — rien à lancer à la main.

4. Onglet **Deployments** → sur le dernier déploiement, **Redeploy** (pour qu'il
   récupère la variable).

Dans l'app, onglet **Réglages** → la section Synchronisation doit afficher
« ☁️ Base Neon connectée ».

### 4. Installer sur le téléphone

- **iPhone** : ouvre l'URL dans Safari → bouton Partager → *Sur l'écran d'accueil*.
- **Android** : ouvre l'URL dans Chrome → menu ⋮ → *Installer l'application*.

L'app s'ouvre alors en plein écran, sans barre d'adresse, avec son icône.
Elle fonctionne aussi hors-ligne (service worker) et se resynchronise au retour du réseau.

---

## En local

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 19 500+ vérifications sur la base et le moteur
npm run build
```

Sans `DATABASE_URL`, l'app tourne en mode local (`localStorage`) — pratique pour
développer. Pour tester avec la base, crée un fichier `.env.local` :

```
DATABASE_URL=postgres://...   # chaîne fournie par Neon
```

---

## Comment c'est fait

```
app/
  layout.tsx            métadonnées PWA, thème clair/sombre
  page.tsx              les 4 onglets
  api/                  etat · journal · profils · reglages · favoris
src/lib/
  types.ts              types partagés
  aliments.ts           68 aliments : kcal, macros, cuissons par méthode
  recettes.ts           23 plats signature
  moteur.ts             calculs, roulette, ajustement au budget, plan de cuisson
  db.ts                 Neon + création automatique du schéma
  store.tsx             état React, écrit en base ET en local
src/components/         Roulette · Composer · Journal · Réglages · fiche de résultat
scripts/test-calc.ts    la suite de tests
```

**Stack** : Next.js 15 (App Router) · React 19 · Tailwind · Neon Postgres serverless.
Aucune dépendance lourde, aucun ORM : quatre tables, du SQL direct.

### Deux ou trois choses sur les calculs

- Les valeurs sont données **pour 100 g**. Les glucides (riz, couscous, lentilles,
  pois chiches, patate douce…) sont comptés **cuits** ; les viandes, poissons et
  légumes sont comptés **crus**, comme on les pèse en cuisine.
- Pour les légumineuses, les glucides affichés sont les glucides **nets** (hors fibres) :
  c'est ce qui rend les calories cohérentes avec les macros.
- Quand un plat dépasse le budget, l'app rogne les glucides — jamais en dessous de
  55 % de la quantité prévue, sinon ce n'est plus le plat — puis les sauces grasses.
  Protéines et légumes ne bougent jamais.
- Le **minutage** fait démarrer ce qui est long en premier pour que tout soit prêt
  en même temps. Les températures sont calibrées pour un airfryer de 5-6 L et un
  four ventilé ; compte 5 à 10 °C de plus sur un four statique.

Les valeurs nutritionnelles sont des moyennes de table (type USDA/Ciqual) et servent
de repère, pas de mesure de laboratoire.

---

Bsaha ! 🌙
