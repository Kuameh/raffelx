'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameShowcaseProps } from '@rafflex/game-sdk';
import { Badge, Button, Card, CoinAmount, cx } from '@rafflex/ui';
import { PRIZES, ENTRY_COST, type WheelPrize } from './logic';
import { PrizeArt } from './art';

function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Count-up ticker for the jackpot figure. */
function useCountUp(target: number | undefined) {
  const [value, setValue] = useState(target ?? 0);
  const fromRef = useRef(0);
  useEffect(() => {
    if (target == null) return;
    if (prefersReduced()) {
      setValue(target);
      return;
    }
    const from = Math.max(0, target - 600);
    fromRef.current = from;
    const start = performance.now();
    const dur = 1100;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

/** Merge the two "miss" slices into one display row; order best → worst. */
function useGallery() {
  return useMemo(() => {
    const total = PRIZES.reduce((s, p) => s + p.weight, 0);
    const byLabel = new Map<string, { prize: WheelPrize; weight: number }>();
    for (const prize of PRIZES) {
      const found = byLabel.get(prize.label);
      if (found) found.weight += prize.weight;
      else byLabel.set(prize.label, { prize, weight: prize.weight });
    }
    const rank: Record<string, number> = { jackpot: 0, physical: 1, cash: 2, coins: 3, miss: 4 };
    return [...byLabel.values()]
      .map((e) => ({ prize: e.prize, pct: (e.weight / total) * 100 }))
      .sort((a, b) => {
        const r = rank[a.prize.kind]! - rank[b.prize.kind]!;
        if (r !== 0) return r;
        return (b.prize.coins ?? b.prize.valueGhs ?? 0) - (a.prize.coins ?? a.prize.valueGhs ?? 0);
      });
  }, []);
}

function formatCountdown(iso: string | null | undefined) {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'now';
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function SpinShowcase({ context, balance, canPlay, onPlay }: GameShowcaseProps) {
  const jackpot = useCountUp(context?.jackpotCoins);
  const gallery = useGallery();
  const streak = context?.streak ?? 0;
  const freeReady = context?.freeSpinAvailable;
  const canAfford = balance == null || balance >= ENTRY_COST || freeReady;

  return (
    <div className="flex flex-col gap-4">
      {/* Jackpot hero */}
      <Card glow className="rx-grain relative overflow-hidden p-5 text-center">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--rx-gold)] font-bold">Progressive jackpot</p>
        <div className="flex items-center justify-center gap-2 mt-1">
          <span className="text-4xl font-extrabold tabular-nums text-[var(--rx-gold)]" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {jackpot.toLocaleString()}
          </span>
          <span className="text-sm text-[var(--rx-text-dim)] font-semibold">coins</span>
        </div>
        <p className="text-xs text-[var(--rx-text-faint)] mt-1">Grows with every spin until someone lands it.</p>
      </Card>

      {/* Free spin + streak strip */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-3.5 flex flex-col gap-1">
          <span className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Daily free spin</span>
          {freeReady ? (
            <span className="text-sm font-bold text-[var(--rx-green)]">Ready now 🎁</span>
          ) : (
            <span className="text-sm font-semibold text-[var(--rx-text-dim)]">In {formatCountdown(context?.nextFreeSpinAt)}</span>
          )}
        </Card>
        <Card className="p-3.5 flex flex-col gap-1">
          <span className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">Your streak</span>
          <span className={cx('text-sm font-bold', streak > 1 ? 'text-[var(--rx-red)]' : 'text-[var(--rx-text-dim)]')}>
            {streak > 0 ? `🔥 ${streak} day${streak > 1 ? 's' : ''}` : 'Spin to start'}
          </span>
        </Card>
      </div>

      {/* Prize gallery */}
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">What you can win · live odds</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {gallery.map(({ prize, pct }) => (
            <Card key={prize.label} className="p-3 flex flex-col items-center text-center gap-1.5">
              <div className="w-14 h-14 flex items-center justify-center">
                <PrizeArt art={prize.art} size={54} />
              </div>
              <p className="text-xs font-semibold leading-tight text-[var(--rx-text)]">{prize.label}</p>
              {prize.kind === 'coins' && prize.coins ? (
                <CoinAmount value={prize.coins} size={12} className="text-xs" />
              ) : prize.valueGhs ? (
                <span className="text-[11px] text-[var(--rx-text-dim)]">~GHS {prize.valueGhs.toLocaleString()}</span>
              ) : prize.kind === 'jackpot' ? (
                <span className="text-[11px] text-[var(--rx-gold)] font-semibold">the whole pool</span>
              ) : (
                <span className="text-[11px] text-[var(--rx-text-faint)]">—</span>
              )}
              <Badge tone={prize.kind === 'jackpot' || prize.kind === 'physical' ? 'gold' : 'neutral'} className="mt-0.5">
                {pct >= 1 ? `${pct.toFixed(0)}%` : `${pct.toFixed(1)}%`}
              </Badge>
            </Card>
          ))}
        </div>
      </div>

      {/* Sticky-ish CTA */}
      <div className="sticky bottom-[calc(var(--rx-tabbar-h)+12px)] sm:bottom-4 z-10">
        <Button size="lg" full disabled={!canPlay || !canAfford} onClick={onPlay}>
          {!canAfford ? (
            'Not enough coins to spin'
          ) : freeReady ? (
            '🎁 Take your free spin'
          ) : (
            <>
              Spin for <CoinAmount value={ENTRY_COST} className="text-inherit" size={15} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
