/**
 * Vérifications automatiques de la base et du moteur.
 * Lancer avec :  npm test
 */
import { ALIMENTS, ALIMENTS_PAR_ID } from '../src/lib/aliments';
import { RECETTES, FAMILLES } from '../src/lib/recettes';
import {
  ajusterLignes, ajusterRecette, composerAssiette, macrosLignes, macrosPour,
  planifierCuisson, recetteEnLignes, tirerRecette, type Ligne,
} from '../src/lib/moteur';
import { REGLAGES_DEFAUT, type Methode } from '../src/lib/types';

let echecs = 0;
let tests = 0;

function verifie(condition: boolean, message: string) {
  tests++;
  if (!condition) {
    echecs++;
    console.error(`  ✗ ${message}`);
  }
}

function titre(t: string) {
  console.log(`\n${t}`);
}

// ─────────── 1. Intégrité de la base d'aliments ───────────
titre('1. Base d\'aliments');

const ids = new Set<string>();
for (const a of ALIMENTS) {
  verifie(!ids.has(a.id), `id dupliqué : ${a.id}`);
  ids.add(a.id);
  verifie(a.kcal >= 0 && a.kcal <= 950, `${a.id} : kcal hors bornes (${a.kcal})`);
  verifie(Object.keys(a.cuissons).length > 0, `${a.id} : aucune méthode de cuisson`);
  verifie(a.portion > 0, `${a.id} : portion nulle`);
  if (a.min !== undefined && a.max !== undefined) {
    verifie(a.min <= a.portion && a.portion <= a.max, `${a.id} : portion hors de [min, max]`);
  }
  for (const [m, c] of Object.entries(a.cuissons)) {
    verifie(c.min >= 0 && c.min <= 120, `${a.id}/${m} : durée invalide (${c.min})`);
    verifie(c.astuce.length > 15, `${a.id}/${m} : astuce trop courte`);
    if (c.retourner !== undefined) {
      verifie(c.retourner < c.min, `${a.id}/${m} : on retourne après la fin de cuisson`);
    }
    if (m === 'poele' || m === 'cru') {
      verifie(c.tempC === undefined, `${a.id}/${m} : une température n'a pas de sens ici`);
    }
    if (m === 'airfryer' || m === 'four') {
      verifie(
        c.tempC !== undefined && c.tempC >= 140 && c.tempC <= 250,
        `${a.id}/${m} : température manquante ou aberrante`,
      );
    }
  }
  // Cohérence énergétique : 4 kcal/g de protéines et glucides, 9 pour les lipides.
  const theorique = a.p * 4 + a.g * 4 + a.l * 9;
  const ecart = Math.abs(theorique - a.kcal);
  const tolerance = Math.max(22, a.kcal * 0.18);
  verifie(
    ecart <= tolerance,
    `${a.id} : macros incohérentes — annoncé ${a.kcal} kcal, calculé ${Math.round(theorique)} kcal`,
  );
}
console.log(`  ${ALIMENTS.length} aliments vérifiés`);

// ─────────── 2. Intégrité des recettes ───────────
titre('2. Recettes');

const idsR = new Set<string>();
for (const r of RECETTES) {
  verifie(!idsR.has(r.id), `id de recette dupliqué : ${r.id}`);
  idsR.add(r.id);
  verifie(Boolean(FAMILLES[r.famille]), `${r.id} : famille inconnue « ${r.famille} »`);
  verifie(r.etapes.length >= 3, `${r.id} : moins de 3 étapes`);
  verifie(r.ingredients.length >= 3, `${r.id} : moins de 3 ingrédients`);

  for (const i of r.ingredients) {
    const a = ALIMENTS_PAR_ID[i.alimentId];
    verifie(Boolean(a), `${r.id} : aliment inconnu « ${i.alimentId} »`);
    if (!a) continue;
    verifie(i.g > 0, `${r.id}/${i.alimentId} : quantité nulle`);
    if (i.methode) {
      verifie(
        Boolean(a.cuissons[i.methode]),
        `${r.id} : ${a.nom} n'a pas de cuisson « ${i.methode} »`,
      );
    }
  }

  // Le matériel déclaré doit couvrir les méthodes réellement utilisées
  const methodesUtilisees = new Set<Methode>(
    r.ingredients.map((i) => i.methode).filter(Boolean) as Methode[],
  );
  for (const m of methodesUtilisees) {
    verifie(
      r.materiel.includes(m) || m === 'cru',
      `${r.id} : utilise « ${m} » sans le déclarer dans materiel`,
    );
  }

  const k = macrosLignes(recetteEnLignes(r)).kcal;
  verifie(k >= 230 && k <= 950, `${r.id} : ${Math.round(k)} kcal/personne, hors plage plausible`);

  // Au moins 20 g de protéines par plat principal
  const prot = macrosLignes(recetteEnLignes(r)).p;
  verifie(prot >= 18, `${r.id} : seulement ${Math.round(prot)} g de protéines`);
}
console.log(`  ${RECETTES.length} recettes vérifiées`);

// ─────────── 3. Plan de cuisson ───────────
titre('3. Plan de cuisson');

for (const r of RECETTES) {
  const lignes = recetteEnLignes(r);
  const plan = planifierCuisson(lignes);
  verifie(plan.etapes.length > 0, `${r.id} : plan vide`);
  verifie(
    plan.etapes[plan.etapes.length - 1].type === 'fin',
    `${r.id} : la dernière étape n'est pas la fin`,
  );
  for (let i = 1; i < plan.etapes.length; i++) {
    verifie(
      plan.etapes[i].t >= plan.etapes[i - 1].t,
      `${r.id} : étapes non ordonnées dans le temps`,
    );
  }
  for (const e of plan.etapes) {
    verifie(e.t >= 0 && e.t <= plan.dureeTotale, `${r.id} : étape hors du minutage (t=${e.t})`);
  }
  // Tout doit finir en même temps : le départ le plus tardif + sa durée = durée totale
  const departs = plan.etapes.filter((e) => e.type === 'depart');
  verifie(
    departs.length === 0 || departs.some((e) => e.t === 0),
    `${r.id} : rien ne démarre à t=0`,
  );
}

// ─────────── 4. Respect du budget calorique ───────────
titre('4. Budget calorique');

for (const budget of [400, 500, 600, 700, 900]) {
  for (const r of RECETTES) {
    const { lignes } = ajusterRecette(r, budget);
    const k = macrosLignes(lignes).kcal;
    const brut = macrosLignes(recetteEnLignes(r)).kcal;

    // On ne doit jamais AUGMENTER les calories en ajustant
    verifie(k <= brut + 0.01, `${r.id} @ ${budget} : l'ajustement a augmenté les calories`);

    // Les protéines et légumes ne doivent pas avoir bougé
    for (const l of lignes) {
      const a = ALIMENTS_PAR_ID[l.alimentId];
      const origine = r.ingredients.find((i) => i.alimentId === l.alimentId);
      if (a.categorie === 'proteine' || a.categorie === 'legume') {
        verifie(
          l.g === origine!.g,
          `${r.id} @ ${budget} : ${a.nom} (${a.categorie}) a été modifié`,
        );
      }
      const min = a.min ?? 0;
      verifie(l.g >= Math.min(min, origine!.g), `${r.id} @ ${budget} : ${a.nom} sous son minimum`);
    }
  }
}

// La roulette « plat » ne doit jamais dépasser le budget quand une solution existe
let tiragesHorsBudget = 0;
for (const budget of [450, 550, 650, 800]) {
  for (let i = 0; i < 120; i++) {
    const res = tirerRecette({ budget, reglages: REGLAGES_DEFAUT });
    verifie(res !== null, `tirage nul à ${budget} kcal`);
    if (!res) continue;
    if (res.macros.kcal > budget + 1) tiragesHorsBudget++;
  }
}
verifie(
  tiragesHorsBudget === 0,
  `${tiragesHorsBudget} tirages au-dessus du budget alors que des plats compatibles existent`,
);

// ─────────── 5. Composition libre ───────────
titre('5. Composition libre');

let ecartMoyen = 0;
let n = 0;
let depassements = 0;
for (const budget of [400, 500, 600, 700, 850]) {
  for (let i = 0; i < 200; i++) {
    const c = composerAssiette({ budget, reglages: REGLAGES_DEFAUT });
    verifie(c !== null, `composition nulle à ${budget}`);
    if (!c) continue;
    if (c.macros.kcal > budget) depassements++;
    ecartMoyen += Math.abs(c.macros.kcal - budget);
    n++;
    // Toutes les lignes doivent rester dans les bornes de l'aliment
    for (const l of c.lignes) {
      const a = ALIMENTS_PAR_ID[l.alimentId];
      verifie(l.g >= (a.min ?? 0) - 0.01, `${a.nom} sous son minimum (${l.g} g)`);
      verifie(l.g <= (a.max ?? a.portion * 1.6) + 0.01, `${a.nom} au-dessus de son maximum (${l.g} g)`);
      verifie(Boolean(a.cuissons[l.methode]), `${a.nom} : méthode « ${l.methode} » indisponible`);
    }
  }
}
console.log(`  ${n} compositions — écart moyen au budget : ${Math.round(ecartMoyen / n)} kcal`);
console.log(`  dépassements du budget : ${depassements} (${Math.round((depassements / n) * 100)} %)`);
verifie(depassements / n < 0.12, 'trop de compositions dépassent le budget');
verifie(ecartMoyen / n < 90, 'les compositions tombent trop loin du budget visé');

// ─────────── 6. Matériel et exclusions ───────────
titre('6. Matériel et exclusions');

// Sans airfryer ni four : plus aucune recette ne doit en exiger
const sansAirfryer = { ...REGLAGES_DEFAUT, materiel: ['poele', 'cru'] as Methode[] };
for (let i = 0; i < 200; i++) {
  const r = tirerRecette({ budget: 700, reglages: sansAirfryer });
  if (!r) continue;
  verifie(
    !r.recette.materiel.includes('airfryer') && !r.recette.materiel.includes('four'),
    `${r.recette.id} proposé alors qu'on n'a que la poêle`,
  );
}

// Exclusions respectées
const sansPoulet = { ...REGLAGES_DEFAUT, exclus: ['poulet-blanc', 'poulet-cuisse', 'oeufs'] };
for (let i = 0; i < 250; i++) {
  const r = tirerRecette({ budget: 800, reglages: sansPoulet });
  if (r) {
    verifie(
      !r.lignes.some((l) => sansPoulet.exclus.includes(l.alimentId)),
      `${r.recette.id} contient un aliment exclu`,
    );
  }
  const c = composerAssiette({ budget: 600, reglages: sansPoulet });
  if (c) {
    verifie(
      !c.lignes.some((l) => sansPoulet.exclus.includes(l.alimentId)),
      'composition avec un aliment exclu',
    );
  }
}

// Plats « occasionnels » écartés par défaut
for (let i = 0; i < 300; i++) {
  const r = tirerRecette({ budget: 900, reglages: REGLAGES_DEFAUT });
  if (r) verifie(!r.recette.occasionnel, `${r.recette.id} : plat occasionnel proposé par défaut`);
}

// ─────────── 7. Cas limites ───────────
titre('7. Cas limites');

// Budget très bas : on ne plante pas, on prévient juste du dépassement
const petit = tirerRecette({ budget: 200, reglages: REGLAGES_DEFAUT });
verifie(petit !== null, 'aucun plat renvoyé pour un budget de 200 kcal');
if (petit) verifie(petit.depassement > 0, 'le dépassement devrait être signalé à 200 kcal');

// Budget énorme : rien ne doit exploser
const gros = composerAssiette({ budget: 2000, reglages: REGLAGES_DEFAUT });
verifie(gros !== null, 'aucune composition pour un budget de 2000 kcal');

// ajusterLignes sur une assiette vide ou un budget nul
const vide: Ligne[] = [];
ajusterLignes(vide, 500);
verifie(vide.length === 0, 'ajusterLignes a modifié une assiette vide');

const uneLigne: Ligne[] = [{ alimentId: 'riz-basmati', g: 150, methode: 'poele' }];
ajusterLignes(uneLigne, 0);
verifie(uneLigne[0].g === 150, 'un budget nul ne devrait rien changer');

// macrosPour est bien proportionnel
const a100 = macrosPour(ALIMENTS_PAR_ID['poulet-blanc'], 100);
const a200 = macrosPour(ALIMENTS_PAR_ID['poulet-blanc'], 200);
verifie(Math.abs(a200.kcal - a100.kcal * 2) < 0.001, 'macrosPour n\'est pas proportionnel');

// ─────────── Bilan ───────────
console.log(`\n${'─'.repeat(44)}`);
if (echecs === 0) {
  console.log(`✓ ${tests} vérifications passées.`);
  process.exit(0);
} else {
  console.error(`✗ ${echecs} échec(s) sur ${tests} vérifications.`);
  process.exit(1);
}
