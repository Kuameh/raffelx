'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk, type LedgerType } from '@rafflex/api-client';
import { Badge, Button, Card, CoinAmount, EmptyState, Sheet, Skeleton, Sparkline, Tabs, toast } from '@rafflex/ui';

const LEDGER_ICON: Record<LedgerType, string> = {
  purchase: '💳',
  entry: '🎮',
  win: '🏆',
  referral: '🤝',
  withdrawal: '📤',
  refund: '↩️',
  promo: '🎁',
};

const GHS_PRESETS = [10, 25, 50, 100];

export default function WalletPage() {
  return (
    <Suspense>
      <WalletContent />
    </Suspense>
  );
}

function WalletContent() {
  const qc = useQueryClient();
  const params = useSearchParams();
  const [buyOpen, setBuyOpen] = useState(params.get('buy') === '1');
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const wallet = useQuery({ queryKey: qk.wallet, queryFn: api.wallet.get });
  const rates = useQuery({ queryKey: qk.rateHistory, queryFn: api.wallet.rateHistory });
  const ledger = useQuery({ queryKey: qk.ledger, queryFn: api.wallet.ledger });
  const withdrawals = useQuery({ queryKey: qk.withdrawals, queryFn: api.wallet.withdrawals });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: qk.wallet });
    qc.invalidateQueries({ queryKey: qk.ledger });
    qc.invalidateQueries({ queryKey: qk.withdrawals });
    qc.invalidateQueries({ queryKey: qk.notifications });
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Wallet
      </h1>

      {/* Balance */}
      <Card glow className="p-5">
        {wallet.isLoading ? (
          <Skeleton className="h-16" />
        ) : wallet.data ? (
          <>
            <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Balance</p>
            <p className="text-4xl font-extrabold tabular-nums mt-1" style={{ fontFamily: 'var(--rx-font-display)' }}>
              {/* key on balance: value changes re-run the pop, marking the money moment */}
              <span key={wallet.data.balance} className="inline-block animate-[rx-pop_180ms_var(--rx-ease-out)]">
                <CoinAmount value={wallet.data.balance} size={26} />
              </span>
            </p>
            <p className="text-sm text-[var(--rx-text-dim)] mt-1">
              ≈ GHS {wallet.data.ghsEstimate.toFixed(2)} at GHS {wallet.data.rate.toFixed(3)}/coin
            </p>
            <div className="flex gap-2 mt-4">
              <Button full onClick={() => setBuyOpen(true)}>
                Buy coins
              </Button>
              <Button variant="secondary" full onClick={() => setWithdrawOpen(true)}>
                Withdraw
              </Button>
            </div>
          </>
        ) : null}
      </Card>

      {/* Rate chart */}
      <Card className="p-4">
        <div className="flex items-baseline justify-between mb-1">
          <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Coin value — 30 days</p>
          {rates.data && (
            <span className="text-sm font-bold tabular-nums">GHS {rates.data[rates.data.length - 1]!.rate.toFixed(3)}</span>
          )}
        </div>
        {rates.data ? (
          <Sparkline data={rates.data.map((r) => r.rate)} width={560} height={90} className="w-full h-auto" />
        ) : (
          <Skeleton className="h-24" />
        )}
        <p className="text-[11px] text-[var(--rx-text-faint)] mt-2">
          The RaffleX coin floats against GHS. Rate updates are published here and in your notifications.
        </p>
      </Card>

      {/* Pending withdrawals */}
      {withdrawals.data && withdrawals.data.length > 0 && (
        <Card className="divide-y divide-[var(--rx-border)]">
          <p className="px-4 pt-3 pb-1 text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Withdrawals</p>
          {withdrawals.data.map((w) => (
            <div key={w.id} className="flex items-center gap-3 px-4 py-3">
              <span aria-hidden>📤</span>
              <div className="flex-1">
                <p className="text-sm font-semibold">GHS {w.ghsAmount.toFixed(2)} → {w.destination}</p>
                <p className="text-xs text-[var(--rx-text-faint)]">{w.coins} coins · {new Date(w.createdAt).toLocaleString()}</p>
              </div>
              <Badge tone={w.status === 'paid' ? 'green' : w.status === 'failed' ? 'red' : 'gold'}>{w.status}</Badge>
            </div>
          ))}
        </Card>
      )}

      {/* Ledger */}
      <section>
        <h2 className="text-lg font-bold mb-2" style={{ fontFamily: 'var(--rx-font-display)' }}>
          Transactions
        </h2>
        {ledger.isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : !ledger.data?.length ? (
          <EmptyState icon="🧾" title="No transactions yet" />
        ) : (
          <Card className="divide-y divide-[var(--rx-border)]">
            {ledger.data.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <span aria-hidden>{LEDGER_ICON[l.type]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{l.note}</p>
                  <p className="text-xs text-[var(--rx-text-faint)]">
                    {new Date(l.createdAt).toLocaleString()}
                    {l.ghsAmount ? ` · GHS ${l.ghsAmount.toFixed(2)}` : ''} · ref {l.ref}
                  </p>
                </div>
                <span className={`text-sm font-bold tabular-nums ${l.coins >= 0 ? 'text-[var(--rx-success)]' : 'text-[var(--rx-text-dim)]'}`}>
                  {l.coins >= 0 ? '+' : ''}
                  {l.coins}
                </span>
              </div>
            ))}
          </Card>
        )}
      </section>

      <BuyCoinsSheet open={buyOpen} onClose={() => setBuyOpen(false)} rate={wallet.data?.rate} onDone={invalidate} />
      <WithdrawSheet open={withdrawOpen} onClose={() => setWithdrawOpen(false)} rate={wallet.data?.rate} balance={wallet.data?.balance ?? 0} onDone={invalidate} />
    </div>
  );
}

/* ---------- Buy coins (mock Paystack) ---------- */
function BuyCoinsSheet({ open, onClose, rate, onDone }: { open: boolean; onClose: () => void; rate?: number; onDone: () => void }) {
  const [ghs, setGhs] = useState(25);
  const [channel, setChannel] = useState('momo');
  const buy = useMutation({
    mutationFn: () => api.wallet.buyCoins(ghs),
    onSuccess: ({ coins, reference }) => {
      toast(`+${coins} coins`, { body: `Paystack ref ${reference}`, tone: 'success' });
      onDone();
      onClose();
    },
    onError: (err) => toast('Payment failed', { body: getApiErrorText(err), tone: 'danger' }),
  });
  const coins = rate ? (ghs / rate).toFixed(1) : '—';

  return (
    <Sheet open={open} onClose={onClose} title="Buy coins">
      <div className="flex flex-col gap-3">
        <Tabs
          items={[
            { value: 'momo', label: '📱 Mobile Money' },
            { value: 'card', label: '💳 Card' },
          ]}
          value={channel}
          onChange={setChannel}
        />
        <div className="grid grid-cols-4 gap-2">
          {GHS_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => setGhs(v)}
              className={`rounded-[var(--rx-radius-sm)] min-h-[var(--rx-touch)] text-sm font-bold border transition-colors ${
                ghs === v ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-transparent' : 'bg-[var(--rx-surface-2)] border-[var(--rx-border-strong)]'
              }`}
            >
              ₵{v}
            </button>
          ))}
        </div>
        <input
          type="number"
          min={5}
          value={ghs}
          onChange={(e) => setGhs(Number(e.target.value))}
          className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] focus:outline-none focus:border-[var(--rx-gold)]"
          aria-label="Amount in GHS"
        />
        <div className="flex items-center justify-between rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] px-4 py-3 text-sm">
          <span className="text-[var(--rx-text-dim)]">You receive</span>
          <span className="font-bold">{coins} coins</span>
        </div>
        <Button full size="lg" loading={buy.isPending} onClick={() => buy.mutate()}>
          Pay GHS {ghs.toFixed(2)} with Paystack
        </Button>
        <p className="text-[11px] text-[var(--rx-text-faint)] text-center">Mock checkout — no real charge in dev mode.</p>
      </div>
    </Sheet>
  );
}

/* ---------- Withdraw ---------- */
function WithdrawSheet({
  open,
  onClose,
  rate,
  balance,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  rate?: number;
  balance: number;
  onDone: () => void;
}) {
  const [coins, setCoins] = useState(50);
  const [channel, setChannel] = useState('momo');
  const [destination, setDestination] = useState('');
  const withdraw = useMutation({
    mutationFn: () => api.wallet.requestWithdrawal(coins, channel as 'momo' | 'bank', destination),
    onSuccess: (w) => {
      toast('Withdrawal requested', { body: `GHS ${w.ghsAmount.toFixed(2)} pending approval.`, tone: 'success' });
      onDone();
      onClose();
    },
    onError: (err) => toast('Withdrawal failed', { body: getApiErrorText(err), tone: 'danger' }),
  });
  const ghs = rate ? (coins * rate * 0.98).toFixed(2) : '—';

  return (
    <Sheet open={open} onClose={onClose} title="Withdraw">
      <div className="flex flex-col gap-3">
        <Tabs
          items={[
            { value: 'momo', label: '📱 Mobile Money' },
            { value: 'bank', label: '🏦 Bank' },
          ]}
          value={channel}
          onChange={setChannel}
        />
        <input
          type="number"
          min={50}
          max={balance}
          value={coins}
          onChange={(e) => setCoins(Number(e.target.value))}
          className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] focus:outline-none focus:border-[var(--rx-gold)]"
          aria-label="Coins to withdraw"
        />
        <input
          type="text"
          placeholder={channel === 'momo' ? 'MoMo number e.g. 024 000 0000' : 'Bank account number'}
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] placeholder:text-[var(--rx-text-faint)] focus:outline-none focus:border-[var(--rx-gold)]"
        />
        <div className="flex items-center justify-between rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] px-4 py-3 text-sm">
          <span className="text-[var(--rx-text-dim)]">You receive (after 2% fee)</span>
          <span className="font-bold">GHS {ghs}</span>
        </div>
        <Button full size="lg" loading={withdraw.isPending} onClick={() => withdraw.mutate()}>
          Request withdrawal
        </Button>
        <p className="text-[11px] text-[var(--rx-text-faint)] text-center">Minimum 50 coins. Large amounts require admin approval.</p>
      </div>
    </Sheet>
  );
}
