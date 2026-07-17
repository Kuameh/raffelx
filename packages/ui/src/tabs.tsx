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
    <div
      role="tablist"
      className={cx(
        // Recessed tray the chips sit inside — like a physical segmented switch
        'flex gap-1.5 overflow-x-auto no-scrollbar rounded-full bg-[var(--rx-bg)] shadow-[var(--rx-bevel-in)] p-1.5',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cx(
              'shrink-0 rounded-full px-4 min-h-[38px] text-sm font-semibold transition-all duration-[var(--rx-dur-fast)]',
              active
                ? 'bg-[image:var(--rx-grad-gold)] text-[var(--rx-text-on-gold)] shadow-[var(--rx-bevel-out-gold)] [text-shadow:var(--rx-letterpress-on-gold)]'
                : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] active:translate-y-[1px]',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
