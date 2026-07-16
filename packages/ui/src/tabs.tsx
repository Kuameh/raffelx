'use client';
import { cx } from './primitives';

export interface TabItem {
  value: string;
  label: string;
}

/** Horizontal pill tabs / category chips. Scrollable on mobile. */
export function Tabs({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cx('flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 py-1', className)}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cx(
              'shrink-0 rounded-full px-4 min-h-[38px] text-sm font-semibold transition-colors duration-[var(--rx-dur-fast)]',
              active
                ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)]'
                : 'bg-[var(--rx-surface-2)] text-[var(--rx-text-dim)] hover:text-[var(--rx-text)]',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
