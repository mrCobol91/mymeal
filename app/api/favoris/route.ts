import { NextResponse } from 'next/server';
import { BASE_CONFIGUREE, assurerSchema, sql } from '@/src/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false });
  const f = await req.json();
  try {
    await assurerSchema();
    await sql()`
      INSERT INTO favoris (id, titre, recette_id, kcal, detail)
      VALUES (${f.id}, ${f.titre}, ${f.recetteId ?? null}, ${Math.round(f.kcal)}, ${f.detail ?? null})
      ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, kcal = EXCLUDED.kcal, detail = EXCLUDED.detail`;
    return NextResponse.json({ base: true, ok: true });
  } catch (err) {
    return NextResponse.json({ base: false, erreur: (err as Error).message });
  }
}

export async function DELETE(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false });
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ erreur: 'id manquant' }, { status: 400 });
  try {
    await assurerSchema();
    await sql()`DELETE FROM favoris WHERE id = ${id}`;
    return NextResponse.json({ base: true, ok: true });
  } catch (err) {
    return NextResponse.json({ base: false, erreur: (err as Error).message });
  }
}
