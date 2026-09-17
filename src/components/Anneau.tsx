'use client';

export function Anneau({
  valeur,
  max,
  taille = 116,
  epaisseur = 11,
  couleur = 'var(--accent)',
  libelle,
  sousLibelle,
}: {
  valeur: number;
  max: number;
  taille?: number;
  epaisseur?: number;
  couleur?: string;
  libelle?: string;
  sousLibelle?: string;
}) {
  const r = (taille - epaisseur) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, valeur / max)) : 0;
  const depasse = max > 0 && valeur > max;
  const teinte = depasse ? 'var(--rouge)' : couleur;

  return (
    <div className="relative shrink-0" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} className="-rotate-90" aria-hidden>
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke="var(--bord)"
          strokeWidth={epaisseur}
        />
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke={teinte}
          strokeWidth={epaisseur}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.2,.8,.2,1), stroke .3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-bold tabular-nums leading-none"
          style={{ fontSize: taille * 0.235, color: depasse ? 'var(--rouge)' : 'var(--texte)' }}
        >
          {Math.round(valeur)}
        </span>
        {libelle && (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--doux)' }}>
            {libelle}
          </span>
        )}
        {sousLibelle && (
          <span className="text-[10px] tabular-nums" style={{ color: 'var(--doux)' }}>
            {sousLibelle}
          </span>
        )}
      </div>
    </div>
  );
}

export function BarreMacros({ p, g, l }: { p: number; g: number; l: number }) {
  const kp = p * 4;
  const kg = g * 4;
  const kl = l * 9;
  const total = kp + kg + kl || 1;
  const seg = [
    { nom: 'Protéines', v: kp, g: p, couleur: 'var(--vert)' },
    { nom: 'Glucides', v: kg, g, couleur: 'var(--accent)' },
    { nom: 'Lipides', v: kl, g: l, couleur: '#D8A93F' },
  ];
  return (
    <div>
      <div className="flex h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--bord)' }}>
        {seg.map((s) => (
          <div key={s.nom} style={{ width: `${(s.v / total) * 100}%`, background: s.couleur }} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]" style={{ color: 'var(--doux)' }}>
        {seg.map((s) => (
          <span key={s.nom} className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2 w-2 rounded-full" style={{ background: s.couleur }} />
            {s.nom} <b className="tabular-nums" style={{ color: 'var(--texte)' }}>{Math.round(s.g)} g</b>
          </span>
        ))}
      </div>
    </div>
  );
}
