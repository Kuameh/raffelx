'use client';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { Badge, Button, Card, EmptyState, Skeleton, StatTile, toast } from '@rafflex/ui';

export default function ReferralsPage() {
  const summary = useQuery({ queryKey: qk.referralSummary, queryFn: api.referrals.summary });
  const list = useQuery({ queryKey: qk.referrals, queryFn: api.referrals.list });

  const share = async () => {
    if (!summary.data) return;
    const text = `Join me on RaffleX and we both earn coins! ${summary.data.link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'RaffleX', text, url: summary.data.link });
      } catch {
        /* user dismissed */
      }
    } else {
      await navigator.clipboard.writeText(text);
      toast('Copied invite link', { tone: 'success' });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Invite & earn 🤝
      </h1>
      <p className="text-sm text-[var(--rx-text-dim)]">You and your friend both get coins when they join and play.</p>

      <Card glow className="p-5 text-center">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Your code</p>
        {summary.data ? (
          <p className="text-3xl font-extrabold tracking-widest mt-1 text-[var(--rx-gold)]" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {summary.data.code}
          </p>
        ) : (
          <Skeleton className="h-9 w-40 mx-auto mt-1" />
        )}
        <div className="flex gap-2 mt-4">
          <Button
            variant="secondary"
            full
            onClick={async () => {
              if (!summary.data) return;
              await navigator.clipboard.writeText(summary.data.link);
              toast('Link copied', { tone: 'success' });
            }}
          >
            Copy link
          </Button>
          <Button full onClick={share}>
            Share
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Invited" value={summary.data?.invited ?? '—'} />
        <StatTile label="Qualified" value={summary.data?.qualified ?? '—'} />
        <StatTile label="Earned" value={summary.data ? `${summary.data.earnedCoins}` : '—'} tone="gold" sub="coins" />
      </div>

      <section>
        <h2 className="text-lg font-bold mb-2" style={{ fontFamily: 'var(--rx-font-display)' }}>
          Referral history
        </h2>
        {list.isLoading ? (
          <Skeleton className="h-32" />
        ) : !list.data?.length ? (
          <EmptyState icon="🤷" title="No referrals yet" body="Share your code to start earning." />
        ) : (
          <Card className="divide-y divide-[var(--rx-border)]">
            {list.data.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1">
                  <p className="text-sm font-semibold">{r.referredName}</p>
                  <p className="text-xs text-[var(--rx-text-faint)]">{new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <Badge tone={r.status === 'rewarded' ? 'green' : r.status === 'qualified' ? 'gold' : 'neutral'}>{r.status}</Badge>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
