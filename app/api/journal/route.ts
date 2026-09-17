import { NextResponse } from 'next/server';
import { BASE_CONFIGUREE, assurerSchema, sql } from '@/src/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false });
  const e = await req.json();
  try {
    await assurerSchema();
    await sql()`
      INSERT INTO journal (id, profil_id, date, repas, titre, kcal, p, g, l, detail)
      VALUES (${e.id}, ${e.profilId}, ${e.date}, ${e.repas}, ${e.titre},
              ${Math.round(e.kcal)}, ${e.p}, ${e.g}, ${e.l}, ${e.detail ?? null})
      ON CONFLICT (id) DO UPDATE SET
        titre = EXCLUDED.titre, kcal = EXCLUDED.kcal, p = EXCLUDED.p,
        g = EXCLUDED.g, l = EXCLUDED.l, detail = EXCLUDED.detail, repas = EXCLUDED.repas`;
    return NextResponse.json({ base: true, ok: true });
  } catch (err) {
    return NextResponse.json({ base: false, erreur: (err as Error).message }, { status: 200 });
  }
}

export async function DELETE(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false });
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ erreur: 'id manquant' }, { status: 400 });
  try {
    await assurerSchema();
    await sql()`DELETE FROM journal WHERE id = ${id}`;
    return NextResponse.json({ base: true, ok: true });
  } catch (err) {
    return NextResponse.json({ base: false, erreur: (err as Error).message }, { status: 200 });
  }
}

/** Historique : totaux par jour sur N jours, pour le graphe du journal. */
export async function GET(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false, jours: [] });
  const { searchParams } = new URL(req.url);
  const depuis = searchParams.get('depuis') ?? '';
  try {
    await assurerSchema();
    const rows = await sql()`
      SELECT date, profil_id, SUM(kcal)::int AS kcal
      FROM journal WHERE date >= ${depuis}
      GROUP BY date, profil_id ORDER BY date`;
    return NextResponse.json({
      base: true,
      jours: (rows as Record<string, unknown>[]).map((r) => ({
        date: String(r.date),
        profilId: String(r.profil_id),
        kcal: Number(r.kcal),
      })),
    });
  } catch (err) {
    return NextResponse.json({ base: false, jours: [], erreur: (err as Error).message });
  }
}
