'use client';
/** Route breadcrumb for the SidebarInset header (sidebar-07's header Breadcrumb). */
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/games': 'Games',
  '/coin-rate': 'Coin rate',
  '/payouts': 'Payouts',
};

export function Breadcrumb() {
  const pathname = usePathname();
  const current = LABELS[pathname] ?? 'Admin';
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
      <Link href="/" className="text-[var(--rx-text-faint)] hover:text-[var(--rx-text-dim)] hidden sm:inline">
        RaffleX Admin
      </Link>
      <span className="text-[var(--rx-text-faint)] hidden sm:inline" aria-hidden>
        /
      </span>
      <span className="font-semibold text-[var(--rx-text)] truncate">{current}</span>
    </nav>
  );
}
