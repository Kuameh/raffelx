'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { Card, CoinAmount, Skeleton, Sparkline, Button } from '@rafflex/ui';
import { useAuthStore } from '@/lib/auth-store';
import { GameCard } from '@/components/game-card';

export default function HomePage() {
  const { user, status } = useAuthStore();
  const games = useQuery({ queryKey: qk.games, queryFn: api.games.list });
  const winners = useQuery({ queryKey: qk.winners, queryFn: api.winners.feed });
  const rates = useQuery({ queryKey: qk.rateHistory, queryFn: api.wallet.rateHistory });

  const featured = games.data?.filter((g) => g.featured && g.status === 'live') ?? [];
  const latestRate = rates.data?.[rates.data.length - 1]?.rate;

  return (
    <div className="flex flex-col gap-6">
      {/* Hero */}
      <section className="pt-2">
        <h1 className="text-3xl font-extrabold leading-tight" style={{ fontFamily: 'var(--rx-font-display)' }}>
          {status === 'authed' ? (
            <>
              Akwaaba, <span className="text-[var(--rx-gold)]">{user?.name.split(' ')[0]}</span> 👋
            </>
          ) : (
            <>
              Play. Win. <span className="text-[var(--rx-gold)]">Cash out.</span>
            </>
          )}
        </h1>
        <p className="text-sm text-[var(--rx-text-dim)] mt-1">
          Instant games and skill contests — every win pays in coins with real GHS value.
        </p>
        {status === 'guest' && (
          <div className="flex gap-2 mt-4">
            <Link href="/register">
              <Button>Create free account</Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary">Sign in</Button>
            </Link>
          </div>
        )}
      </section>

      {/* Winners ticker */}
      <section aria-label="Recent winners" className="overflow-hidden rounded-full bg-[var(--rx-surface)] border border-[var(--rx-border)] py-2">
        {winners.data ? (
          <div className="flex gap-8 whitespace-nowrap w-max animate-[rx-marquee_30s_linear_infinite]">
            {[...winners.data, ...winners.data].map((w, i) => (
              <span key={`${w.id}-${i}`} className="text-xs text-[var(--rx-text-dim)] px-2">
                🏆 <b className="text-[var(--rx-text)]">{w.name}</b> won <b className="text-[var(--rx-gold)]">{w.prizeCoins} coins</b> on {w.gameName}
              </span>
            ))}
          </div>
        ) : (
          <Skeleton className="h-4 mx-4" />
        )}
      </section>

      {/* Featured games */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            Featured games
          </h2>
          <Link href="/games" className="text-xs font-semibold text-[var(--rx-gold)]">
            See all →
          </Link>
        </div>
        {games.isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {featured.map((g, i) => (
              <div key={g.id} className="animate-[rx-rise_240ms_var(--rx-ease-out)_both]" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <GameCard game={g} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Coin rate */}
      <section>
        <Card className="p-4 flex items-center gap-4">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">RaffleX coin value</p>
            <p className="text-xl font-bold tabular-nums" style={{ fontFamily: 'var(--rx-font-display)' }}>
              {latestRate ? `GHS ${latestRate.toFixed(3)}` : '—'}
              <span className="text-xs font-normal text-[var(--rx-text-dim)]"> / coin</span>
            </p>
            <Link href="/wallet" className="text-xs text-[var(--rx-gold)] font-semibold">
              View rate history →
            </Link>
          </div>
          {rates.data && <Sparkline data={rates.data.map((r) => r.rate)} width={120} height={44} />}
        </Card>
      </section>

      {/* Invite */}
      {status === 'authed' && (
        <Link href="/referrals">
          <Card className="p-4 flex items-center gap-3">
            <span className="text-2xl" aria-hidden>
              🤝
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold">Invite friends, earn coins</p>
              <p className="text-xs text-[var(--rx-text-dim)]">You both get rewarded when they join and play.</p>
            </div>
            <span className="text-[var(--rx-gold)]">→</span>
          </Card>
        </Link>
      )}

      {/* Trust strip */}
      <section className="grid grid-cols-3 gap-2 text-center">
        {[
          ['🔒', 'Provably fair draws'],
          ['⚡', 'Instant coin payouts'],
          ['📈', 'Transparent coin rate'],
        ].map(([icon, label]) => (
          <div key={label} className="rounded-[var(--rx-radius-md)] bg-[var(--rx-surface)] border border-[var(--rx-border)] px-2 py-3">
            <p className="text-lg" aria-hidden>
              {icon}
            </p>
            <p className="text-[11px] text-[var(--rx-text-dim)] mt-1">{label}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
