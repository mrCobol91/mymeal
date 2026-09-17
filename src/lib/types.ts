// Types partagés de MyMeal

export type Methode = 'airfryer' | 'four' | 'poele' | 'cru';

export const METHODES: Record<Methode, { nom: string; court: string; emoji: string }> = {
  airfryer: { nom: 'Airfryer', court: 'airfryer', emoji: '🌀' },
  four: { nom: 'Four', court: 'four', emoji: '🔥' },
  poele: { nom: 'Poêle', court: 'poêle', emoji: '🍳' },
  cru: { nom: 'Sans cuisson', court: 'cru', emoji: '🥗' },
};

export type Categorie = 'proteine' | 'legume' | 'glucide' | 'sauce';

export const CATEGORIES: Record<Categorie, { nom: string; emoji: string }> = {
  proteine: { nom: 'Protéine', emoji: '🍗' },
  legume: { nom: 'Légume', emoji: '🥦' },
  glucide: { nom: 'Glucide', emoji: '🍚' },
  sauce: { nom: 'Sauce', emoji: '🫙' },
};

/** Instruction de cuisson pour une méthode donnée. */
export interface Cuisson {
  /** Température en °C (absent pour la poêle et le cru) */
  tempC?: number;
  /** Durée totale en minutes */
  min: number;
  /** Retourner / secouer à la minute X */
  retourner?: number;
  /** Astuce courte affichée dans la fiche */
  astuce: string;
}

export interface Aliment {
  id: string;
  nom: string;
  /** Nom en darija quand il existe */
  darija?: string;
  emoji: string;
  categorie: Categorie;
  /** Valeurs pour 100 g — « cuit » pour les glucides, « cru » pour le reste */
  kcal: number;
  p: number; // protéines (g)
  g: number; // glucides (g)
  l: number; // lipides (g)
  /** Référence de la valeur : crue ou cuite */
  base: 'cru' | 'cuit';
  /** Portion par défaut en grammes, pour UNE personne */
  portion: number;
  /** Portion minimale / maximale quand l'app ajuste pour tenir le budget */
  min?: number;
  max?: number;
  cuissons: Partial<Record<Methode, Cuisson>>;
  tags: string[];
  /** true = à garder occasionnel (gras / calorique) */
  occasionnel?: boolean;
}

export interface Ingredient {
  alimentId: string;
  /** grammes pour UNE personne */
  g: number;
  /** méthode imposée par la recette (sinon on prend la 1re dispo) */
  methode?: Methode;
  /** note libre : « émincé », « en cubes »… */
  note?: string;
}

export interface Recette {
  id: string;
  nom: string;
  darija?: string;
  emoji: string;
  /** 'poke' | 'tacos' | 'tagine' | 'bowl' | 'grill' | 'salade' */
  famille: string;
  description: string;
  materiel: Methode[];
  prepMin: number;
  ingredients: Ingredient[];
  etapes: string[];
  tags: string[];
  occasionnel?: boolean;
}

export interface Macros {
  kcal: number;
  p: number;
  g: number;
  l: number;
}

export interface Profil {
  id: string;
  nom: string;
  emoji: string;
  /** plafond calorique quotidien */
  objectifJour: number;
  /** plafond par repas (0 = pas de limite par repas) */
  objectifRepas: number;
  couleur: string;
}

export interface EntreeJournal {
  id: string;
  profilId: string;
  /** YYYY-MM-DD */
  date: string;
  repas: 'petit-dej' | 'dejeuner' | 'diner' | 'collation';
  titre: string;
  kcal: number;
  p: number;
  g: number;
  l: number;
  /** JSON de la composition, pour pouvoir la rejouer */
  detail?: string;
  creeLe?: string;
}

export interface Reglages {
  materiel: Methode[];
  exclus: string[];
  /** autorise les plats marqués « occasionnel » dans la roulette */
  autoriserOccasionnel: boolean;
  /** familles autorisées dans la roulette */
  familles: string[];
}

export const REGLAGES_DEFAUT: Reglages = {
  materiel: ['airfryer', 'four', 'poele', 'cru'],
  exclus: [],
  autoriserOccasionnel: false,
  familles: [],
};
