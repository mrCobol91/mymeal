'use client';

import { useState } from 'react';
import { Roulette } from '@/src/components/Roulette';
import { Composer } from '@/src/components/Composer';
import { Journal } from '@/src/components/Journal';
import { Reglages } from '@/src/components/Reglages';
import { useApp } from '@/src/lib/store';

type Onglet = 'roulette' | 'composer' | 'journal' | 'reglages';

const ONGLETS: { cle: Onglet; nom: string; emoji: string }[] = [
  { cle: 'roulette', nom: 'Roulette', emoji: '🎰' },
  { cle: 'composer', nom: 'Composer', emoji: '🥗' },
  { cle: 'journal', nom: 'Journal', emoji: '📓' },
  { cle: 'reglages', nom: 'Réglages', emoji: '⚙️' },
];

export default function Page() {
  const [onglet, setOnglet] = useState<Onglet>('roulette');
  const app = useApp();

  if (!app.pret) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="animate-shimmer text-4xl">🍲</div>
      </div>
    );
  }

  const profil = app.profils.find((p) => p.id === app.profilActif) ?? app.profils[0];

  return (
    <div className="relative mx-auto min-h-dvh max-w-[520px]">
      {/* En-tête */}
      <header
        className="sticky top-0 z-30 backdrop-blur-xl"
        style={{
          background: 'color-mix(in srgb, var(--fond) 82%, transparent)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          borderBottom: '1px solid var(--bord)',
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h1 className="text-[17px] font-bold leading-tight">
              Qu'est-ce qu'on mange&nbsp;?
            </h1>
            <p className="text-[11.5px]" style={{ color: 'var(--doux)' }}>
              {onglet === 'roulette' && 'Laisse le hasard décider, dans tes calories'}
              {onglet === 'composer' && 'Construis ton assiette, gramme par gramme'}
              {onglet === 'journal' && 'Ce que vous avez mangé'}
              {onglet === 'reglages' && 'Objectifs, matériel et exclusions'}
            </p>
          </div>

          {/* Bascule de profil */}
          <div className="flex shrink-0 gap-1 rounded-xl p-1" style={{ background: 'var(--carte)', border: '1px solid var(--bord)' }}>
            {app.profils.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => app.setProfilActif(p.id)}
                className="grid h-8 w-8 place-items-center rounded-lg text-base transition"
                style={{
                  background: app.profilActif === p.id ? p.couleur : 'transparent',
                  opacity: app.profilActif === p.id ? 1 : 0.45,
                }}
                aria-label={`Profil ${p.nom}`}
                title={p.nom}
              >
                {p.emoji}
              </button>
            ))}
          </div>
        </div>

        {!app.base && (
          <div
            className="px-4 pb-2 text-[11px] leading-snug"
            style={{ color: 'var(--doux)' }}
          >
            📱 Mode local — les données restent sur cet appareil. Ajoute une base Neon sur Vercel pour
            synchroniser vos deux téléphones.
          </div>
        )}
      </header>

      <main className="pt-4" style={{ paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}>
        {onglet === 'roulette' && <Roulette key={profil?.id} />}
        {onglet === 'composer' && <Composer key={profil?.id} />}
        {onglet === 'journal' && <Journal />}
        {onglet === 'reglages' && <Reglages />}
      </main>

      {/* Barre d'onglets */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[520px] backdrop-blur-xl"
        style={{
          background: 'color-mix(in srgb, var(--carte) 88%, transparent)',
          borderTop: '1px solid var(--bord)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="flex">
          {ONGLETS.map((o) => {
            const actif = onglet === o.cle;
            return (
              <button
                key={o.cle}
                type="button"
                onClick={() => setOnglet(o.cle)}
                className="flex flex-1 flex-col items-center gap-0.5 py-2.5"
                style={{ color: actif ? 'var(--accent)' : 'var(--doux)' }}
              >
                <span className="text-[19px]" style={{ transform: actif ? 'scale(1.1)' : 'none', transition: 'transform .15s' }}>
                  {o.emoji}
                </span>
                <span className="text-[10.5px] font-bold">{o.nom}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
