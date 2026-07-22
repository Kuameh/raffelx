'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { CoinAmount, IconButton, cx } from '@rafflex/ui';
import { SoundToggle } from '@rafflex/sound';
import { useAuthStore } from '@/lib/auth-store';
import { NotificationSheet } from './notification-sheet';

const DESTINATIONS = [
  { href: '/', label: 'Home', icon: '🏠' },
  { href: '/games', label: 'Games', icon: '🎮' },
  { href: '/wallet', label: 'Wallet', icon: '👛' },
  { href: '/winners', label: 'Winners', icon: '🏆' },
  { href: '/account', label: 'Account', icon: '👤' },
];

function useUnread() {
  const authed = useAuthStore((s) => s.status === 'authed');
  const { data } = useQuery({ queryKey: qk.notifications, queryFn: api.notifications.list, enabled: authed });
  return data?.filter((n) => !n.read).length ?? 0;
}

export function BalanceChip() {
  const authed = useAuthStore((s) => s.status === 'authed');
  const { data } = useQuery({ queryKey: qk.wallet, queryFn: api.wallet.get, enabled: authed });
  if (!authed) return null;
  return (
    <Link
      href="/wallet"
      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--rx-bg)]/70 shadow-[var(--rx-bevel-in)] px-3 min-h-[36px] text-sm active:translate-y-[1px] transition-transform duration-[var(--rx-dur-fast)]"
    >
      {data ? (
        <span key={data.balance} className="inline-block animate-[rx-pop_180ms_var(--rx-ease-out)]">
          <CoinAmount value={data.balance} size={14} />
        </span>
      ) : (
        <span className="text-[var(--rx-text-faint)]">···</span>
      )}
    </Link>
  );
}

function Bell() {
  const [open, setOpen] = useState(false);
  const unread = useUnread();
  return (
    <>
      <IconButton label="Notifications" onClick={() => setOpen(true)} className="relative">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 3a6 6 0 0 0-6 6v3.3l-1.4 2.8a1 1 0 0 0 .9 1.4h13a1 1 0 0 0 .9-1.4L18 12.3V9a6 6 0 0 0-6-6Zm-2 15a2 2 0 0 0 4 0"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {unread > 0 && (
          <span
            key={unread}
            className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-[var(--rx-gold)] ring-2 ring-[var(--rx-bg)] animate-[rx-badge-in_220ms_var(--rx-ease-out)_both]"
            aria-label={`${unread} unread`}
          />
        )}
      </IconButton>
      <NotificationSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function TopNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 bg-[var(--rx-bg)]/85 backdrop-blur-md border-b border-[var(--rx-border)]">
      <div className="mx-auto max-w-screen-lg flex items-center gap-4 px-4 sm:px-6 h-16">
        <Link href="/" className="text-xl font-extrabold tracking-tight" style={{ fontFamily: 'var(--rx-font-display)' }}>
          Raffle<span className="text-[var(--rx-gold)]">X</span>
        </Link>
        <nav className="hidden sm:flex items-center gap-1 ml-4" aria-label="Primary">
          {DESTINATIONS.map((d) => (
            <Link
              key={d.href}
              href={d.href}
              className={cx(
                'rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-[var(--rx-dur-fast)]',
                pathname === d.href
                  ? 'bg-[var(--rx-bg)]/70 shadow-[var(--rx-bevel-in)] text-[var(--rx-text)]'
                  : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] active:translate-y-[1px]',
              )}
            >
              {d.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <BalanceChip />
          <SoundToggle />
          <Bell />
        </div>
      </div>
    </header>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="rx-grain sm:hidden !fixed bottom-0 inset-x-0 z-40 bg-[image:var(--rx-grad-raised)] border-t border-t-[rgba(255,255,255,0.12)] shadow-[0_-8px_24px_rgba(0,0,0,0.55)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[var(--rx-tabbar-h)] px-1.5 py-1.5 gap-1">
        {DESTINATIONS.map((d) => {
          const active = pathname === d.href;
          return (
            <Link
              key={d.href}
              href={d.href}
              className={cx(
                'flex flex-col items-center justify-center gap-0.5 min-h-[var(--rx-touch)] rounded-[var(--rx-radius-sm)] transition-all duration-[var(--rx-dur-fast)]',
                // Active tab reads as pressed INTO the tray
                active ? 'bg-[var(--rx-bg)]/60 shadow-[var(--rx-bevel-in)]' : 'active:translate-y-[1px]',
              )}
            >
              <span className={cx('text-lg transition-transform duration-[var(--rx-dur-fast)]', active && 'scale-110')}>{d.icon}</span>
              <span className={cx('text-[10px] font-semibold', active ? 'text-[var(--rx-gold)]' : 'text-[var(--rx-text-faint)]')}>{d.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
