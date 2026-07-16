'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk } from '@rafflex/api-client';
import { Button, Card, Skeleton, Sparkline, toast } from '@rafflex/ui';

export default function CoinRatePage() {
  const qc = useQueryClient();
  const rates = useQuery({ queryKey: qk.rateHistory, queryFn: api.wallet.rateHistory });
  const [next, setNext] = useState('');

  const setRate = useMutation({
    mutationFn: (rate: number) => api.admin.setRate(rate),
    onSuccess: (r) => {
      toast('Rate published', { body: `1 coin = GHS ${r.rate.toFixed(3)}. Users have been notified.`, tone: 'success' });
      setNext('');
      qc.invalidateQueries({ queryKey: qk.rateHistory });
      qc.invalidateQueries({ queryKey: qk.rate });
      qc.invalidateQueries({ queryKey: qk.wallet });
    },
    onError: (e) => toast('Could not set rate', { body: getApiErrorText(e), tone: 'danger' }),
  });

  const current = rates.data?.[rates.data.length - 1]?.rate;

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Coin rate engine
      </h1>
      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Current rate</p>
        <p className="text-3xl font-extrabold tabular-nums" style={{ fontFamily: 'var(--rx-font-display)' }}>
          {current ? `GHS ${current.toFixed(3)}` : '—'}
          <span className="text-sm font-normal text-[var(--rx-text-dim)]"> / coin</span>
        </p>
        {rates.data ? <Sparkline data={rates.data.map((r) => r.rate)} width={560} height={90} className="w-full h-auto mt-2" /> : <Skeleton className="h-20 mt-2" />}
      </Card>

      <Card className="p-4 flex flex-col gap-3">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Publish new rate (manual mode)</p>
        <input
          type="number"
          step="0.001"
          min="0.001"
          placeholder="e.g. 0.900"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] focus:outline-none focus:border-[var(--rx-gold)]"
          aria-label="New rate in GHS per coin"
        />
        <Button
          loading={setRate.isPending}
          disabled={!next}
          onClick={() => {
            if (window.confirm(`Publish 1 coin = GHS ${Number(next).toFixed(3)}? All users are notified.`)) {
              setRate.mutate(Number(next));
            }
          }}
        >
          Publish rate
        </Button>
        <p className="text-[11px] text-[var(--rx-text-faint)]">
          Scheduled and algorithmic modes are specced in BACKEND_API_SPEC.md. Every change is broadcast to users and logged.
        </p>
      </Card>
    </div>
  );
}
