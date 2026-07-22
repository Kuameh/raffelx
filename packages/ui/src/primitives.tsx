'use client';
import type { ButtonHTMLAttributes, HTMLAttributes, PointerEvent, ReactNode } from 'react';
import { play } from '@rafflex/sound';

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(' ');
}
export { cx };

/* ---------- Button ---------- */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  loading?: boolean;
  full?: boolean;
}

/* Raised physical buttons: gradient face, bevel, and a real pressed state
   (travel down + shadow collapses) instead of a flat opacity change. */
const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-[image:var(--rx-grad-gold)] text-[var(--rx-text-on-gold)] font-bold shadow-[var(--rx-bevel-out-gold)] border border-[#a87812] [text-shadow:var(--rx-letterpress-on-gold)] hover:brightness-105',
  secondary:
    'bg-[image:var(--rx-grad-raised)] text-[var(--rx-text)] shadow-[var(--rx-bevel-out)] border border-[var(--rx-border-strong)] [text-shadow:var(--rx-letterpress)] hover:brightness-110',
  ghost: 'bg-transparent text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)]',
  danger:
    'bg-[linear-gradient(180deg,#ef7a73_0%,#e4574f_50%,#c23e37_100%)] text-white font-bold shadow-[var(--rx-bevel-out)] border border-[#9c2f29] hover:brightness-105',
};

const pressable =
  'active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)] active:brightness-95';

export function Button({ variant = 'primary', size = 'md', loading, full, className, children, disabled, onPointerDown, ...rest }: ButtonProps) {
  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    // Tactile press feedback — primary/danger feel weighty, others crisp.
    play(variant === 'primary' || variant === 'danger' ? 'press' : 'tap');
    onPointerDown?.(e);
  };
  return (
    <button
      onPointerDown={handlePointerDown}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-[var(--rx-radius-full)] rx-pressable select-none',
        'min-h-[var(--rx-touch)] px-5 text-[15px] disabled:opacity-45 disabled:pointer-events-none',
        size === 'lg' && 'min-h-[52px] px-7 text-base',
        buttonVariants[variant],
        variant !== 'ghost' && pressable,
        variant === 'ghost' && 'active:scale-[0.98]',
        full && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Loader size={16} />}
      {children}
    </button>
  );
}

export function IconButton({ className, children, label, onPointerDown, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    play('tap');
    onPointerDown?.(e);
  };
  return (
    <button
      aria-label={label}
      onPointerDown={handlePointerDown}
      className={cx(
        'inline-flex items-center justify-center size-[var(--rx-touch)] rounded-full text-[var(--rx-text-dim)]',
        'hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)] transition-colors duration-[var(--rx-dur-fast)] active:scale-95',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- Card ---------- */
export function Card({ className, glow, ...rest }: HTMLAttributes<HTMLDivElement> & { glow?: boolean }) {
  return (
    <div
      className={cx(
        // Top-lit material slab with grain, not a flat fill
        'rx-grain rounded-[var(--rx-radius-md)] bg-[image:var(--rx-grad-surface)] border border-[var(--rx-border)]',
        'shadow-[var(--rx-bevel-out)]',
        glow && 'shadow-[var(--rx-bevel-out),var(--rx-shadow-glow-gold)] border-[var(--rx-gold-glow)]',
        className,
      )}
      {...rest}
    />
  );
}

/* ---------- Badge ---------- */
type BadgeTone = 'gold' | 'green' | 'red' | 'violet' | 'cyan' | 'neutral';
const badgeTones: Record<BadgeTone, string> = {
  gold: 'bg-[var(--rx-gold-glow)] text-[var(--rx-gold)]',
  green: 'bg-[var(--rx-success-bg)] text-[var(--rx-success)]',
  red: 'bg-[var(--rx-danger-bg)] text-[var(--rx-danger)]',
  violet: 'bg-[rgba(143,123,255,0.14)] text-[var(--rx-violet)]',
  cyan: 'bg-[rgba(63,200,228,0.14)] text-[var(--rx-cyan)]',
  neutral: 'bg-[var(--rx-surface-2)] text-[var(--rx-text-dim)]',
};
export function Badge({ tone = 'neutral', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cx(
        // Recessed stamp: badges sink into the surface rather than float on it
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide',
        'shadow-[var(--rx-bevel-in)]',
        badgeTones[tone],
        className,
      )}
      {...rest}
    />
  );
}

/* ---------- CoinAmount ---------- */
export function CoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden>
      <defs>
        <linearGradient id="rx-coin-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd873" />
          <stop offset="0.55" stopColor="#f5b841" />
          <stop offset="1" stopColor="#c98f16" />
        </linearGradient>
      </defs>
      {/* Minted coin: gradient face, milled edge ring, top specular glint */}
      <circle cx="10" cy="10" r="9" fill="url(#rx-coin-face)" stroke="#a87812" strokeWidth="0.75" />
      <circle cx="10" cy="10" r="6.5" fill="none" stroke="var(--rx-gold-deep)" strokeWidth="1.5" strokeDasharray="1.6 1.1" />
      <path d="M4 6.4A7 7 0 0 1 15.9 5.6" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.1" strokeLinecap="round" />
      <text x="10" y="13.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="var(--rx-text-on-gold)">R</text>
    </svg>
  );
}
export function CoinAmount({ value, size = 16, className, signed }: { value: number; size?: number; className?: string; signed?: boolean }) {
  const text = `${signed && value > 0 ? '+' : ''}${value.toLocaleString('en-GH', { maximumFractionDigits: 2 })}`;
  return (
    <span className={cx('inline-flex items-center gap-1.5 font-semibold tabular-nums text-[var(--rx-text)]', className)}>
      <CoinIcon size={size} />
      {text}
    </span>
  );
}

/* ---------- Loading ---------- */
export function Loader({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cx('inline-block animate-spin rounded-full border-2 border-[var(--rx-border-strong)] border-t-[var(--rx-gold)]', className)}
      style={{ width: size, height: size }}
    />
  );
}
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-[var(--rx-radius-sm)] bg-[var(--rx-surface-2)]', className)} aria-hidden />;
}

/* ---------- EmptyState ---------- */
export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 px-6 text-center">
      {icon && <div className="text-3xl mb-1">{icon}</div>}
      <p className="font-semibold text-[var(--rx-text)]">{title}</p>
      {body && <p className="text-sm text-[var(--rx-text-dim)] max-w-xs">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/* ---------- StatTile ---------- */
export function StatTile({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'gold' | 'default' }) {
  return (
    <Card className="p-4 flex flex-col gap-1">
      <span className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">{label}</span>
      <span
        className={cx('text-2xl font-bold tabular-nums', tone === 'gold' ? 'text-[var(--rx-gold)]' : 'text-[var(--rx-text)]')}
        style={{ fontFamily: 'var(--rx-font-display)' }}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-[var(--rx-text-dim)]">{sub}</span>}
    </Card>
  );
}
