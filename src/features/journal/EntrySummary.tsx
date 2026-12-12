import type { ReactNode } from 'react';
import { METRICS, SPORTS, type Entry } from '../../domain/types';
import { COLORS } from '../../ui/theme';

const Tag = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-lavande px-3 py-1 text-[13px] text-ink">{children}</span>;

export function EntrySummary({ entry }: { entry: Entry }) {
  return (
    <div className="mt-3 space-y-2.5">
      {METRICS.filter((m) => entry[m.key] !== undefined).map((m) => (
        <div key={m.key} className="flex items-center gap-3">
          <span className="w-36 text-[14px] text-ink">{m.label}</span>
          <div className="flex flex-1 gap-1" aria-label={`${entry[m.key]} sur 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className="h-2 flex-1 rounded-full" style={{ background: n <= (entry[m.key] as number) ? COLORS.rose : COLORS.beige }} />
            ))}
          </div>
          <span className="w-6 text-right text-[13px] text-muted">{entry[m.key]}</span>
        </div>
      ))}
      {(entry.regles || !!entry.sport?.length) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {entry.regles && <Tag>Règles</Tag>}
          {entry.sport?.map((s) => <Tag key={s}>{SPORTS.find((x) => x.key === s)?.label}</Tag>)}
        </div>
      )}
      {entry.notes && <p className="whitespace-pre-line rounded-2xl bg-beige/40 px-4 py-3 text-[14px] leading-relaxed text-ink">{entry.notes}</p>}
      {entry.demo && <p className="text-[12px] text-violet">Donnée de démonstration</p>}
    </div>
  );
}
