import { ALIMENTS, ALIMENTS_PAR_ID, aliment } from './aliments';
import { RECETTES, RECETTES_PAR_ID } from './recettes';
import type {
  Aliment, Categorie, Cuisson, Ingredient, Macros, Methode, Recette, Reglages,
} from './types';

// ───────────────────────── Calculs nutritionnels ─────────────────────────

export const MACROS_ZERO: Macros = { kcal: 0, p: 0, g: 0, l: 0 };

/** Macros d'un aliment pour un poids donné en grammes. */
export function macrosPour(a: Aliment, grammes: number): Macros {
  const k = grammes / 100;
  return {
    kcal: a.kcal * k,
    p: a.p * k,
    g: a.g * k,
    l: a.l * k,
  };
}

export function additionner(...liste: Macros[]): Macros {
  return liste.reduce(
    (acc, m) => ({ kcal: acc.kcal + m.kcal, p: acc.p + m.p, g: acc.g + m.g, l: acc.l + m.l }),
    { ...MACROS_ZERO },
  );
}

export function arrondirMacros(m: Macros): Macros {
  return {
    kcal: Math.round(m.kcal),
    p: Math.round(m.p * 10) / 10,
    g: Math.round(m.g * 10) / 10,
    l: Math.round(m.l * 10) / 10,
  };
}

/** Une ligne d'assiette : un aliment, un poids, une méthode de cuisson. */
export interface Ligne {
  alimentId: string;
  g: number;
  methode: Methode;
  note?: string;
}

export function macrosLignes(lignes: Ligne[]): Macros {
  return additionner(...lignes.map((l) => macrosPour(aliment(l.alimentId), l.g)));
}

/** Méthode de cuisson effective : celle demandée si dispo, sinon la première de l'aliment. */
export function methodeEffective(a: Aliment, souhaitee?: Methode, materiel?: Methode[]): Methode {
  const dispos = Object.keys(a.cuissons) as Methode[];
  if (souhaitee && dispos.includes(souhaitee) && (!materiel || materiel.includes(souhaitee))) {
    return souhaitee;
  }
  if (materiel) {
    const ok = dispos.find((m) => materiel.includes(m));
    if (ok) return ok;
  }
  return dispos[0] ?? 'cru';
}

export function recetteEnLignes(r: Recette): Ligne[] {
  return r.ingredients.map((i: Ingredient) => ({
    alimentId: i.alimentId,
    g: i.g,
    methode: methodeEffective(aliment(i.alimentId), i.methode),
    note: i.note,
  }));
}

export function macrosRecette(r: Recette): Macros {
  return macrosLignes(recetteEnLignes(r));
}

// ───────────────────────── Plan de cuisson ─────────────────────────

export interface EtapeCuisson {
  /** minute à laquelle l'action a lieu, 0 = maintenant */
  t: number;
  texte: string;
  emoji: string;
  methode: Methode;
  type: 'depart' | 'retourner' | 'fin' | 'prep';
}

export interface PlanCuisson {
  dureeTotale: number;
  etapes: EtapeCuisson[];
  /** cuissons regroupées par méthode, pour l'affichage en fiches */
  fiches: { methode: Methode; items: { nom: string; emoji: string; g: number; cuisson: Cuisson }[] }[];
}

/**
 * Construit un plan de cuisson où tout finit en même temps :
 * ce qui est long démarre en premier, le reste est ajouté en cours de route.
 */
export function planifierCuisson(lignes: Ligne[]): PlanCuisson {
  type Item = { a: Aliment; g: number; methode: Methode; cuisson: Cuisson };
  const items: Item[] = [];

  for (const l of lignes) {
    const a = ALIMENTS_PAR_ID[l.alimentId];
    if (!a) continue;
    const cuisson = a.cuissons[l.methode] ?? a.cuissons.cru;
    if (!cuisson) continue;
    items.push({ a, g: l.g, methode: l.methode, cuisson });
  }

  const cuits = items.filter((i) => i.methode !== 'cru' && i.cuisson.min > 0);
  const crus = items.filter((i) => i.methode === 'cru' || i.cuisson.min === 0);

  const dureeTotale = cuits.reduce((m, i) => Math.max(m, i.cuisson.min), 0);
  const etapes: EtapeCuisson[] = [];

  for (const i of cuits) {
    const depart = Math.round(dureeTotale - i.cuisson.min);
    const temp = i.cuisson.tempC ? ` à ${i.cuisson.tempC} °C` : '';
    const verbe = i.methode === 'airfryer' ? 'Lance' : i.methode === 'four' ? 'Enfourne' : 'Mets à cuire';
    etapes.push({
      t: depart,
      texte: `${verbe} ${i.a.nom.toLowerCase()} (${Math.round(i.g)} g)${temp} — ${i.cuisson.min} min`,
      emoji: i.a.emoji,
      methode: i.methode,
      type: 'depart',
    });
    if (i.cuisson.retourner) {
      const mot = i.methode === 'airfryer' ? 'Secoue le panier' : 'Retourne';
      etapes.push({
        t: Math.round(depart + i.cuisson.retourner),
        texte: `${mot} : ${i.a.nom.toLowerCase()}`,
        emoji: '🔄',
        methode: i.methode,
        type: 'retourner',
      });
    }
  }

  if (crus.length) {
    const noms = crus.map((c) => c.a.nom.toLowerCase()).join(', ');
    etapes.push({
      t: Math.max(0, dureeTotale - 8),
      texte: `Pendant ce temps, prépare à froid : ${noms}`,
      emoji: '🔪',
      methode: 'cru',
      type: 'prep',
    });
  }

  etapes.push({
    t: dureeTotale,
    texte: 'Tout est prêt en même temps. Dresse et pèse si tu veux être précis.',
    emoji: '✅',
    methode: 'cru',
    type: 'fin',
  });

  etapes.sort((a, b) => a.t - b.t || (a.type === 'depart' ? -1 : 1));

  const parMethode = new Map<Methode, { nom: string; emoji: string; g: number; cuisson: Cuisson }[]>();
  for (const i of items) {
    if (!parMethode.has(i.methode)) parMethode.set(i.methode, []);
    parMethode.get(i.methode)!.push({ nom: i.a.nom, emoji: i.a.emoji, g: Math.round(i.g), cuisson: i.cuisson });
  }

  const ordre: Methode[] = ['airfryer', 'four', 'poele', 'cru'];
  const fiches = ordre
    .filter((m) => parMethode.has(m))
    .map((m) => ({ methode: m, items: parMethode.get(m)! }));

  return { dureeTotale, etapes, fiches };
}

// ───────────────────────── Roulette russe ─────────────────────────

export interface OptionsRoulette {
  /** calories restantes pour ce repas */
  budget: number;
  reglages: Reglages;
  /** ids de recettes à éviter (déjà tirées récemment) */
  recents?: string[];
  /** famille imposée (mode « je veux un tacos ») */
  famille?: string;
  rng?: () => number;
}

export interface ResultatRecette {
  type: 'recette';
  recette: Recette;
  lignes: Ligne[];
  macros: Macros;
  plan: PlanCuisson;
  /** true si on a réduit les portions de glucides pour tenir le budget */
  ajuste: boolean;
  /** dépassement du budget en kcal (0 si ça rentre) */
  depassement: number;
}

function alea(rng?: () => number) {
  return rng ? rng() : Math.random();
}

function piocher<T>(liste: T[], rng?: () => number): T {
  return liste[Math.floor(alea(rng) * liste.length)];
}

/** Est-ce que le matériel dispo permet de faire la recette ? */
function materielOk(r: Recette, materiel: Methode[]): boolean {
  return r.materiel.every((m) => m === 'cru' || materiel.includes(m));
}

function contientExclu(r: Recette, exclus: string[]): boolean {
  return r.ingredients.some((i) => exclus.includes(i.alimentId));
}

/**
 * Réduit les glucides (puis les sauces grasses) d'une recette pour tenir dans le budget.
 * Les protéines et les légumes ne bougent pas : c'est ce qui rassasie.
 */
export function ajusterRecette(r: Recette, budget: number): { lignes: Ligne[]; ajuste: boolean } {
  const lignes = recetteEnLignes(r);
  let total = macrosLignes(lignes).kcal;
  if (total <= budget || budget <= 0) return { lignes, ajuste: false };

  let ajuste = false;

  // 1) On rogne les glucides, sans jamais descendre sous 55 % de la quantité
  //    prévue : au-delà, ce n'est plus le plat (surtout quand la légumineuse
  //    est aussi la source de protéines, comme dans la loubia).
  for (const l of lignes) {
    if (total <= budget) break;
    const a = aliment(l.alimentId);
    if (a.categorie !== 'glucide') continue;
    const min = Math.max(a.min ?? 0, Math.round(l.g * 0.55));
    const kcalParG = a.kcal / 100;
    const aRetirer = (total - budget) / kcalParG;
    const nouveauG = Math.max(min, Math.floor((l.g - aRetirer) / 5) * 5);
    if (nouveauG < l.g) {
      total -= (l.g - nouveauG) * kcalParG;
      l.g = nouveauG;
      ajuste = true;
    }
  }

  // 2) Puis les sauces les plus grasses (huile, tahini, fromage…)
  const sauces = lignes
    .filter((l) => aliment(l.alimentId).categorie === 'sauce')
    .sort((x, y) => aliment(y.alimentId).kcal - aliment(x.alimentId).kcal);
  for (const l of sauces) {
    if (total <= budget) break;
    const a = aliment(l.alimentId);
    const min = a.min ?? 0;
    const kcalParG = a.kcal / 100;
    const aRetirer = (total - budget) / kcalParG;
    const nouveauG = Math.max(min, Math.floor(l.g - aRetirer));
    if (nouveauG < l.g) {
      total -= (l.g - nouveauG) * kcalParG;
      l.g = nouveauG;
      ajuste = true;
    }
  }

  return { lignes, ajuste };
}

/** Tire une recette au sort en respectant budget, matériel et exclusions. */
export function tirerRecette(o: OptionsRoulette): ResultatRecette | null {
  const { budget, reglages, recents = [], famille, rng } = o;

  let pool = RECETTES.filter((r) => {
    if (!materielOk(r, reglages.materiel)) return false;
    if (contientExclu(r, reglages.exclus)) return false;
    if (r.occasionnel && !reglages.autoriserOccasionnel) return false;
    if (famille && r.famille !== famille) return false;
    if (reglages.familles.length && !reglages.familles.includes(r.famille)) return false;
    return true;
  });

  if (!pool.length) return null;

  // On privilégie ce qui rentre dans le budget (quitte à réduire les glucides)
  const budgetOk = pool.filter((r) => {
    const { lignes } = ajusterRecette(r, budget);
    return macrosLignes(lignes).kcal <= budget + 1;
  });
  if (budgetOk.length) pool = budgetOk;

  // On évite de re-tirer ce qu'on vient de manger
  const frais = pool.filter((r) => !recents.includes(r.id));
  if (frais.length >= 3) pool = frais;

  const recette = piocher(pool, rng);
  const { lignes, ajuste } = ajusterRecette(recette, budget);
  const macros = macrosLignes(lignes);

  return {
    type: 'recette',
    recette,
    lignes,
    macros,
    plan: planifierCuisson(lignes),
    ajuste,
    depassement: Math.max(0, Math.round(macros.kcal - budget)),
  };
}

// ───────────────────── Roulette « composition » ─────────────────────

export interface ResultatCompo {
  type: 'compo';
  titre: string;
  lignes: Ligne[];
  macros: Macros;
  plan: PlanCuisson;
  depassement: number;
}

function alimentsDispo(cat: Categorie, reglages: Reglages): Aliment[] {
  return ALIMENTS.filter((a) => {
    if (a.categorie !== cat) return false;
    if (reglages.exclus.includes(a.id)) return false;
    if (a.occasionnel && !reglages.autoriserOccasionnel) return false;
    const methodes = Object.keys(a.cuissons) as Methode[];
    return methodes.some((m) => m === 'cru' || reglages.materiel.includes(m));
  });
}

/** Un tirage de composition, avant arbitrage. */
function tenterCompo(o: OptionsRoulette): { lignes: Ligne[]; titre: string } | null {
  const { budget, reglages, rng } = o;

  const proteines = alimentsDispo('proteine', reglages);
  const legumes = alimentsDispo('legume', reglages);
  const glucides = alimentsDispo('glucide', reglages);
  const sauces = alimentsDispo('sauce', reglages);
  if (!proteines.length || !legumes.length) return null;

  const prot = piocher(proteines, rng);
  const leg1 = piocher(legumes, rng);
  const autresLegumes = legumes.filter((l) => l.id !== leg1.id);
  const leg2 = autresLegumes.length && alea(rng) > 0.35 ? piocher(autresLegumes, rng) : null;
  // Sous 350 kcal, on laisse tomber le glucide : il n'y a plus la place.
  const glu = glucides.length && budget > 350 ? piocher(glucides, rng) : null;
  const sauce = sauces.length ? piocher(sauces, rng) : null;

  const lignes: Ligne[] = [];
  const push = (a: Aliment, g: number) => {
    lignes.push({ alimentId: a.id, g, methode: methodeEffective(a, undefined, reglages.materiel) });
  };

  push(prot, prot.portion);
  push(leg1, leg1.portion);
  if (leg2) push(leg2, Math.round(leg2.portion * 0.6));
  if (glu) push(glu, glu.portion);
  if (sauce) push(sauce, sauce.portion);

  ajusterLignes(lignes, budget);

  const noms = [prot.nom, leg1.nom, leg2?.nom, glu?.nom].filter(Boolean) as string[];
  return { lignes, titre: noms.join(' · ') };
}

/**
 * Compose une assiette au hasard (protéine + légumes + glucide + sauce)
 * puis ajuste les grammages pour coller au budget calorique.
 * Si le tirage ne rentre pas (protéine trop grasse pour un petit budget par exemple),
 * on retente : c'est une roulette, autant qu'elle propose quelque chose de mangeable.
 */
export function composerAssiette(o: OptionsRoulette): ResultatCompo | null {
  const { budget } = o;
  let meilleur: { lignes: Ligne[]; titre: string; kcal: number } | null = null;

  for (let essai = 0; essai < 12; essai++) {
    const t = tenterCompo(o);
    if (!t) return null;
    const k = macrosLignes(t.lignes).kcal;
    if (k <= budget) {
      meilleur = { ...t, kcal: k };
      break;
    }
    if (!meilleur || k < meilleur.kcal) meilleur = { ...t, kcal: k };
  }

  if (!meilleur) return null;
  const macros = macrosLignes(meilleur.lignes);

  return {
    type: 'compo',
    titre: meilleur.titre,
    lignes: meilleur.lignes,
    macros,
    plan: planifierCuisson(meilleur.lignes),
    depassement: Math.max(0, Math.round(macros.kcal - budget)),
  };
}

/**
 * Ajuste les grammages d'une assiette pour viser le budget.
 * Ordre de réduction : glucide → sauce grasse → protéine → légume.
 * Ordre d'augmentation : glucide → protéine → légume.
 * Les arrondis se font toujours vers le bas, pour ne jamais repasser au-dessus
 * du budget par un simple arrondi.
 */
export function ajusterLignes(lignes: Ligne[], budget: number): void {
  if (budget <= 0) return;
  const kcal = () => macrosLignes(lignes).kcal;

  const parCat = (c: Categorie) =>
    lignes.filter((l) => aliment(l.alimentId).categorie === c);

  const regler = (l: Ligne, cible: number) => {
    const a = aliment(l.alimentId);
    const min = a.min ?? Math.round(a.portion * 0.5);
    const max = a.max ?? Math.round(a.portion * 1.6);
    const pas = a.categorie === 'sauce' ? 1 : 5;
    const g = Math.max(min, Math.min(max, Math.floor(cible / pas) * pas));
    l.g = g;
  };

  // Réduction
  const ordreBaisse: Categorie[] = ['glucide', 'sauce', 'proteine', 'legume'];
  for (const cat of ordreBaisse) {
    if (kcal() <= budget) break;
    const cibles = parCat(cat).sort(
      (x, y) => aliment(y.alimentId).kcal - aliment(x.alimentId).kcal,
    );
    for (const l of cibles) {
      if (kcal() <= budget) break;
      const a = aliment(l.alimentId);
      const exces = kcal() - budget;
      regler(l, l.g - (exces / a.kcal) * 100);
    }
  }

  // Augmentation si on est franchement en dessous (> 12 % d'écart)
  const ordreHausse: Categorie[] = ['glucide', 'proteine', 'legume'];
  for (const cat of ordreHausse) {
    if (kcal() >= budget * 0.88) break;
    for (const l of parCat(cat)) {
      if (kcal() >= budget * 0.88) break;
      const a = aliment(l.alimentId);
      const manque = budget - kcal();
      regler(l, l.g + (manque / a.kcal) * 100);
    }
  }
}

// ───────────────────────── Divers ─────────────────────────

export function aujourdhui(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function libelleRepas(r: string): string {
  return (
    { 'petit-dej': 'Petit-déj', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation' } as Record<string, string>
  )[r] ?? r;
}

export function repasParDefaut(): 'petit-dej' | 'dejeuner' | 'diner' | 'collation' {
  const h = new Date().getHours();
  if (h < 11) return 'petit-dej';
  if (h < 16) return 'dejeuner';
  if (h < 22) return 'diner';
  return 'collation';
}

export { ALIMENTS, ALIMENTS_PAR_ID, RECETTES, RECETTES_PAR_ID, aliment };
