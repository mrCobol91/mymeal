import { NextResponse } from 'next/server';
import { BASE_CONFIGUREE, assurerSchema, lireProfils, lireReglages, sql, PROFILS_DEFAUT } from '@/src/lib/db';
import { REGLAGES_DEFAUT } from '@/src/lib/types';

export const dynamic = 'force-dynamic';

/** État complet de l'app pour une date donnée. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') ?? '';

  if (!BASE_CONFIGUREE) {
    return NextResponse.json({
      base: false,
      message: 'Base non configurée — mode local (les données restent sur cet appareil).',
      profils: PROFILS_DEFAUT,
      reglages: REGLAGES_DEFAUT,
      journal: [],
      favoris: [],
    });
  }

  try {
    await assurerSchema();
    const q = sql();
    const [profils, reglages, journal, favoris] = await Promise.all([
      lireProfils(),
      lireReglages(),
      q`SELECT * FROM journal WHERE date = ${date} ORDER BY cree_le`,
      q`SELECT * FROM favoris ORDER BY cree_le DESC LIMIT 60`,
    ]);

    return NextResponse.json({
      base: true,
      profils,
      reglages,
      journal: (journal as Record<string, unknown>[]).map((r) => ({
        id: String(r.id),
        profilId: String(r.profil_id),
        date: String(r.date),
        repas: String(r.repas),
        titre: String(r.titre),
        kcal: Number(r.kcal),
        p: Number(r.p),
        g: Number(r.g),
        l: Number(r.l),
        detail: r.detail ? String(r.detail) : undefined,
      })),
      favoris: (favoris as Record<string, unknown>[]).map((r) => ({
        id: String(r.id),
        titre: String(r.titre),
        recetteId: r.recette_id ? String(r.recette_id) : undefined,
        kcal: Number(r.kcal),
        detail: r.detail ? String(r.detail) : undefined,
      })),
    });
  } catch (e) {
    return NextResponse.json(
      {
        base: false,
        message: `Base injoignable : ${(e as Error).message}. Mode local activé.`,
        profils: PROFILS_DEFAUT,
        reglages: REGLAGES_DEFAUT,
        journal: [],
        favoris: [],
      },
      { status: 200 },
    );
  }
}
