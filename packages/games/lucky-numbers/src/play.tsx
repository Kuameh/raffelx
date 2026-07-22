'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GamePlayProps, GameSetupProps } from '@rafflex/game-sdk';
import { Badge, Button, Card, CoinAmount, cx } from '@rafflex/ui';
import { useSound } from '@rafflex/sound';
import { ENTRY_COST, POOL_MAX, PICK_COUNT } from './logic';

/* Motion (per motion-design): illustrative reveal — staggered ball entrances, ease-out. */
const BALL_STAGGER_MS = 600;
const RESULT_DELAY_MS = PICK_COUNT * BALL_STAGGER_MS + 700;

/* ---------- Setup: the pick slip ---------- */
export function PickSlip({ onSubmit, submitting, onExit }: GameSetupProps) {
  const [picks, setPicks] = useState<number[]>([]);
  const { play } = useSound();

  const toggle = (n: number) =>
    setPicks((p) => {
      if (p.includes(n)) {
        play('deselect');
        return p.filter((x) => x !== n);
      }
      if (p.length < PICK_COUNT) {
        play('select', { transpose: p.length * 2 }); // climbs as the slip fills
        return [...p, n];
      }
      play('error');
      return p;
    });

  const luckyDip = () => {
    const set = new Set<number>();
    while (set.size < PICK_COUNT) set.add(1 + Math.floor(Math.random() * POOL_MAX));
    setPicks([...set]);
    [...set].forEach((_, i) => setTimeout(() => play('select', { transpose: i * 2 }), i * 80));
  };

  return (
    <div className="flex flex-col gap-4 py-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--rx-text-dim)]">
          Pick <span className="font-bold text-[var(--rx-text)]">{PICK_COUNT} numbers</span> from 1–{POOL_MAX}
        </p>
        <Button variant="secondary" onClick={luckyDip} className="min-h-[38px] px-4 text-sm">
          🎲 Lucky dip
        </Button>
      </div>

      {/* Selected slip */}
      <div className="flex items-center justify-center gap-3">
        {Array.from({ length: PICK_COUNT }, (_, i) => (
          <div
            key={i}
            className={cx(
              'flex items-center justify-center size-14 rounded-full border-2 text-lg font-bold tabular-nums',
              picks[i] !== undefined
                ? 'rx-gloss bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-[var(--rx-gold-deep)] shadow-[0_4px_10px_rgba(0,0,0,0.4)]'
                : 'border-dashed border-[var(--rx-border-strong)] text-[var(--rx-text-faint)] shadow-[var(--rx-bevel-in)]',
            )}
            style={{ fontFamily: 'var(--rx-font-display)' }}
          >
            {picks[i] ?? '?'}
          </div>
        ))}
      </div>

      {/* Number grid */}
      <div className="grid grid-cols-6 gap-1.5 max-h-[300px] overflow-y-auto rounded-[var(--rx-radius-md)] border border-[var(--rx-border)] p-2 bg-[var(--rx-surface)]">
        {Array.from({ length: POOL_MAX }, (_, i) => i + 1).map((n) => {
          const selected = picks.includes(n);
          const disabled = !selected && picks.length >= PICK_COUNT;
          return (
            <button
              key={n}
              onClick={() => toggle(n)}
              disabled={disabled}
              aria-pressed={selected}
              className={cx(
                // Physical number keys: raised at rest, travel down when pressed
                'min-h-[44px] rounded-[var(--rx-radius-sm)] text-sm font-semibold tabular-nums rx-pressable',
                selected
                  ? 'rx-gloss bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] shadow-[var(--rx-bevel-in)]'
                  : 'bg-[image:var(--rx-grad-raised)] text-[var(--rx-text-dim)] shadow-[var(--rx-bevel-out)] hover:text-[var(--rx-text)] active:translate-y-[1px] active:shadow-[var(--rx-bevel-in)] disabled:opacity-35',
              )}
            >
              {n}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" onClick={onExit}>
          Cancel
        </Button>
        <Button
          full
          disabled={picks.length !== PICK_COUNT}
          loading={submitting}
          onClick={() => onSubmit({ picks: [...picks].sort((a, b) => a - b) })}
        >
          Play slip for {ENTRY_COST} coins
        </Button>
      </div>
    </div>
  );
}

/* ---------- Play: the draw ---------- */
export function Draw({ session, outcome, onSettled, onExit }: GamePlayProps) {
  const winning = (outcome.detail?.winning as number[]) ?? [];
  const picks = (outcome.detail?.picks as number[]) ?? [];
  const matches = (outcome.detail?.matches as number) ?? 0;
  const [done, setDone] = useState(false);
  const settledRef = useRef(false);
  const { play } = useSound();

  const matchedSet = useMemo(() => new Set(winning.filter((n) => picks.includes(n))), [winning, picks]);

  // Choreograph each ball landing (pitched ascending), a bright ping on matches,
  // then the tiered result once every ball is down.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    winning.forEach((n, i) => {
      const landAt = i * BALL_STAGGER_MS + 400; // ~end of the 500ms ball-in
      timers.push(setTimeout(() => play('ballDrop', { transpose: i * 2 }), landAt));
      if (matchedSet.has(n)) timers.push(setTimeout(() => play('ballMatch', { transpose: i }), landAt + 160));
    });
    timers.push(
      setTimeout(() => {
        setDone(true);
        if (!settledRef.current) {
          settledRef.current = true;
          if (outcome.won) {
            play(outcome.prizeCoins >= 300 ? 'winBig' : 'winSmall');
            const pings = Math.min(6, 3 + Math.floor(Math.log10(outcome.prizeCoins + 1)));
            for (let k = 0; k < pings; k++) timers.push(setTimeout(() => play('coin', { transpose: k, gain: 0.7 }), 120 + k * 70));
          } else {
            play('lose');
          }
          onSettled(outcome);
        }
      }, RESULT_DELAY_MS),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome, onSettled]);

  return (
    <div className="flex flex-col items-center gap-6 py-4">
      <div className="text-center">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Your slip</p>
        <div className="flex gap-2 justify-center">
          {picks.map((n) => (
            <span
              key={n}
              className={cx(
                'rx-gloss flex items-center justify-center size-11 rounded-full border-2 text-base font-bold tabular-nums shadow-[0_4px_8px_rgba(0,0,0,0.4)]',
                matchedSet.has(n) && done
                  ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-[var(--rx-gold-deep)]'
                  : 'bg-[var(--rx-surface-2)] border-[var(--rx-border-strong)]',
              )}
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      <div className="text-center">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Winning numbers</p>
        <div className="flex gap-3 justify-center">
          {winning.map((n, i) => (
            <span
              key={n}
              className={cx(
                // Drawn lotto balls: specular gloss + drop onto the felt
                'rx-gloss flex items-center justify-center size-16 rounded-full text-xl font-bold tabular-nums border-4 shadow-[0_8px_16px_rgba(0,0,0,0.45)]',
                matchedSet.has(n)
                  ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-[var(--rx-gold-deep)] shadow-[0_8px_16px_rgba(0,0,0,0.45),var(--rx-shadow-glow-gold)]'
                  : 'bg-[var(--rx-surface-3)] border-[var(--rx-border-strong)]',
              )}
              style={{
                fontFamily: 'var(--rx-font-display)',
                animation: `rx-ball-in 500ms var(--rx-ease-out) both`,
                animationDelay: `${i * BALL_STAGGER_MS}ms`,
              }}
            >
              {n}
            </span>
          ))}
        </div>
      </div>
      <style>{`@keyframes rx-ball-in { from { transform: translateY(-28px) scale(0.5); opacity: 0; } to { transform: translateY(0) scale(1); opacity: 1; } }`}</style>

      {done && (
        <Card glow={outcome.won} className="w-full max-w-sm p-5 text-center animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)]">
          <p className="text-2xl mb-1">{outcome.won ? '🎉' : '🎱'}</p>
          <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {matches > 0 ? `You matched ${matches} number${matches > 1 ? 's' : ''}!` : 'No matches this draw'}
          </p>
          {outcome.won ? (
            <CoinAmount value={outcome.prizeCoins} signed className="mt-1 text-[var(--rx-gold)]" size={18} />
          ) : (
            <p className="text-sm text-[var(--rx-text-dim)] mt-1">Better luck on the next slip.</p>
          )}
          <div className="flex gap-2 mt-4">
            <Button variant="secondary" full onClick={onExit}>
              Back
            </Button>
            <Button full onClick={onExit}>
              New slip
            </Button>
          </div>
          <a
            href={`/games/${session.gameId}/verify?session=${session.id}`}
            className="block mt-3 text-xs text-[var(--rx-text-faint)] underline underline-offset-2"
          >
            Verify fairness of this draw
          </a>
        </Card>
      )}
      {!done && <Badge tone="gold">Drawing…</Badge>}
    </div>
  );
}
