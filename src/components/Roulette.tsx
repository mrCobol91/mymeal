'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FicheResultat, resumeLignes, type Resultat } from './FicheResultat';
import { Anneau } from './Anneau';
import { useApp, idUnique } from '@/src/lib/store';
import {
  composerAssiette, macrosLignes, repasParDefaut, tirerRecette, type Ligne,
} from '@/src/lib/moteur';
import { FAMILLES } from '@/src/lib/recettes';
import { libelleRepas } from '@/src/lib/moteur';

const EMOJIS = ['🍗', '🥦', '🍚', '🌯', '🫕', '🥢', '🍤', '🍆', '🥑', '🐟', '🥕', '🫘', '🍠', '🥬', '🍳', '🌶️'];

type Mode = 'plat' | 'compo';

export function Roulette() {
  const app = useApp();
  const [mode, setMode] = useState<Mode>('plat');
  const [famille, setFamille] = useState<string | undefined>();
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [tourne, setTourne] = useState(false);
  const [budgetManuel, setBudgetManuel] = useState<number | null>(null);
  const [couverts, setCouverts] = useState(2);
  const [repas, setRepas] = useState(repasParDefaut());
  const [erreur, setErreur] = useState<string | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  const profil = app.profils.find((p) => p.id === app.profilActif) ?? app.profils[0];

  const consomme = useMemo(
    () => app.journal.filter((e) => e.profilId === profil?.id).reduce((s, e) => s + e.kcal, 0),
    [app.journal, profil?.id],
  );

  const budgetAuto = useMemo(() => {
    if (!profil) return 600;
    const restantJour = Math.max(0, profil.objectifJour - consomme);
    if (profil.objectifRepas > 0) return Math.max(150, Math.min(profil.objectifRepas, restantJour));
    return Math.max(150, restantJour);
  }, [profil, consomme]);

  const budget = budgetManuel ?? budgetAuto;

  useEffect(() => () => { if (minuteur.current) clearTimeout(minuteur.current); }, []);

  const tirer = useCallback(() => {
    setErreur(null);
    setTourne(true);
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => {
      if (mode === 'plat') {
        const r = tirerRecette({
          budget,
          reglages: app.reglages,
          recents: app.recents,
          famille,
        });
        if (!r) {
          setTourne(false);
          setErreur(
            "Aucun plat ne correspond à tes réglages. Élargis le matériel ou retire quelques exclusions dans l'onglet Réglages.",
          );
          return;
        }
        app.noterTirage(r.recette.id);
        setResultat({
          titre: r.recette.nom,
          darija: r.recette.darija,
          emoji: r.recette.emoji,
          description: r.recette.description,
          famille: r.recette.famille,
          recette: r.recette,
          lignes: r.lignes,
          depassement: r.depassement,
          ajuste: r.ajuste,
        });
      } else {
        const c = composerAssiette({ budget, reglages: app.reglages });
        if (!c) {
          setTourne(false);
          setErreur('Pas assez d\'aliments disponibles avec tes réglages actuels.');
          return;
        }
        setResultat({
          titre: c.titre,
          emoji: '🎲',
          description: 'Assiette composée au hasard, grammages calculés pour tomber pile dans ton budget.',
          lignes: c.lignes,
          depassement: c.depassement,
        });
      }
      setTourne(false);
    }, 950);
  }, [mode, budget, famille, app]);

  const manger = async (lignes: Ligne[], kcal: number) => {
    const m = macrosLignes(lignes);
    await app.ajouterEntree({
      id: idUnique(),
      profilId: profil.id,
      date: app.date,
      repas,
      titre: resultat?.titre ?? 'Repas',
      kcal,
      p: Math.round(m.p * 10) / 10,
      g: Math.round(m.g * 10) / 10,
      l: Math.round(m.l * 10) / 10,
      detail: resumeLignes(lignes),
    });
    setResultat(null);
    setBudgetManuel(null);
  };

  const idFavori = resultat ? `fav-${resultat.recette?.id ?? resultat.titre}` : '';
  const estFavori = app.favoris.some((f) => f.id === idFavori);

  return (
    <div className="space-y-4 px-4 pb-4">
      {/* Budget du repas */}
      <div className="carte flex items-center gap-4 p-4">
        <Anneau
          valeur={consomme}
          max={profil?.objectifJour ?? 2000}
          couleur={profil?.couleur}
          libelle="mangé"
          sousLibelle={`/ ${profil?.objectifJour ?? 0}`}
          taille={96}
          epaisseur={9}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--doux)' }}>
              Budget de ce repas
            </span>
            {budgetManuel !== null && (
              <button
                type="button"
                onClick={() => setBudgetManuel(null)}
                className="text-[11px] font-semibold"
                style={{ color: 'var(--accent)' }}
              >
                auto
              </button>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              aria-label="Diminuer le budget"
              onClick={() => setBudgetManuel(Math.max(150, budget - 50))}
              className="grid h-8 w-8 place-items-center rounded-lg font-bold"
              style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
            >
              −
            </button>
            <div className="flex-1 text-center">
              <span className="text-2xl font-bold tabular-nums">{budget}</span>
              <span className="ml-1 text-xs font-semibold" style={{ color: 'var(--doux)' }}>kcal</span>
            </div>
            <button
              type="button"
              aria-label="Augmenter le budget"
              onClick={() => setBudgetManuel(budget + 50)}
              className="grid h-8 w-8 place-items-center rounded-lg font-bold"
              style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
            >
              +
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {(['petit-dej', 'dejeuner', 'diner', 'collation'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRepas(r)}
                className="rounded-lg px-2 py-1 text-[11px] font-bold"
                style={{
                  background: repas === r ? 'var(--accent)' : 'var(--fond)',
                  color: repas === r ? '#fff' : 'var(--doux)',
                }}
              >
                {libelleRepas(r)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode */}
      <div className="flex gap-1 rounded-xl p-1" style={{ background: 'var(--carte)', border: '1px solid var(--bord)' }}>
        {([['plat', '🫕 Plat complet'], ['compo', '🎲 Composition libre']] as const).map(([cle, nom]) => (
          <button
            key={cle}
            type="button"
            onClick={() => { setMode(cle); setResultat(null); }}
            className="flex-1 rounded-lg py-2.5 text-[13px] font-bold"
            style={{
              background: mode === cle ? 'var(--accent)' : 'transparent',
              color: mode === cle ? '#fff' : 'var(--doux)',
            }}
          >
            {nom}
          </button>
        ))}
      </div>

      {mode === 'plat' && (
        <div className="sans-barre -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <button
            type="button"
            onClick={() => setFamille(undefined)}
            className="puce shrink-0"
            style={famille === undefined
              ? { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }
              : undefined}
          >
            🎰 Tout
          </button>
          {Object.entries(FAMILLES).map(([cle, f]) => (
            <button
              key={cle}
              type="button"
              onClick={() => setFamille(cle === famille ? undefined : cle)}
              className="puce shrink-0"
              style={famille === cle
                ? { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }
                : undefined}
            >
              {f.emoji} {f.nom}
            </button>
          ))}
        </div>
      )}

      {/* Le tirage */}
      {!resultat && (
        <div className="carte flex flex-col items-center gap-4 p-6">
          <div
            className="flex h-24 w-full max-w-[260px] items-center justify-center gap-2 overflow-hidden rounded-2xl"
            style={{ background: 'var(--fond)', border: '1px solid var(--bord)' }}
          >
            {[0, 1, 2].map((col) => (
              <div key={col} className="h-full w-16 overflow-hidden">
                <div
                  className={tourne ? 'reel-anim' : ''}
                  style={{ animationDelay: `${col * 90}ms`, animationDuration: `${520 + col * 90}ms` }}
                >
                  {(tourne ? [...EMOJIS, ...EMOJIS, ...EMOJIS] : [EMOJIS[col * 5]]).map((e, i) => (
                    <div key={i} className="grid h-24 place-items-center text-4xl">
                      {e}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-[13px] leading-snug" style={{ color: 'var(--doux)' }}>
            {mode === 'plat'
              ? 'Appuie, et l\'app choisit un plat qui tient dans tes ' + budget + ' kcal.'
              : 'Appuie, et l\'app compose une assiette au hasard et calcule les grammages pour tomber sur ' + budget + ' kcal.'}
          </p>

          <button
            type="button"
            className="btn btn-primaire w-full max-w-[260px] py-4 text-base"
            onClick={tirer}
            disabled={tourne}
          >
            {tourne ? 'Ça tourne…' : '🎰 Qu\'est-ce qu\'on mange ?'}
          </button>

          {erreur && (
            <p className="text-center text-[13px] font-semibold" style={{ color: 'var(--rouge)' }}>
              {erreur}
            </p>
          )}
        </div>
      )}

      {resultat && (
        <FicheResultat
          resultat={resultat}
          budget={budget}
          couverts={couverts}
          onCouverts={setCouverts}
          onManger={manger}
          onRelancer={tirer}
          estFavori={estFavori}
          onFavori={() =>
            app.basculerFavori({
              id: idFavori,
              titre: resultat.titre,
              recetteId: resultat.recette?.id,
              kcal: Math.round(macrosLignes(resultat.lignes).kcal),
              detail: resumeLignes(resultat.lignes),
            })
          }
          onChangerLignes={(l) => setResultat({ ...resultat, lignes: l, ajuste: false })}
        />
      )}
    </div>
  );
}
