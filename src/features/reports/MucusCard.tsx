// Encadré INFORMATIF sur la glaire cervicale. Il ne dépend pas des données saisies.
import { Card, Eyebrow } from '../../ui/components';
import { PHASE_STYLE } from '../../ui/theme';

const PHASES = [
  { title: 'Phase folliculaire', sub: 'pré-ovulatoire', style: PHASE_STYLE.folliculaire,
    text: 'Glaire cervicale d’abord rare, sèche ou épaisse et collante (elle forme un maillage serré peu perméable aux spermatozoïdes), puis plus humide, crémeuse et abondante à mesure que les œstrogènes grimpent.' },
  { title: 'Phase ovulatoire', sub: '', style: PHASE_STYLE.ovulatoire,
    text: 'Glaire cervicale à son maximum : claire, transparente, glissante et filante (souvent comparée à du blanc d’œuf cru). Elle protège les spermatozoïdes de l’acidité vaginale et facilite leur passage.' },
  { title: 'Phase lutéale', sub: '', style: PHASE_STYLE.luteale,
    text: 'Sous l’effet de la progestérone, elle redevient plus rare, épaisse, opaque ou collante (ou semble absente), formant à nouveau une barrière moins perméable.' },
];

export function MucusCard() {
  return (
    <Card className="mt-4">
      <Eyebrow>À titre informatif</Eyebrow>
      <h2 className="mt-1 font-serif text-[24px] text-ink">La glaire cervicale au fil du cycle</h2>
      <ol className="mt-4 grid gap-3 lg:grid-cols-3">
        {PHASES.map((p, i) => (
          <li key={p.title} className="rounded-2xl p-4" style={{ background: p.style.bg }}>
            <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/80 text-[12px]" style={{ color: p.style.ring }}>{i + 1}</span>
              {p.title}{p.sub && <span className="font-normal text-muted">({p.sub})</span>}
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink">{p.text}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
