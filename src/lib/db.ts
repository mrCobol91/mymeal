import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import type { Profil, Reglages } from './types';
import { REGLAGES_DEFAUT } from './types';

/**
 * Connexion Neon.
 * Vercel injecte DATABASE_URL quand on ajoute Neon depuis l'onglet Storage.
 * Si aucune variable n'est présente, l'app bascule automatiquement en mode local
 * (localStorage) : elle reste 100 % utilisable, juste sans synchro entre téléphones.
 */
const URL_BASE =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.NEON_DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  '';

export const BASE_CONFIGUREE = Boolean(URL_BASE);

let _sql: NeonQueryFunction<false, false> | null = null;

export function sql(): NeonQueryFunction<false, false> {
  if (!BASE_CONFIGUREE) throw new Error('Base non configurée');
  if (!_sql) _sql = neon(URL_BASE);
  return _sql;
}

export const PROFILS_DEFAUT: Profil[] = [
  { id: 'p1', nom: 'Moi', emoji: '🧔', objectifJour: 2000, objectifRepas: 700, couleur: '#B85C33' },
  { id: 'p2', nom: 'Elle', emoji: '👩', objectifJour: 1600, objectifRepas: 550, couleur: '#2E8B7A' },
];

let schemaPret = false;

/** Crée les tables si besoin. Idempotent, appelé au premier accès. */
export async function assurerSchema(): Promise<void> {
  if (schemaPret || !BASE_CONFIGUREE) return;
  const q = sql();

  await q`
    CREATE TABLE IF NOT EXISTS profils (
      id             TEXT PRIMARY KEY,
      nom            TEXT NOT NULL,
      emoji          TEXT NOT NULL DEFAULT '🙂',
      objectif_jour  INTEGER NOT NULL DEFAULT 2000,
      objectif_repas INTEGER NOT NULL DEFAULT 700,
      couleur        TEXT NOT NULL DEFAULT '#B85C33',
      ordre          INTEGER NOT NULL DEFAULT 0
    )`;

  await q`
    CREATE TABLE IF NOT EXISTS journal (
      id        TEXT PRIMARY KEY,
      profil_id TEXT NOT NULL,
      date      TEXT NOT NULL,
      repas     TEXT NOT NULL,
      titre     TEXT NOT NULL,
      kcal      INTEGER NOT NULL DEFAULT 0,
      p         REAL NOT NULL DEFAULT 0,
      g         REAL NOT NULL DEFAULT 0,
      l         REAL NOT NULL DEFAULT 0,
      detail    TEXT,
      cree_le   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;

  await q`CREATE INDEX IF NOT EXISTS journal_date_idx ON journal (date, profil_id)`;

  await q`
    CREATE TABLE IF NOT EXISTS reglages (
      id   TEXT PRIMARY KEY,
      data JSONB NOT NULL
    )`;

  await q`
    CREATE TABLE IF NOT EXISTS favoris (
      id         TEXT PRIMARY KEY,
      titre      TEXT NOT NULL,
      recette_id TEXT,
      kcal       INTEGER NOT NULL DEFAULT 0,
      detail     TEXT,
      cree_le    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;

  // Profils de départ au tout premier lancement
  const existants = await q`SELECT COUNT(*)::int AS n FROM profils`;
  if ((existants[0] as { n: number }).n === 0) {
    let ordre = 0;
    for (const p of PROFILS_DEFAUT) {
      await q`
        INSERT INTO profils (id, nom, emoji, objectif_jour, objectif_repas, couleur, ordre)
        VALUES (${p.id}, ${p.nom}, ${p.emoji}, ${p.objectifJour}, ${p.objectifRepas}, ${p.couleur}, ${ordre++})
        ON CONFLICT (id) DO NOTHING`;
    }
  }

  schemaPret = true;
}

export async function lireProfils(): Promise<Profil[]> {
  await assurerSchema();
  const rows = await sql()`SELECT * FROM profils ORDER BY ordre, id`;
  return (rows as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    nom: String(r.nom),
    emoji: String(r.emoji),
    objectifJour: Number(r.objectif_jour),
    objectifRepas: Number(r.objectif_repas),
    couleur: String(r.couleur),
  }));
}

export async function ecrireProfils(profils: Profil[]): Promise<void> {
  await assurerSchema();
  const q = sql();
  const ids = profils.map((p) => p.id);
  if (ids.length) {
    await q`DELETE FROM profils WHERE NOT (id = ANY(${ids}))`;
  }
  let ordre = 0;
  for (const p of profils) {
    await q`
      INSERT INTO profils (id, nom, emoji, objectif_jour, objectif_repas, couleur, ordre)
      VALUES (${p.id}, ${p.nom}, ${p.emoji}, ${p.objectifJour}, ${p.objectifRepas}, ${p.couleur}, ${ordre++})
      ON CONFLICT (id) DO UPDATE SET
        nom = EXCLUDED.nom,
        emoji = EXCLUDED.emoji,
        objectif_jour = EXCLUDED.objectif_jour,
        objectif_repas = EXCLUDED.objectif_repas,
        couleur = EXCLUDED.couleur,
        ordre = EXCLUDED.ordre`;
  }
}

export async function lireReglages(): Promise<Reglages> {
  await assurerSchema();
  const rows = await sql()`SELECT data FROM reglages WHERE id = 'global'`;
  if (!rows.length) return { ...REGLAGES_DEFAUT };
  return { ...REGLAGES_DEFAUT, ...((rows[0] as { data: Reglages }).data ?? {}) };
}

export async function ecrireReglages(r: Reglages): Promise<void> {
  await assurerSchema();
  await sql()`
    INSERT INTO reglages (id, data) VALUES ('global', ${JSON.stringify(r)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
}
