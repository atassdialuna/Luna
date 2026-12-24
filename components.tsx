// Composants de base du système de design (sans logique métier).
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { COLORS, cx } from './theme';

export function Card({ children, className, padding = 'p-5' }: { children: ReactNode; className?: string; padding?: string }) {
  return <section className={cx('rounded-[20px] bg-white/80 shadow-soft ring-1 ring-beige/70', padding, className)}>{children}</section>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[11px] font-semibold uppercase tracking-[0.14em] text-muted', className)}>{children}</p>;
}

export function PageTitle({ title, kicker, right, compact }: { title: ReactNode; kicker?: ReactNode; right?: ReactNode; compact?: boolean }) {
  return (
    <header className="flex items-end justify-between gap-3 pb-5">
      <div className="min-w-0">
        {kicker && <Eyebrow className="mb-1">{kicker}</Eyebrow>}
        <h1 className={cx('font-serif font-medium leading-[1.05] text-ink first-letter:uppercase', compact ? 'whitespace-nowrap text-[30px]' : 'text-[34px]')}>{title}</h1>
      </div>
      {right}
    </header>
  );
}

type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'danger';
export function Button({ children, onClick, variant = 'primary', className, type = 'button', ariaLabel }: {
  children: ReactNode; onClick?: () => void; variant?: ButtonVariant; className?: string; type?: 'button' | 'submit'; ariaLabel?: string;
}) {
  const v: Record<ButtonVariant, string> = {
    primary: 'bg-rose text-white shadow-soft hover:brightness-[1.04] active:brightness-95',
    soft: 'bg-beige/70 text-ink hover:bg-beige',
    ghost: 'text-ink hover:bg-beige/60',
    danger: 'text-rose hover:bg-poudre/20',
  };
  return (
    <button type={type} onClick={onClick} aria-label={ariaLabel}
      className={cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium transition duration-200', v[variant], className)}>
      {children}
    </button>
  );
}

export function IconButton({ children, onClick, label, className }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label}
      className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition hover:bg-beige/70 active:scale-95', className)}>
      {children}
    </button>
  );
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={cx('min-h-11 rounded-full px-4 text-[14px] font-medium ring-1 transition duration-200',
        selected ? 'bg-violet text-white ring-violet' : 'bg-white text-ink ring-beige hover:ring-violet/50')}>
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex rounded-full bg-beige/60 p-1">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} type="button" onClick={() => onChange(o.value)}
          className={cx('min-h-10 flex-1 rounded-full px-4 text-[14px] font-medium transition duration-200',
            value === o.value ? 'bg-white text-ink shadow-soft' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Échelle 1 à 5 facultative : toucher à nouveau la valeur choisie l'efface. */
export function Scale({ label, value, onChange, low, high }: { label: string; value?: number; onChange: (v?: number) => void; low: string; high: string }) {
  return (
    <fieldset className="py-3">
      <div className="mb-2 flex items-baseline justify-between">
        <legend className="text-[15px] font-medium text-ink">{label}</legend>
        <span className="text-[13px] text-muted">{value ? `${value} / 5` : 'Non renseigné'}</span>
      </div>
      <div className="flex justify-between gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${label} : ${n} sur 5`} aria-pressed={value === n}
            onClick={() => onChange(value === n ? undefined : n)}
            className={cx('h-11 flex-1 rounded-full text-[14px] font-medium transition duration-200',
              value !== undefined && n <= value ? 'bg-rose text-white' : 'bg-beige/50 text-muted hover:bg-beige',
              value === n && 'ring-2 ring-rose/40 ring-offset-2 ring-offset-creme')}>
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-muted"><span>{low}</span><span>{high}</span></div>
    </fieldset>
  );
}

export function Stepper({ value, onChange, min, max, unit }: { value: number; onChange: (v: number) => void; min: number; max: number; unit: string }) {
  const btn = 'grid h-11 w-11 place-items-center rounded-full bg-beige/70 text-xl text-ink transition hover:bg-beige active:scale-95';
  return (
    <div className="flex items-center gap-3">
      <button type="button" aria-label="Diminuer" className={btn} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <div className="min-w-[88px] text-center">
        <span className="font-serif text-[34px] leading-none text-ink">{value}</span>
        <span className="ml-1 text-[14px] text-muted">{unit}</span>
      </div>
      <button type="button" aria-label="Augmenter" className={btn} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

/**
 * Panneau. Sans voile (`dim` = false), il monte du bas et laisse le calendrier visible et utilisable.
 * Avec voile, il devient une fenêtre centrée sur grand écran.
 */
export function Sheet({ open, onClose, title, children, dim = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; dim?: boolean }) {
  if (!open) return null;
  return createPortal(
    <>
      {dim && <div className="fixed inset-0 z-40 animate-fade bg-ink/20" onClick={onClose} aria-hidden="true" />}
      <div role="dialog" aria-modal={dim} aria-label={title}
        className={cx('fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-[560px] flex-col rounded-t-[28px] bg-creme shadow-sheet ring-1 ring-beige',
          dim ? 'max-h-[88dvh] animate-sheet lg:inset-x-auto lg:bottom-auto lg:left-1/2 lg:top-1/2 lg:w-[540px] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[28px] lg:animate-fade'
            : 'max-h-[54dvh] animate-sheet')}>
        <span className="mx-auto mb-1 mt-3 block h-1 w-10 rounded-full bg-beige" aria-hidden="true" />
        <div className="flex items-center justify-between px-5 pb-1">
          <h2 className="font-serif text-[24px] font-medium text-ink first-letter:uppercase">{title}</h2>
          <IconButton label="Fermer" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div className="overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">{children}</div>
      </div>
    </>,
    document.body,
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg, setMsg] as const;
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[60] flex justify-center px-4">
      <div className="animate-fade rounded-full bg-ink px-5 py-2.5 text-[14px] text-white shadow-soft">{message}</div>
    </div>
  );
}

/** Anneau de progression du cycle, dans la couleur de la phase. */
export function CycleRing({ day, length, color, children }: { day: number; length: number; color: string; children: ReactNode }) {
  const r = 78, c = 2 * Math.PI * r, p = Math.min(day / length, 1);
  return (
    <div className="relative mx-auto h-[188px] w-[188px]">
      <svg viewBox="0 0 188 188" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="94" cy="94" r={r} fill="none" stroke={COLORS.beige} strokeWidth="10" />
        <circle cx="94" cy="94" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${c * p} ${c}`} className="transition-[stroke-dasharray] duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Brand({ small }: { small?: boolean }) {
  const s = small ? 22 : 26;
  return (
    <div className="flex items-center gap-2.5">
      <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill={COLORS.poudre} />
        <circle cx="15.5" cy="9.5" r="8" fill={COLORS.creme} />
      </svg>
      <span className={cx('font-serif font-medium tracking-wide text-ink', small ? 'text-[22px]' : 'text-[28px]')}>Luna</span>
    </div>
  );
}

/** Pleine lune, petite et nacrée (calendrier). */
export function MoonIcon({ className, title, size = 13 }: { className?: string; title?: string; size?: number }) {
  return (
    <span className={cx('inline-grid place-items-center', className)} title={title}>
      <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
        <circle cx="6" cy="6" r="5.3" fill="#F6EEDF" stroke="#B9A47E" strokeWidth="1" />
        <circle cx="4.3" cy="4.5" r="1.1" fill="#E4D6BC" />
        <circle cx="7.5" cy="7.4" r="0.8" fill="#E4D6BC" />
      </svg>
    </span>
  );
}
