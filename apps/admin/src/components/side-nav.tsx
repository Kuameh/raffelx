'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@rafflex/ui';

const ITEMS = [
  { href: '/', label: '📊 Dashboard' },
  { href: '/games', label: '🎮 Games' },
  { href: '/coin-rate', label: '📈 Coin rate' },
  { href: '/payouts', label: '📤 Payouts' },
];

export function SideNav() {
  const pathname = usePathname();
  return (
    <nav className="flex sm:flex-col gap-1 overflow-x-auto no-scrollbar" aria-label="Admin">
      {ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cx(
            'rounded-[var(--rx-radius-sm)] px-3 py-2 text-sm font-semibold whitespace-nowrap min-h-[var(--rx-touch)] flex items-center',
            pathname === item.href ? 'bg-[var(--rx-surface-2)] text-[var(--rx-text)]' : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)]',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
