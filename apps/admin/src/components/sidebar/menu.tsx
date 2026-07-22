'use client';
/**
 * Minimal dropdown menu — covers what sidebar-07's DropdownMenu is used for
 * (the header workspace switcher and the footer user menu) without pulling in
 * Radix. Click-outside + Escape to close; skinned to the RaffleX material layer.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '@rafflex/ui';

export function Menu({
  trigger,
  children,
  align = 'start',
  className,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && (
        <div
          role="menu"
          className={cx(
            'rx-grain absolute z-50 top-full mt-1.5 min-w-[13rem] rounded-[var(--rx-radius-md)] p-1',
            'bg-[image:var(--rx-grad-raised)] border border-[var(--rx-border-strong)] shadow-[var(--rx-shadow-card)]',
            'animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)_both]',
            align === 'end' ? 'right-0' : 'left-0',
            className,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  onClick,
  children,
  danger,
}: {
  onClick?: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2.5 rounded-[var(--rx-radius-sm)] px-2.5 min-h-[38px] text-left text-sm rx-pressable',
        danger
          ? 'text-[var(--rx-danger)] hover:bg-[var(--rx-danger-bg)]'
          : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)]',
      )}
    >
      {children}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--rx-text-faint)]">{children}</div>;
}
export function MenuSeparator() {
  return <div className="my-1 h-px bg-[var(--rx-border)]" />;
}
