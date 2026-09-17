import { NextResponse } from 'next/server';
import { BASE_CONFIGUREE, ecrireReglages } from '@/src/lib/db';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request) {
  if (!BASE_CONFIGUREE) return NextResponse.json({ base: false });
  try {
    await ecrireReglages(await req.json());
    return NextResponse.json({ base: true, ok: true });
  } catch (err) {
    return NextResponse.json({ base: false, erreur: (err as Error).message });
  }
}
