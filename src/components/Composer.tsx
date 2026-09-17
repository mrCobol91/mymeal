'use client';

import { useMemo, useState } from 'react';
import { FicheResultat, resumeLignes } from './FicheResultat';
import { useApp, idUnique } from '@/src/lib/store';
import {
  ALIMENTS, ajusterLignes, aliment, macrosLignes, macrosPour, methodeEffective,
  repasParDefaut, type Ligne,
} from '@/src/lib/moteur';
import { CATEGORIES, METHODES, type Categorie, type Methode } from '@/src/lib/types';

export function Composer() {
  const app = useApp();
  const [cat, setCat] = useState<Categorie>('proteine');
  const [recherche, setRecherche] = useState('');
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [couverts, setCouverts] = useState(2);
  const [voirFiche, setVoirFiche] = useState(false);
  const [repas, setRepas] = useState(repasParDefaut());

  const profil = app.profils.find((p) => p.id === app.profilActif) ?? app.profils[0];
  const consomme = app.journal.filter((e) => e.profilId === profil?.id).reduce((s, e) => s + e.kcal, 0);
  const budget = profil
    ? Math.max(
        150,
        profil.objectifRepas > 0
          ? Math.min(profil.objectifRepas, Math.max(0, profil.objectifJour - consomme))
          : Math.max(0, profil.objectifJour - consomme),
      )
    : 600;

  const total = useMemo(() => Math.round(macrosLignes(lignes).kcal), [lignes]);

  const liste = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return ALIMENTS.filter((a) => {
      if (a.categorie !== cat) return false;
      if (app.reglages.exclus.includes(a.id)) return false;
      if (!q) return true;
      return (
        a.nom.toLowerCase().includes(q) ||
        (a.darija ?? '').toLowerCase().includes(q) ||
        a.tags.some((t) => t.includes(q))
      );
    });
  }, [cat, recherche, app.reglages.exclus]);

  const ajouter = (id: string) => {
    const a = aliment(id);
    if (lignes.some((l) => l.alimentId === id)) {
      setLignes(lignes.filter((l) => l.alimentId !== id));
      return;
    }
    setLignes([
      ...lignes,
      { alimentId: id, g: a.portion, methode: methodeEffective(a, undefined, app.reglages.materiel) },
    ]);
  };

  const caler = () => {
    const copie = lignes.map((l) => ({ ...l }));
    ajusterLignes(copie, budget);
    setLignes(copie);
  };

  const manger = async (l: Ligne[], kcal: number) => {
    const m = macrosLignes(l);
    await app.ajouterEntree({
      id: idUnique(),
      profilId: profil.id,
      date: app.date,
      repas,
      titre: l.map((x) => aliment(x.alimentId).nom).slice(0, 3).join(' · ') || 'Assiette',
      kcal,
      p: Math.round(m.p * 10) / 10,
      g: Math.round(m.g * 10) / 10,
      l: Math.round(m.l * 10) / 10,
      detail: resumeLignes(l),
    });
    setLignes([]);
    setVoirFiche(false);
  };

  if (voirFiche && lignes.length) {
    return (
      <div className="space-y-4 px-4 pb-4">
        <button type="button" className="btn btn-fantome w-full" onClick={() => setVoirFiche(false)}>
          ← Modifier l'assiette
        </button>
        <FicheResultat
          resultat={{
            titre: lignes.map((l) => aliment(l.alimentId).nom).slice(0, 3).join(' · '),
            emoji: '🍽️',
            description: 'Assiette composée par toi.',
            lignes,
            depassement: Math.max(0, total - budget),
          }}
          budget={budget}
          couverts={couverts}
          onCouverts={setCouverts}
          onManger={manger}
          onChangerLignes={setLignes}
        />
      </div>
    );
  }

  return (
    <div className="px-4 pb-4">
      {/* Recherche */}
      <input
        type="search"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        placeholder="Chercher un aliment (kefta, qar3a, riz…)"
        className="w-full rounded-xl px-4 py-3 text-[15px] outline-none"
        style={{ background: 'var(--carte)', border: '1px solid var(--bord)', color: 'var(--texte)' }}
      />

      {/* Catégories */}
      <div className="mt-3 flex gap-1 rounded-xl p-1" style={{ background: 'var(--carte)', border: '1px solid var(--bord)' }}>
        {(Object.keys(CATEGORIES) as Categorie[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className="flex-1 rounded-lg py-2 text-[12px] font-bold"
            style={{
              background: cat === c ? 'var(--accent)' : 'transparent',
              color: cat === c ? '#fff' : 'var(--doux)',
            }}
          >
            <span className="mr-0.5">{CATEGORIES[c].emoji}</span>
            <span className="hidden xs:inline">{CATEGORIES[c].nom}</span>
          </button>
        ))}
      </div>

      {/* Liste d'aliments */}
      <ul className="mt-3 space-y-2" style={{ paddingBottom: lignes.length ? 150 : 0 }}>
        {liste.map((a) => {
          const choisi = lignes.some((l) => l.alimentId === a.id);
          const methodes = Object.keys(a.cuissons) as Methode[];
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => ajouter(a.id)}
                className="carte flex w-full items-center gap-3 p-3 text-left"
                style={choisi ? { borderColor: 'var(--accent)', background: 'var(--accent-doux)' } : undefined}
              >
                <span className="text-2xl">{a.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-[14.5px] font-bold">{a.nom}</span>
                    {a.darija && (
                      <span className="truncate text-[11px] italic" style={{ color: 'var(--doux)' }}>
                        {a.darija}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]" style={{ color: 'var(--doux)' }}>
                    <b style={{ color: 'var(--accent)' }}>{a.kcal} kcal/100 g</b>
                    <span>P {a.p} · G {a.g} · L {a.l}</span>
                    <span className="flex gap-1">
                      {methodes.map((m) => (
                        <span
                          key={m}
                          className="rounded px-1 py-px text-[9.5px] font-bold uppercase tracking-wide"
                          style={{ background: 'var(--fond)', color: 'var(--doux)' }}
                        >
                          {METHODES[m].court}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-lg font-bold"
                  style={{
                    background: choisi ? 'var(--accent)' : 'var(--fond)',
                    color: choisi ? '#fff' : 'var(--doux)',
                  }}
                >
                  {choisi ? '✓' : '+'}
                </span>
              </button>
            </li>
          );
        })}
        {!liste.length && (
          <li className="py-8 text-center text-sm" style={{ color: 'var(--doux)' }}>
            Rien trouvé pour « {recherche} ».
          </li>
        )}
      </ul>

      {/* Panier flottant */}
      {lignes.length > 0 && (
        <div
          className="fixed inset-x-0 z-20 px-4"
          style={{ bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="carte p-3" style={{ boxShadow: '0 -4px 30px -8px rgba(0,0,0,.28)' }}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                {lignes.slice(0, 6).map((l) => (
                  <span key={l.alimentId} className="text-lg">{aliment(l.alimentId).emoji}</span>
                ))}
                {lignes.length > 6 && (
                  <span className="text-[11px]" style={{ color: 'var(--doux)' }}>+{lignes.length - 6}</span>
                )}
              </div>
              <div className="text-right">
                <div
                  className="text-lg font-bold leading-none tabular-nums"
                  style={{ color: total > budget ? 'var(--rouge)' : 'var(--texte)' }}
                >
                  {total}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--doux)' }}>/ {budget} kcal</div>
              </div>
            </div>
            <div
              className="mb-2 h-1.5 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--bord)' }}
            >
              <div
                style={{
                  width: `${Math.min(100, (total / budget) * 100)}%`,
                  background: total > budget ? 'var(--rouge)' : 'var(--vert)',
                  height: '100%',
                  transition: 'width .3s',
                }}
              />
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-doux flex-1 py-2.5 text-[13px]" onClick={caler}>
                🎯 Caler sur {budget}
              </button>
              <button type="button" className="btn btn-primaire flex-1 py-2.5 text-[13px]" onClick={() => setVoirFiche(true)}>
                👨‍🍳 Cuisson
              </button>
              <button
                type="button"
                className="btn btn-fantome px-3 py-2.5 text-[13px]"
                onClick={() => setLignes([])}
                aria-label="Vider l'assiette"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function kcalDe(id: string, g: number) {
  return Math.round(macrosPour(aliment(id), g).kcal);
}
