'use client';

import { useMemo, useState } from 'react';
import { BarreMacros } from './Anneau';
import {
  ALIMENTS_PAR_ID, aliment, arrondirMacros, macrosLignes, macrosPour, planifierCuisson,
  type Ligne,
} from '@/src/lib/moteur';
import { METHODES, type Methode, type Recette } from '@/src/lib/types';

export interface Resultat {
  titre: string;
  darija?: string;
  emoji: string;
  description?: string;
  famille?: string;
  recette?: Recette;
  lignes: Ligne[];
  depassement: number;
  ajuste?: boolean;
}

function Compteur({
  g, onChange, pas = 5,
}: { g: number; onChange: (v: number) => void; pas?: number }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Moins"
        onClick={() => onChange(Math.max(0, g - pas))}
        className="grid h-7 w-7 place-items-center rounded-lg text-sm font-bold"
        style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
      >
        −
      </button>
      <span className="w-[52px] text-center text-sm font-bold tabular-nums">{Math.round(g)} g</span>
      <button
        type="button"
        aria-label="Plus"
        onClick={() => onChange(g + pas)}
        className="grid h-7 w-7 place-items-center rounded-lg text-sm font-bold"
        style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
      >
        +
      </button>
    </div>
  );
}

export function FicheResultat({
  resultat,
  budget,
  couverts,
  onCouverts,
  onManger,
  onRelancer,
  onFavori,
  estFavori,
  onChangerLignes,
}: {
  resultat: Resultat;
  budget: number;
  couverts: number;
  onCouverts: (n: number) => void;
  onManger: (lignes: Ligne[], kcal: number) => void;
  onRelancer?: () => void;
  onFavori?: () => void;
  estFavori?: boolean;
  onChangerLignes?: (l: Ligne[]) => void;
}) {
  const [ongletEtapes, setOngletEtapes] = useState<'plan' | 'fiches' | 'recette'>('plan');
  const lignes = resultat.lignes;

  const macros = useMemo(() => arrondirMacros(macrosLignes(lignes)), [lignes]);
  const plan = useMemo(() => planifierCuisson(lignes), [lignes]);
  const ecart = macros.kcal - budget;

  const changerG = (i: number, v: number) => {
    if (!onChangerLignes) return;
    const suite = lignes.map((l, k) => (k === i ? { ...l, g: v } : l));
    onChangerLignes(suite);
  };

  return (
    <div className="carte entree overflow-hidden">
      {/* En-tête */}
      <div className="px-5 pt-5">
        <div className="flex items-start gap-3">
          <span className="text-4xl leading-none">{resultat.emoji}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[19px] font-bold leading-tight">{resultat.titre}</h2>
            {resultat.darija && (
              <p className="mt-0.5 text-[13px] italic" style={{ color: 'var(--doux)' }}>
                {resultat.darija}
              </p>
            )}
          </div>
          {onFavori && (
            <button
              type="button"
              onClick={onFavori}
              aria-label="Mettre en favori"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg"
              style={{
                background: estFavori ? 'var(--accent-doux)' : 'transparent',
                border: '1px solid var(--bord)',
              }}
            >
              {estFavori ? '♥' : '♡'}
            </button>
          )}
        </div>

        {resultat.description && (
          <p className="mt-2.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--doux)' }}>
            {resultat.description}
          </p>
        )}

        {/* Calories */}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-[38px] font-bold leading-none tabular-nums"
                style={{ color: ecart > 0 ? 'var(--rouge)' : 'var(--texte)' }}
              >
                {macros.kcal}
              </span>
              <span className="text-sm font-semibold" style={{ color: 'var(--doux)' }}>
                kcal / personne
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold" style={{ color: ecart > 0 ? 'var(--rouge)' : 'var(--vert)' }}>
              {ecart > 0
                ? `⚠ ${ecart} kcal au-dessus de ton budget (${budget})`
                : `✓ ${Math.abs(ecart)} kcal de marge sur ton budget (${budget})`}
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--doux)' }}>
              Cuisson
            </div>
            <div className="text-lg font-bold tabular-nums">{plan.dureeTotale} min</div>
          </div>
        </div>

        {resultat.ajuste && (
          <div
            className="mt-3 rounded-xl px-3 py-2 text-[12.5px] leading-snug"
            style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
          >
            Portions de glucides réduites automatiquement pour rentrer dans ton budget. Les protéines et
            les légumes n'ont pas bougé.
          </div>
        )}

        <div className="mt-4">
          <BarreMacros p={macros.p} g={macros.g} l={macros.l} />
        </div>
      </div>

      {/* Ingrédients */}
      <div className="mt-5 px-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--doux)' }}>
            Ce qu'il te faut
          </h3>
          <div className="flex items-center gap-1 rounded-lg p-0.5" style={{ background: 'var(--fond)' }}>
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onCouverts(n)}
                className="rounded-md px-2 py-1 text-[11px] font-bold tabular-nums"
                style={{
                  background: couverts === n ? 'var(--accent)' : 'transparent',
                  color: couverts === n ? '#fff' : 'var(--doux)',
                }}
              >
                ×{n}
              </button>
            ))}
          </div>
        </div>

        <ul className="divide-y" style={{ borderColor: 'var(--bord)' }}>
          {lignes.map((l, i) => {
            const a = ALIMENTS_PAR_ID[l.alimentId];
            if (!a) return null;
            const kcal = Math.round(macrosPour(a, l.g).kcal);
            return (
              <li key={`${l.alimentId}-${i}`} className="flex items-center gap-2.5 py-2.5">
                <span className="text-lg">{a.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{a.nom}</div>
                  <div className="text-[11px]" style={{ color: 'var(--doux)' }}>
                    {couverts > 1 && <b>{Math.round(l.g * couverts)} g au total · </b>}
                    {kcal} kcal
                    {l.note ? ` · ${l.note}` : ''}
                  </div>
                </div>
                {onChangerLignes ? (
                  <Compteur g={l.g} onChange={(v) => changerG(i, v)} pas={a.categorie === 'sauce' ? 2 : 10} />
                ) : (
                  <span className="text-sm font-bold tabular-nums">{Math.round(l.g)} g</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Cuisson */}
      <div className="mt-4 px-5">
        <div className="mb-3 flex gap-1 rounded-xl p-1" style={{ background: 'var(--fond)' }}>
          {([
            ['plan', 'Minutage'],
            ['fiches', 'Astuces'],
            ...(resultat.recette ? ([['recette', 'Recette']] as const) : []),
          ] as const).map(([cle, nom]) => (
            <button
              key={cle}
              type="button"
              onClick={() => setOngletEtapes(cle as 'plan' | 'fiches' | 'recette')}
              className="flex-1 rounded-lg py-2 text-[12.5px] font-bold"
              style={{
                background: ongletEtapes === cle ? 'var(--carte)' : 'transparent',
                color: ongletEtapes === cle ? 'var(--texte)' : 'var(--doux)',
                boxShadow: ongletEtapes === cle ? 'var(--ombre)' : 'none',
              }}
            >
              {nom}
            </button>
          ))}
        </div>

        {ongletEtapes === 'plan' && (
          <ol className="relative space-y-0 pl-1">
            {plan.etapes.map((e, i) => (
              <li key={i} className="relative flex gap-3 pb-3.5 last:pb-0">
                <div className="flex flex-col items-center">
                  <span
                    className="grid h-8 w-11 shrink-0 place-items-center rounded-lg text-[11px] font-bold tabular-nums"
                    style={{
                      background: e.type === 'fin' ? 'var(--vert)' : 'var(--accent-doux)',
                      color: e.type === 'fin' ? '#fff' : 'var(--accent)',
                    }}
                  >
                    {e.t === 0 ? 'go' : `+${e.t}′`}
                  </span>
                  {i < plan.etapes.length - 1 && (
                    <span className="mt-1 w-px flex-1" style={{ background: 'var(--bord)' }} />
                  )}
                </div>
                <p className="pt-1 text-[13.5px] leading-snug">
                  <span className="mr-1">{e.emoji}</span>
                  {e.texte}
                </p>
              </li>
            ))}
          </ol>
        )}

        {ongletEtapes === 'fiches' && (
          <div className="space-y-3">
            {plan.fiches.map((f) => (
              <div key={f.methode} className="rounded-xl p-3" style={{ background: 'var(--fond)' }}>
                <div className="mb-2 flex items-center gap-2">
                  <span>{METHODES[f.methode as Methode].emoji}</span>
                  <b className="text-[13px]">{METHODES[f.methode as Methode].nom}</b>
                </div>
                <ul className="space-y-2.5">
                  {f.items.map((it, i) => (
                    <li key={i}>
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-semibold">
                          {it.emoji} {it.nom}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                          {it.cuisson.tempC ? `${it.cuisson.tempC} °C · ` : ''}
                          {it.cuisson.min > 0 ? `${it.cuisson.min} min` : '—'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] leading-snug" style={{ color: 'var(--doux)' }}>
                        {it.cuisson.astuce}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {ongletEtapes === 'recette' && resultat.recette && (
          <ol className="space-y-2.5">
            {resultat.recette.etapes.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-[13.5px] leading-snug">
                <span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold"
                  style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
                >
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 flex gap-2 px-5 pb-5">
        <button
          type="button"
          className="btn btn-primaire flex-1"
          onClick={() => onManger(lignes, macros.kcal)}
        >
          🍽️ Je mange ça
        </button>
        {onRelancer && (
          <button type="button" className="btn btn-fantome" onClick={onRelancer}>
            🎲 Relancer
          </button>
        )}
      </div>
    </div>
  );
}

export function resumeLignes(lignes: Ligne[]): string {
  return lignes
    .map((l) => `${aliment(l.alimentId).nom} ${Math.round(l.g)} g`)
    .join(', ');
}
