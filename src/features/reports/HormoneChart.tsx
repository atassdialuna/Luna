// Schéma INFORMATIF des hormones sur un cycle type de 28 jours. Il ne dépend pas des données saisies.
import { Area, AreaChart, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Card, Eyebrow } from '../../ui/components';
import { COLORS, PHASE_STYLE } from '../../ui/theme';

const gauss = (t: number, m: number, sl: number, sr: number) => Math.exp(-((t - m) ** 2) / (2 * (t < m ? sl : sr) ** 2));
const DATA = Array.from({ length: 109 }, (_, i) => {
  const t = 1 + i * 0.25;
  return {
    t,
    oestrogenes: 0.1 + 0.78 * gauss(t, 13, 3.2, 1.3) + 0.3 * gauss(t, 21.5, 3, 3.2),
    progesterone: 0.06 + 0.66 * gauss(t, 21.5, 3.2, 3.8),
  };
});
const pct = (d: number) => `${((d - 1) / 27) * 100}%`;

export function HormoneChart() {
  return (
    <Card className="mt-6">
      <Eyebrow>À titre informatif</Eyebrow>
      <h2 className="mt-1 font-serif text-[24px] text-ink">Les hormones au fil du cycle</h2>
      <p className="mt-1 text-[13px] text-muted">Schéma général d’un cycle de 28 jours. Il ne dépend pas de vos données.</p>

      {/* En-têtes des phases, alignés sur l'axe des jours */}
      <div className="mt-4 flex items-center gap-1 text-[12px] font-semibold text-ink">
        <span className="rounded-full py-1 text-center" style={{ flex: 12.5, background: PHASE_STYLE.folliculaire.bg }}>
          <span className="sm:hidden">Folliculaire</span><span className="hidden sm:inline">Phase folliculaire</span>
        </span>
        <span className="text-center text-[11px]" style={{ flex: 1.6 }}>Ovul.</span>
        <span className="rounded-full py-1 text-center" style={{ flex: 12.9, background: PHASE_STYLE.luteale.bg }}>
          <span className="sm:hidden">Lutéale</span><span className="hidden sm:inline">Phase lutéale</span>
        </span>
      </div>

      <div className="relative mt-2 h-[200px] w-full" role="img"
        aria-label="Schéma : les oestrogènes culminent juste avant l’ovulation, la progestérone pendant la phase lutéale">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={DATA} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis dataKey="t" type="number" domain={[1, 28]} hide />
            <YAxis domain={[0, 1]} hide />
            <ReferenceArea x1={1} x2={13.5} fill={PHASE_STYLE.folliculaire.bg} fillOpacity={0.45} stroke="none" />
            <ReferenceArea x1={13.5} x2={14.5} fill={PHASE_STYLE.ovulatoire.bg} fillOpacity={0.9} stroke="none" />
            <ReferenceArea x1={14.5} x2={28} fill={PHASE_STYLE.luteale.bg} fillOpacity={0.45} stroke="none" />
            <Area dataKey="oestrogenes" type="monotone" stroke="#6FA77C" strokeWidth={1.5} fill="#8FC199" fillOpacity={0.55} isAnimationActive={false} />
            <Area dataKey="progesterone" type="monotone" stroke="#C7AD78" strokeWidth={1.5} fill="#E3CFA6" fillOpacity={0.6} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
        <span className="pointer-events-none absolute -translate-x-1/2 text-[12px] font-semibold text-[#3F7A4E] sm:text-[14px]" style={{ left: pct(8), top: '52%' }}>Oestrogènes</span>
        <span className="pointer-events-none absolute -translate-x-1/2 text-[12px] font-semibold text-[#86683A] sm:text-[14px]" style={{ left: pct(21.5), top: '46%' }}>Progestérone</span>
      </div>

      {/* Règles (J1–J5) et SPM (J22–J28) sous l'axe */}
      <div className="relative mt-1 h-10 border-t border-beige">
        <span className="absolute top-1.5 h-[7px] rounded-full" style={{ left: 0, width: pct(5.5), background: PHASE_STYLE.menstruelle.ring }} />
        <span className="absolute top-1.5 h-[7px] rounded-full" style={{ left: pct(21.5), right: 0, background: PHASE_STYLE.spm.ring }} />
        <span className="absolute left-0 top-5 text-[11px] font-semibold text-ink">Règles</span>
        <span className="absolute right-0 top-5 text-[11px] font-semibold text-ink">SPM</span>
        {[10, 14, 20].map((d) => (
          <span key={d} className="absolute top-5 -translate-x-1/2 text-[10px]" style={{ left: pct(d), color: COLORS.muted }}>J{d}</span>
        ))}
      </div>
    </Card>
  );
}
