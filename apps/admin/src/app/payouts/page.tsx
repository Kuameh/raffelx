'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk } from '@rafflex/api-client';
import { Badge, Button, Card, EmptyState, Skeleton, toast } from '@rafflex/ui';

export default function PayoutsPage() {
  const qc = useQueryClient();
  const withdrawals = useQuery({ queryKey: qk.withdrawals, queryFn: api.wallet.withdrawals });

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => api.admin.approveWithdrawal(id, approve),
    onSuccess: (w) => {
      toast(w.status === 'paid' ? 'Payout approved' : 'Payout rejected', {
        body: w.status === 'paid' ? `GHS ${w.ghsAmount.toFixed(2)} sent via Paystack Transfers.` : 'Coins returned to user.',
        tone: 'success',
      });
      qc.invalidateQueries({ queryKey: qk.withdrawals });
    },
    onError: (e) => toast('Action failed', { body: getApiErrorText(e), tone: 'danger' }),
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Payout approvals
      </h1>
      {withdrawals.isLoading ? (
        <Skeleton className="h-40" />
      ) : !withdrawals.data?.length ? (
        <EmptyState icon="📭" title="No withdrawal requests" body="User cash-out requests appear here for review." />
      ) : (
        <Card className="divide-y divide-[var(--rx-border)]">
          {withdrawals.data.map((w) => (
            <div key={w.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-[180px]">
                <p className="text-sm font-bold">
                  GHS {w.ghsAmount.toFixed(2)} <span className="font-normal text-[var(--rx-text-dim)]">({w.coins} coins)</span>
                </p>
                <p className="text-xs text-[var(--rx-text-faint)]">
                  {w.channel} · {w.destination} · {new Date(w.createdAt).toLocaleString()}
                </p>
              </div>
              <Badge tone={w.status === 'paid' ? 'green' : w.status === 'failed' ? 'red' : 'gold'}>{w.status}</Badge>
              {w.status === 'pending' && (
                <>
                  <Button onClick={() => decide.mutate({ id: w.id, approve: true })} className="min-h-[36px] px-3 text-xs">
                    Approve
                  </Button>
                  <Button variant="danger" onClick={() => decide.mutate({ id: w.id, approve: false })} className="min-h-[36px] px-3 text-xs">
                    Reject
                  </Button>
                </>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
