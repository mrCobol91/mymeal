'use client';

import { useMemo, useState } from 'react';
import { Anneau, BarreMacros } from './Anneau';
import { useApp, idUnique } from '@/src/lib/store';
import { libelleRepas, repasParDefaut } from '@/src/lib/moteur';

const REPAS = ['petit-dej', 'dejeuner', 'diner', 'collation'] as const;

function decalerDate(iso: string, jours: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + jours);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function jolieDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function Journal() {
  const app = useApp();
  const [ouvertAjout, setOuvertAjout] = useState(false);
  const [titreLibre, setTitreLibre] = useState('');
  const [kcalLibre, setKcalLibre] = useState('');
  const [repasLibre, setRepasLibre] = useState(repasParDefaut());

  const parProfil = useMemo(
    () =>
      app.profils.map((p) => {
        const entrees = app.journal.filter((e) => e.profilId === p.id);
        const total = entrees.reduce(
          (s, e) => ({
            kcal: s.kcal + e.kcal,
            p: s.p + e.p,
            g: s.g + e.g,
            l: s.l + e.l,
          }),
          { kcal: 0, p: 0, g: 0, l: 0 },
        );
        return { profil: p, entrees, total };
      }),
    [app.profils, app.journal],
  );

  const ajouterLibre = async () => {
    const kcal = parseInt(kcalLibre, 10);
    if (!titreLibre.trim() || !Number.isFinite(kcal)) return;
    await app.ajouterEntree({
      id: idUnique(),
      profilId: app.profilActif,
      date: app.date,
      repas: repasLibre,
      titre: titreLibre.trim(),
      kcal,
      p: 0,
      g: 0,
      l: 0,
    });
    setTitreLibre('');
    setKcalLibre('');
    setOuvertAjout(false);
  };

  return (
    <div className="space-y-4 px-4 pb-4">
      {/* Navigation par date */}
      <div className="carte flex items-center justify-between p-2">
        <button
          type="button"
          onClick={() => app.setDate(decalerDate(app.date, -1))}
          className="grid h-9 w-9 place-items-center rounded-lg text-lg"
          style={{ background: 'var(--fond)' }}
          aria-label="Jour précédent"
        >
          ‹
        </button>
        <div className="text-center">
          <div className="text-[14px] font-bold first-letter:uppercase">{jolieDate(app.date)}</div>
          <div className="text-[11px]" style={{ color: 'var(--doux)' }}>
            {app.base ? '☁️ synchronisé' : '📱 sur cet appareil'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => app.setDate(decalerDate(app.date, 1))}
          className="grid h-9 w-9 place-items-center rounded-lg text-lg"
          style={{ background: 'var(--fond)' }}
          aria-label="Jour suivant"
        >
          ›
        </button>
      </div>

      {parProfil.map(({ profil, entrees, total }) => {
        const restant = profil.objectifJour - total.kcal;
        return (
          <div key={profil.id} className="carte overflow-hidden">
            <div className="flex items-center gap-4 p-4">
              <Anneau
                valeur={total.kcal}
                max={profil.objectifJour}
                couleur={profil.couleur}
                taille={86}
                epaisseur={9}
                libelle="kcal"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{profil.emoji}</span>
                  <b className="text-[15px]">{profil.nom}</b>
                </div>
                <p
                  className="mt-0.5 text-[13px] font-semibold"
                  style={{ color: restant < 0 ? 'var(--rouge)' : 'var(--vert)' }}
                >
                  {restant >= 0
                    ? `Il te reste ${restant} kcal`
                    : `${Math.abs(restant)} kcal au-dessus de l'objectif`}
                </p>
                <div className="mt-2.5">
                  <BarreMacros p={total.p} g={total.g} l={total.l} />
                </div>
              </div>
            </div>

            {entrees.length > 0 && (
              <div className="border-t px-4 pb-3 pt-1" style={{ borderColor: 'var(--bord)' }}>
                {REPAS.filter((r) => entrees.some((e) => e.repas === r)).map((r) => (
                  <div key={r} className="pt-2.5">
                    <div
                      className="mb-1 text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--doux)' }}
                    >
                      {libelleRepas(r)}
                    </div>
                    <ul className="space-y-1.5">
                      {entrees.filter((e) => e.repas === r).map((e) => (
                        <li key={e.id} className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-[13.5px] font-semibold leading-tight">{e.titre}</div>
                            {e.detail && (
                              <div className="truncate text-[11px]" style={{ color: 'var(--doux)' }}>
                                {e.detail}
                              </div>
                            )}
                          </div>
                          <span className="shrink-0 text-[13px] font-bold tabular-nums">{e.kcal}</span>
                          <button
                            type="button"
                            onClick={() => app.supprimerEntree(e.id)}
                            className="shrink-0 text-[13px] leading-none"
                            style={{ color: 'var(--doux)' }}
                            aria-label="Supprimer"
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {!entrees.length && (
              <div className="border-t px-4 py-4 text-center text-[13px]" style={{ borderColor: 'var(--bord)', color: 'var(--doux)' }}>
                Rien de noté pour {profil.nom} aujourd'hui.
              </div>
            )}
          </div>
        );
      })}

      {/* Ajout libre */}
      {ouvertAjout ? (
        <div className="carte space-y-3 p-4">
          <input
            value={titreLibre}
            onChange={(e) => setTitreLibre(e.target.value)}
            placeholder="Quoi ? (café au lait, msemen chez ma mère…)"
            className="w-full rounded-xl px-3 py-2.5 text-[14px] outline-none"
            style={{ background: 'var(--fond)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
          />
          <div className="flex gap-2">
            <input
              value={kcalLibre}
              onChange={(e) => setKcalLibre(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="kcal"
              className="w-24 rounded-xl px-3 py-2.5 text-[14px] outline-none"
              style={{ background: 'var(--fond)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
            />
            <select
              value={repasLibre}
              onChange={(e) => setRepasLibre(e.target.value as typeof repasLibre)}
              className="flex-1 rounded-xl px-3 py-2.5 text-[14px] outline-none"
              style={{ background: 'var(--fond)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
            >
              {REPAS.map((r) => (
                <option key={r} value={r}>{libelleRepas(r)}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primaire flex-1" onClick={ajouterLibre}>
              Ajouter pour {app.profils.find((p) => p.id === app.profilActif)?.nom}
            </button>
            <button type="button" className="btn btn-fantome" onClick={() => setOuvertAjout(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-fantome w-full" onClick={() => setOuvertAjout(true)}>
          ➕ Noter autre chose
        </button>
      )}

      {app.favoris.length > 0 && (
        <div className="carte p-4">
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--doux)' }}>
            Favoris
          </h3>
          <ul className="space-y-1.5">
            {app.favoris.map((f) => (
              <li key={f.id} className="flex items-center gap-2">
                <span className="flex-1 truncate text-[13.5px] font-semibold">{f.titre}</span>
                <span className="text-[12px] tabular-nums" style={{ color: 'var(--doux)' }}>{f.kcal} kcal</span>
                <button
                  type="button"
                  className="rounded-lg px-2 py-1 text-[11px] font-bold"
                  style={{ background: 'var(--accent-doux)', color: 'var(--accent)' }}
                  onClick={() =>
                    app.ajouterEntree({
                      id: idUnique(),
                      profilId: app.profilActif,
                      date: app.date,
                      repas: repasParDefaut(),
                      titre: f.titre,
                      kcal: f.kcal,
                      p: 0, g: 0, l: 0,
                      detail: f.detail,
                    })
                  }
                >
                  + noter
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
