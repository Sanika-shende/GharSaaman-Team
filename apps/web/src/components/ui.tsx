'use client';

import Link from 'next/link';
import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { formatINR } from '@/lib/format';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type Variant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark disabled:bg-brand/50',
  dark: 'bg-ink text-white hover:bg-black disabled:bg-ink/40',
  secondary: 'bg-white text-ink-2 border border-line-2 hover:bg-canvas disabled:text-ink-4',
  ghost: 'text-ink-2 hover:bg-canvas',
  danger: 'bg-white text-bad border border-bad/30 hover:bg-bad/5',
};
const sizes = { sm: 'h-8 px-3 text-[13px] rounded-lg', md: 'h-10 px-4 text-sm rounded-[10px]', lg: 'h-12 px-5 text-[15px] rounded-xl' };

export interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: keyof typeof sizes;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }, ref) {
  return (
    <button ref={ref} className={cx('inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:cursor-not-allowed', variants[variant], sizes[size], className)} disabled={disabled || loading} {...rest}>
      {loading && <Spinner small />}
      {children}
    </button>
  );
});

export function LinkButton({ href, variant = 'primary', size = 'md', className, children }: { href: string; variant?: Variant; size?: keyof typeof sizes; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cx('inline-flex items-center justify-center gap-2 font-semibold transition-colors', variants[variant], sizes[size], className)}>
      {children}
    </Link>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx('h-10 w-full rounded-[10px] border border-line-2 bg-white px-3 text-sm outline-none focus:border-ink-3 focus:ring-2 focus:ring-brand/15', className)} {...rest} />;
});

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('h-10 w-full rounded-[10px] border border-line-2 bg-white px-3 text-sm outline-none focus:border-ink-3', className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('w-full rounded-[10px] border border-line-2 bg-white p-3 text-sm outline-none focus:border-ink-3', className)} {...rest} />;
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('flex flex-col gap-1.5', className)}>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      {children}
      {error ? <span className="text-xs text-bad">{error}</span> : hint ? <span className="text-xs text-ink-4">{hint}</span> : null}
    </label>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl border border-line bg-white', className)}>{children}</div>;
}

const tones = {
  neutral: 'bg-canvas text-ink-2 border-line',
  brand: 'bg-brand-soft text-brand-dark border-brand/20',
  ok: 'bg-[#ECFDF3] text-ok border-[#ABEFC6]',
  warn: 'bg-[#FFFAEB] text-warn border-[#FEDF89]',
  bad: 'bg-[#FEF3F2] text-bad border-[#FECDCA]',
  dark: 'bg-ink text-white border-ink',
};
export function Badge({ tone = 'neutral', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function statusTone(s: string): keyof typeof tones {
  if (['APPROVED', 'PAID', 'DELIVERED', 'CAPTURED', 'ACCEPTED', 'REFUNDED', 'DONE'].includes(s)) return 'ok';
  if (['PENDING', 'PENDING_PAYMENT', 'REQUESTED', 'RETURN_REQUESTED', 'DRAFT', 'PROCESSING', 'PACKED', 'SENT', 'RUNNING', 'QUEUED'].includes(s)) return 'warn';
  if (['REJECTED', 'CANCELLED', 'FAILED', 'SUSPENDED', 'DECLINED', 'RETURNED'].includes(s)) return 'bad';
  if (['SHIPPED', 'IN_TRANSIT'].includes(s)) return 'brand';
  return 'neutral';
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={statusTone(status)}>{status.replace(/_/g, ' ').toLowerCase()}</Badge>;
}

export function Price({ paise, mrp, unit, className }: { paise: number; mrp?: number; unit?: string; className?: string }) {
  const off = mrp && mrp > paise ? Math.round(((mrp - paise) / mrp) * 100) : 0;
  return (
    <span className={cx('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span className="font-bold text-ink">
        {formatINR(paise)}
        {unit && unit !== 'piece' && <span className="text-xs font-medium text-ink-4"> / {unit === 'sqft' ? 'sq ft' : unit}</span>}
      </span>
      {off > 0 && (
        <>
          <span className="text-xs text-ink-4 line-through">{formatINR(mrp!)}</span>
          <span className="text-xs font-semibold text-ok">{off}% off</span>
        </>
      )}
    </span>
  );
}

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink-3" aria-label={`${value} out of 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={value >= i - 0.25 ? '#F59E0B' : value >= i - 0.75 ? 'url(#half)' : '#E4E7EC'}>
            <defs>
              <linearGradient id="half">
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="50%" stopColor="#E4E7EC" />
              </linearGradient>
            </defs>
            <path d="M12 2l3 6.9 7.5.6-5.7 4.9 1.8 7.4L12 17.8 5.4 21.8l1.8-7.4L1.5 9.5 9 8.9z" />
          </svg>
        ))}
      </span>
      {count != null && <span>({count})</span>}
    </span>
  );
}

export function Spinner({ small }: { small?: boolean }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', small ? 'h-3.5 w-3.5' : 'h-6 w-6')} aria-label="Loading" />;
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-2 bg-white px-6 py-14 text-center">
      <div className="font-display text-lg font-bold">{title}</div>
      {body && <p className="max-w-md text-sm text-ink-3">{body}</p>}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cx('max-h-[92vh] w-full overflow-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-ink-4 hover:bg-canvas" aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cx('flex gap-1 overflow-x-auto rounded-xl bg-canvas p-1', className)}>
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={t.value === value} onClick={() => onChange(t.value)} className={cx('h-8 shrink-0 rounded-lg px-3 text-[13px] font-semibold', t.value === value ? 'bg-white text-ink shadow-sm' : 'text-ink-3 hover:text-ink')}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function useLocal<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) setV(JSON.parse(s));
    } catch {
      /* ignore */
    }
  }, [key]);
  const set = (n: T) => {
    setV(n);
    try {
      localStorage.setItem(key, JSON.stringify(n));
    } catch {
      /* ignore */
    }
  };
  return [v, set] as const;
}

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-3">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
