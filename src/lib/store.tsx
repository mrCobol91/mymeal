'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { EntreeJournal, Profil, Reglages } from './types';
import { REGLAGES_DEFAUT } from './types';
import { aujourdhui } from './moteur';

export interface Favori {
  id: string;
  titre: string;
  recetteId?: string;
  kcal: number;
  detail?: string;
}

interface Etat {
  pret: boolean;
  /** true = données synchronisées via Neon, false = stockage local uniquement */
  base: boolean;
  message?: string;
  date: string;
  profils: Profil[];
  profilActif: string;
  reglages: Reglages;
  journal: EntreeJournal[];
  favoris: Favori[];
  recents: string[];
}

interface Actions {
  setDate: (d: string) => void;
  setProfilActif: (id: string) => void;
  ajouterEntree: (e: EntreeJournal) => Promise<void>;
  supprimerEntree: (id: string) => Promise<void>;
  majProfils: (p: Profil[]) => Promise<void>;
  majReglages: (r: Reglages) => Promise<void>;
  basculerFavori: (f: Favori) => Promise<void>;
  noterTirage: (recetteId: string) => void;
}

const Ctx = createContext<(Etat & Actions) | null>(null);

const CLE = 'mymeal:v1';

function lireLocal<T>(cle: string, defaut: T): T {
  if (typeof window === 'undefined') return defaut;
  try {
    const brut = window.localStorage.getItem(`${CLE}:${cle}`);
    return brut ? (JSON.parse(brut) as T) : defaut;
  } catch {
    return defaut;
  }
}

function ecrireLocal(cle: string, valeur: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CLE}:${cle}`, JSON.stringify(valeur));
  } catch {
    /* mode navigation privée : on ignore */
  }
}

export const PROFILS_DEFAUT: Profil[] = [
  { id: 'p1', nom: 'Moi', emoji: '🧔', objectifJour: 2000, objectifRepas: 700, couleur: '#B85C33' },
  { id: 'p2', nom: 'Elle', emoji: '👩', objectifJour: 1600, objectifRepas: 550, couleur: '#2E8B7A' },
];

export function Fournisseur({ children }: { children: React.ReactNode }) {
  const [pret, setPret] = useState(false);
  const [base, setBase] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [date, setDate] = useState(aujourdhui());
  const [profils, setProfils] = useState<Profil[]>(PROFILS_DEFAUT);
  const [profilActif, setProfilActif] = useState('p1');
  const [reglages, setReglages] = useState<Reglages>(REGLAGES_DEFAUT);
  const [journal, setJournal] = useState<EntreeJournal[]>([]);
  const [favoris, setFavoris] = useState<Favori[]>([]);
  const [recents, setRecents] = useState<string[]>([]);

  // Hydratation depuis le stockage local d'abord (instantané, marche hors-ligne)
  useEffect(() => {
    setProfils(lireLocal('profils', PROFILS_DEFAUT));
    setReglages({ ...REGLAGES_DEFAUT, ...lireLocal('reglages', {}) });
    setFavoris(lireLocal('favoris', [] as Favori[]));
    setRecents(lireLocal('recents', [] as string[]));
    setProfilActif(lireLocal('profilActif', 'p1'));
    setJournal(lireLocal(`journal:${aujourdhui()}`, [] as EntreeJournal[]));
    setPret(true);
  }, []);

  // Puis on tente la base
  const recharger = useCallback(async (d: string) => {
    try {
      const r = await fetch(`/api/etat?date=${d}`, { cache: 'no-store' });
      const data = await r.json();
      if (data.base) {
        setBase(true);
        setMessage(undefined);
        setProfils(data.profils);
        setReglages({ ...REGLAGES_DEFAUT, ...data.reglages });
        setJournal(data.journal);
        setFavoris(data.favoris);
        ecrireLocal('profils', data.profils);
        ecrireLocal('reglages', data.reglages);
        ecrireLocal(`journal:${d}`, data.journal);
        ecrireLocal('favoris', data.favoris);
      } else {
        setBase(false);
        setMessage(data.message);
        setJournal(lireLocal(`journal:${d}`, [] as EntreeJournal[]));
      }
    } catch {
      setBase(false);
      setJournal(lireLocal(`journal:${d}`, [] as EntreeJournal[]));
    }
  }, []);

  useEffect(() => {
    if (pret) void recharger(date);
  }, [pret, date, recharger]);

  const changerDate = useCallback((d: string) => {
    setDate(d);
    setJournal(lireLocal(`journal:${d}`, [] as EntreeJournal[]));
  }, []);

  const choisirProfil = useCallback((id: string) => {
    setProfilActif(id);
    ecrireLocal('profilActif', id);
  }, []);

  const ajouterEntree = useCallback(async (e: EntreeJournal) => {
    setJournal((prev) => {
      const suite = [...prev.filter((x) => x.id !== e.id), e];
      ecrireLocal(`journal:${e.date}`, suite);
      return suite;
    });
    try {
      await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(e),
      });
    } catch {
      /* hors-ligne : la version locale suffit */
    }
  }, []);

  const supprimerEntree = useCallback(async (id: string) => {
    setJournal((prev) => {
      const suite = prev.filter((x) => x.id !== id);
      if (suite.length !== prev.length) ecrireLocal(`journal:${prev[0]?.date ?? date}`, suite);
      return suite;
    });
    try {
      await fetch(`/api/journal?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch { /* ignore */ }
  }, [date]);

  const majProfils = useCallback(async (p: Profil[]) => {
    setProfils(p);
    ecrireLocal('profils', p);
    try {
      await fetch('/api/profils', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
      });
    } catch { /* ignore */ }
  }, []);

  const majReglages = useCallback(async (r: Reglages) => {
    setReglages(r);
    ecrireLocal('reglages', r);
    try {
      await fetch('/api/reglages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(r),
      });
    } catch { /* ignore */ }
  }, []);

  const basculerFavori = useCallback(async (f: Favori) => {
    const existe = favoris.some((x) => x.id === f.id);
    const suite = existe ? favoris.filter((x) => x.id !== f.id) : [f, ...favoris];
    setFavoris(suite);
    ecrireLocal('favoris', suite);
    try {
      if (existe) await fetch(`/api/favoris?id=${encodeURIComponent(f.id)}`, { method: 'DELETE' });
      else
        await fetch('/api/favoris', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(f),
        });
    } catch { /* ignore */ }
  }, [favoris]);

  const noterTirage = useCallback((recetteId: string) => {
    setRecents((prev) => {
      const suite = [recetteId, ...prev.filter((x) => x !== recetteId)].slice(0, 6);
      ecrireLocal('recents', suite);
      return suite;
    });
  }, []);

  const valeur = useMemo(
    () => ({
      pret, base, message, date, profils, profilActif, reglages, journal, favoris, recents,
      setDate: changerDate,
      setProfilActif: choisirProfil,
      ajouterEntree, supprimerEntree, majProfils, majReglages, basculerFavori, noterTirage,
    }),
    [pret, base, message, date, profils, profilActif, reglages, journal, favoris, recents,
      changerDate, choisirProfil, ajouterEntree, supprimerEntree, majProfils, majReglages,
      basculerFavori, noterTirage],
  );

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp doit être utilisé dans <Fournisseur>');
  return c;
}

export function idUnique(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
