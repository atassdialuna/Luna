// Tableau « indicateur × jour du cycle » : jours en abscisse, niveaux en couleur.
import { Fragment } from 'react';
import { COLORS, cx, levelColor } from './theme';

export interface HeatRow {
  key: string;
  label: string;
  short: string;
  cells: (number | undefined)[];
  /** scale = niveau 1–5 ; flag = oui/non ; share = proportion 0–1 */
  kind?: 'scale' | 'flag' | 'share';
}

export function Heatmap({ rows, selected, onSelect }: { rows: HeatRow[]; selected?: number | null; onSelect?: (d: number) => void }) {
  const n = rows[0]?.cells.length ?? 0;
  const cell = (r: HeatRow, i: number) => {
    const v = r.cells[i];
    let bg = 'transparent', title = `J${i + 1} · ${r.label} : non renseigné`;
    const empty = v === undefined || (r.kind && r.kind !== 'scale' && !(v > 0));
    if (v !== undefined) {
      if (r.kind === 'flag') { if (v >= 0.5) bg = COLORS.rose; title = `J${i + 1} · ${r.label} : ${v >= 0.5 ? 'oui' : 'non'}`; }
      else if (r.kind === 'share') { if (v > 0) bg = v >= 0.5 ? COLORS.violet : '#D7CEE3'; title = `J${i + 1} · ${r.label}`; }
      else { bg = levelColor(v); title = `J${i + 1} · ${r.label} : ${Number.isInteger(v) ? v : v.toFixed(1).replace('.', ',')} / 5`; }
    }
    return (
      <div key={r.key + i} title={title} onClick={() => onSelect?.(i + 1)} style={{ background: bg }}
        className={cx('grid h-7 place-items-center rounded-[4px] transition', onSelect && 'cursor-pointer', selected === i + 1 && 'outline-2 outline-offset-1 outline-ink/60')}>
        {empty && <span className="h-1 w-1 rounded-full bg-beige" />}
      </div>
    );
  };
  return (
    <div role="table" aria-label="Ressentis par jour du cycle" className="grid gap-[2px]" style={{ gridTemplateColumns: `58px repeat(${n}, minmax(0,1fr))` }}>
      {rows.map((r) => (
        <Fragment key={r.key}>
          <span className="self-center text-[12px] text-ink">{r.short}</span>
          {r.cells.map((_, i) => cell(r, i))}
        </Fragment>
      ))}
      <span />
      {Array.from({ length: n }, (_, i) => (
        <button type="button" key={i} aria-label={`Jour ${i + 1}`} onClick={() => onSelect?.(i + 1)}
          className={cx('overflow-visible whitespace-nowrap pt-1 text-center text-[10px] tabular-nums', selected === i + 1 ? 'font-semibold text-ink' : 'text-muted')}>
          {i === 0 || (i + 1) % 5 === 0 || i + 1 === n || selected === i + 1 ? `J${i + 1}` : ''}
        </button>
      ))}
    </div>
  );
}

export function HeatLegend({ typical }: { typical?: boolean }) {
  return (
    <div className="mt-4 space-y-2 text-[12px] text-muted">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1">Niveau</span>
        {[1, 2, 3, 4, 5].map((v) => (
          <span key={v} className="flex flex-col items-center gap-0.5">
            <span className="h-4 w-6 rounded" style={{ background: levelColor(v) }} />
            <span className="text-[10px]">{v}</span>
          </span>
        ))}
        <span className="ml-1">1 = bas · 5 = haut</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded bg-rose" /> Règles{typical && ' (majorité des cycles)'}</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded bg-violet" /> Sport{typical && ' (plus d’un cycle sur deux)'}</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-beige ring-1 ring-beige" /> Non renseigné</span>
      </div>
    </div>
  );
}
