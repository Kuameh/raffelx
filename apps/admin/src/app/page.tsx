'use client';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { Card, Skeleton, Sparkline, StatTile } from '@rafflex/ui';

export default function AdminDashboard() {
  const stats = useQuery({ queryKey: qk.adminStats, queryFn: api.admin.stats });
  const rates = useQuery({ queryKey: qk.rateHistory, queryFn: api.wallet.rateHistory });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Dashboard
      </h1>
      {stats.isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : stats.data ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <StatTile label="Users" value={stats.data.totalUsers.toLocaleString()} />
          <StatTile label="Coins circulating" value={stats.data.coinsInCirculation.toLocaleString()} tone="gold" />
          <StatTile label="Revenue" value={`₵${stats.data.revenueGhs.toLocaleString()}`} />
          <StatTile label="Pending payouts" value={stats.data.pendingWithdrawals} sub="awaiting review" />
          <StatTile label="Active games" value={stats.data.activeGames} />
        </div>
      ) : null}

      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Coin rate — 30 days</p>
        {rates.data ? <Sparkline data={rates.data.map((r) => r.rate)} width={900} height={120} className="w-full h-auto" /> : <Skeleton className="h-28" />}
      </Card>

      <p className="text-xs text-[var(--rx-text-faint)]">
        RBAC, user management, referral campaigns, CMS and audit logs are specced in docs/BACKEND_API_SPEC.md — this shell covers the
        surfaces the mock backend supports.
      </p>
    </div>
  );
}
