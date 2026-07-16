'use client';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { Card, CoinAmount, EmptyState, Skeleton } from '@rafflex/ui';

export default function WinnersPage() {
  const { data, isLoading } = useQuery({ queryKey: qk.winners, queryFn: api.winners.feed });
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Recent winners 🏆
      </h1>
      <p className="text-sm text-[var(--rx-text-dim)]">Real results from across the platform, updated live.</p>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : !data?.length ? (
        <EmptyState icon="🏆" title="No winners yet" body="Someone has to be first — maybe you?" />
      ) : (
        <Card className="divide-y divide-[var(--rx-border)]">
          {data.map((w) => (
            <div key={w.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xl" aria-hidden>
                🎉
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{w.name}</p>
                <p className="text-xs text-[var(--rx-text-faint)]">
                  {w.gameName} · {new Date(w.at).toLocaleString()}
                </p>
              </div>
              <CoinAmount value={w.prizeCoins} signed className="text-[var(--rx-gold)]" />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
