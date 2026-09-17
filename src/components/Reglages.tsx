'use client';

import { useState } from 'react';
import { useApp } from '@/src/lib/store';
import { ALIMENTS } from '@/src/lib/moteur';
import { FAMILLES } from '@/src/lib/recettes';
import { CATEGORIES, METHODES, type Categorie, type Methode, type Profil } from '@/src/lib/types';

const EMOJIS_PROFIL = ['🧔', '👩', '👨', '🧑', '👧', '👦', '🐱', '💪', '🌙', '⭐'];

function Curseur({
  label, valeur, min, max, pas, onChange, suffixe = 'kcal', aide,
}: {
  label: string; valeur: number; min: number; max: number; pas: number;
  onChange: (v: number) => void; suffixe?: string; aide?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-semibold">{label}</span>
        <span className="text-[15px] font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
          {valeur > 0 ? `${valeur} ${suffixe}` : 'sans limite'}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={pas}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
      {aide && (
        <p className="-mt-1 text-[11.5px] leading-snug" style={{ color: 'var(--doux)' }}>{aide}</p>
      )}
    </div>
  );
}

export function Reglages() {
  const app = useApp();
  const [catExclus, setCatExclus] = useState<Categorie>('legume');
  const [rechercheExclus, setRechercheExclus] = useState('');

  const majProfil = (id: string, champs: Partial<Profil>) => {
    app.majProfils(app.profils.map((p) => (p.id === id ? { ...p, ...champs } : p)));
  };

  const basculerMateriel = (m: Methode) => {
    const actif = app.reglages.materiel.includes(m);
    const suite = actif
      ? app.reglages.materiel.filter((x) => x !== m)
      : [...app.reglages.materiel, m];
    if (!suite.length) return;
    app.majReglages({ ...app.reglages, materiel: suite });
  };

  const basculerExclu = (id: string) => {
    const actif = app.reglages.exclus.includes(id);
    app.majReglages({
      ...app.reglages,
      exclus: actif ? app.reglages.exclus.filter((x) => x !== id) : [...app.reglages.exclus, id],
    });
  };

  const basculerFamille = (f: string) => {
    const actives = app.reglages.familles;
    const suite = actives.includes(f) ? actives.filter((x) => x !== f) : [...actives, f];
    app.majReglages({ ...app.reglages, familles: suite });
  };

  const q = rechercheExclus.trim().toLowerCase();
  const listeExclus = ALIMENTS.filter(
    (a) =>
      a.categorie === catExclus &&
      (!q || a.nom.toLowerCase().includes(q) || (a.darija ?? '').toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-4 px-4 pb-4">
      {/* Profils */}
      <section className="carte p-4">
        <h2 className="mb-1 text-[15px] font-bold">Vos objectifs</h2>
        <p className="mb-4 text-[12.5px] leading-snug" style={{ color: 'var(--doux)' }}>
          Le plafond par repas est ce que la roulette utilise pour choisir. Le plafond du jour sert au
          compteur du journal.
        </p>

        <div className="space-y-5">
          {app.profils.map((p) => (
            <div key={p.id} className="rounded-2xl p-3" style={{ background: 'var(--fond)' }}>
              <div className="mb-3 flex items-center gap-2">
                <select
                  value={p.emoji}
                  onChange={(e) => majProfil(p.id, { emoji: e.target.value })}
                  className="rounded-lg px-2 py-1.5 text-lg outline-none"
                  style={{ background: 'var(--carte)', border: '1px solid var(--bord)' }}
                  aria-label="Emoji du profil"
                >
                  {EMOJIS_PROFIL.map((e) => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
                <input
                  value={p.nom}
                  onChange={(e) => majProfil(p.id, { nom: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg px-3 py-2 text-[14px] font-bold outline-none"
                  style={{ background: 'var(--carte)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
                  aria-label="Nom du profil"
                />
                <input
                  type="color"
                  value={p.couleur}
                  onChange={(e) => majProfil(p.id, { couleur: e.target.value })}
                  className="h-9 w-9 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  aria-label="Couleur"
                />
              </div>

              <div className="space-y-3">
                <Curseur
                  label="Plafond du jour"
                  valeur={p.objectifJour}
                  min={1200}
                  max={3500}
                  pas={50}
                  onChange={(v) => majProfil(p.id, { objectifJour: v })}
                />
                <Curseur
                  label="Plafond par repas"
                  valeur={p.objectifRepas}
                  min={0}
                  max={1200}
                  pas={25}
                  onChange={(v) => majProfil(p.id, { objectifRepas: v })}
                  aide="Mets 0 pour que la roulette utilise simplement ce qu'il te reste sur la journée."
                />
              </div>
            </div>
          ))}
        </div>

        {app.profils.length < 4 && (
          <button
            type="button"
            className="btn btn-fantome mt-3 w-full"
            onClick={() =>
              app.majProfils([
                ...app.profils,
                {
                  id: `p${Date.now().toString(36)}`,
                  nom: 'Nouveau',
                  emoji: '🧑',
                  objectifJour: 2000,
                  objectifRepas: 650,
                  couleur: '#7A6A58',
                },
              ])
            }
          >
            ➕ Ajouter un profil
          </button>
        )}
      </section>

      {/* Matériel */}
      <section className="carte p-4">
        <h2 className="mb-1 text-[15px] font-bold">Ton matériel</h2>
        <p className="mb-3 text-[12.5px] leading-snug" style={{ color: 'var(--doux)' }}>
          La roulette ne proposera que des plats réalisables avec ce que tu coches.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(METHODES) as Methode[]).map((m) => {
            const actif = app.reglages.materiel.includes(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => basculerMateriel(m)}
                className="flex items-center gap-2 rounded-xl px-3 py-3 text-[13.5px] font-bold"
                style={{
                  background: actif ? 'var(--accent-doux)' : 'var(--fond)',
                  color: actif ? 'var(--accent)' : 'var(--doux)',
                  border: `1px solid ${actif ? 'var(--accent)' : 'var(--bord)'}`,
                }}
              >
                <span className="text-lg">{METHODES[m].emoji}</span>
                {METHODES[m].nom}
                <span className="ml-auto">{actif ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Familles de plats */}
      <section className="carte p-4">
        <h2 className="mb-1 text-[15px] font-bold">Ce que la roulette peut proposer</h2>
        <p className="mb-3 text-[12.5px] leading-snug" style={{ color: 'var(--doux)' }}>
          Rien de coché = tout est permis.
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(FAMILLES).map(([cle, f]) => {
            const actif = app.reglages.familles.includes(cle);
            return (
              <button
                key={cle}
                type="button"
                onClick={() => basculerFamille(cle)}
                className="puce"
                style={actif ? { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' } : undefined}
              >
                {f.emoji} {f.nom}
              </button>
            );
          })}
        </div>

        <label className="mt-4 flex items-start gap-3">
          <input
            type="checkbox"
            checked={app.reglages.autoriserOccasionnel}
            onChange={(e) => app.majReglages({ ...app.reglages, autoriserOccasionnel: e.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
          />
          <span>
            <b className="text-[13.5px]">Autoriser les plats « plaisir »</b>
            <span className="block text-[12px] leading-snug" style={{ color: 'var(--doux)' }}>
              Msemen, agneau, viande à 15 %, mayonnaise… Décoché, la roulette les écarte complètement.
            </span>
          </span>
        </label>
      </section>

      {/* Exclusions */}
      <section className="carte p-4">
        <h2 className="mb-1 text-[15px] font-bold">Ce qu'on ne mange pas</h2>
        <p className="mb-3 text-[12.5px] leading-snug" style={{ color: 'var(--doux)' }}>
          Allergies, dégoûts, ou juste ce que vous n'avez pas au frigo cette semaine.
          {app.reglages.exclus.length > 0 && (
            <b style={{ color: 'var(--accent)' }}> {app.reglages.exclus.length} exclu(s).</b>
          )}
        </p>

        <input
          type="search"
          value={rechercheExclus}
          onChange={(e) => setRechercheExclus(e.target.value)}
          placeholder="Chercher…"
          className="mb-3 w-full rounded-xl px-3 py-2.5 text-[14px] outline-none"
          style={{ background: 'var(--fond)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
        />

        <div className="mb-3 flex gap-1 rounded-xl p-1" style={{ background: 'var(--fond)' }}>
          {(Object.keys(CATEGORIES) as Categorie[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatExclus(c)}
              className="flex-1 rounded-lg py-1.5 text-[12px] font-bold"
              style={{
                background: catExclus === c ? 'var(--carte)' : 'transparent',
                color: catExclus === c ? 'var(--texte)' : 'var(--doux)',
              }}
            >
              {CATEGORIES[c].emoji}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {listeExclus.map((a) => {
            const exclu = app.reglages.exclus.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => basculerExclu(a.id)}
                className="puce"
                style={
                  exclu
                    ? { background: 'var(--rouge)', color: '#fff', borderColor: 'var(--rouge)', textDecoration: 'line-through' }
                    : undefined
                }
              >
                {a.emoji} {a.nom}
              </button>
            );
          })}
        </div>
      </section>

      {/* État de la synchro */}
      <section className="carte p-4">
        <h2 className="mb-2 text-[15px] font-bold">Synchronisation</h2>
        <div className="flex items-start gap-3">
          <span className="text-2xl">{app.base ? '☁️' : '📱'}</span>
          <div>
            <p className="text-[13.5px] font-semibold">
              {app.base ? 'Base Neon connectée' : 'Stockage local uniquement'}
            </p>
            <p className="mt-0.5 text-[12px] leading-snug" style={{ color: 'var(--doux)' }}>
              {app.base
                ? 'Vos deux téléphones voient les mêmes données. Tout est enregistré côté serveur.'
                : "Les données restent dans ce navigateur. Pour synchroniser vos deux téléphones, ajoute une base Neon sur Vercel (onglet Storage) : l'app détectera DATABASE_URL toute seule et créera ses tables au premier chargement."}
            </p>
          </div>
        </div>
      </section>

      <p className="pb-2 text-center text-[11px]" style={{ color: 'var(--doux)' }}>
        MyMeal · {ALIMENTS.length} aliments · valeurs pour 100 g · bsaha ! 🌙
      </p>
    </div>
  );
}
