'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { defineGame, type GamePlayProps, type GameSetupProps } from '@rafflex/game-sdk';
import { Badge, Button, Card, CoinAmount, cx } from '@rafflex/ui';

const ENTRY_COST = 10;
const POOL_MAX = 99; // pick from 1–99, like the lotto slips in the product thread
const PICK_COUNT = 3;
/** Payout multipliers by number of matched balls. */
const PAYOUTS: Record<number, number> = { 3: 100, 2: 10, 1: 2, 0: 0 };
/* Motion (per motion-design): illustrative reveal — staggered ball entrances, ease-out. */
const BALL_STAGGER_MS = 600;
const RESULT_DELAY_MS = PICK_COUNT * BALL_STAGGER_MS + 700;

/* ---------- Setup: the pick slip ---------- */
function PickSlip({ onSubmit, submitting, onExit }: GameSetupProps) {
  const [picks, setPicks] = useState<number[]>([]);

  const toggle = (n: number) =>
    setPicks((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length < PICK_COUNT ? [...p, n] : p));

  const luckyDip = () => {
    const set = new Set<number>();
    while (set.size < PICK_COUNT) set.add(1 + Math.floor(Math.random() * POOL_MAX));
    setPicks([...set]);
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
                ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-[var(--rx-gold-deep)]'
                : 'border-dashed border-[var(--rx-border-strong)] text-[var(--rx-text-faint)]',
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
                'min-h-[44px] rounded-[var(--rx-radius-sm)] text-sm font-semibold tabular-nums transition-colors duration-[var(--rx-dur-fast)]',
                selected
                  ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)]'
                  : 'bg-[var(--rx-surface-2)] text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] disabled:opacity-35',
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
function Draw({ session, outcome, onSettled, onExit }: GamePlayProps) {
  const winning = (outcome.detail?.winning as number[]) ?? [];
  const picks = (outcome.detail?.picks as number[]) ?? [];
  const matches = (outcome.detail?.matches as number) ?? 0;
  const [done, setDone] = useState(false);
  const settledRef = useRef(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setDone(true);
      if (!settledRef.current) {
        settledRef.current = true;
        onSettled(outcome);
      }
    }, RESULT_DELAY_MS);
    return () => clearTimeout(id);
  }, [outcome, onSettled]);

  const matchedSet = useMemo(() => new Set(winning.filter((n) => picks.includes(n))), [winning, picks]);

  return (
    <div className="flex flex-col items-center gap-6 py-4">
      <div className="text-center">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Your slip</p>
        <div className="flex gap-2 justify-center">
          {picks.map((n) => (
            <span
              key={n}
              className={cx(
                'flex items-center justify-center size-11 rounded-full border-2 text-base font-bold tabular-nums',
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
                'flex items-center justify-center size-16 rounded-full text-xl font-bold tabular-nums border-4',
                matchedSet.has(n)
                  ? 'bg-[var(--rx-gold)] text-[var(--rx-text-on-gold)] border-[var(--rx-gold-deep)] shadow-[var(--rx-shadow-glow-gold)]'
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
            href={`/games/${session.gameId}/verify/${session.id}`}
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

export const luckyNumbersGame = defineGame({
  meta: {
    id: 'lucky-numbers',
    name: 'Lucky Numbers',
    tagline: `Pick ${PICK_COUNT} of ${POOL_MAX} — match the draw for up to ×${PAYOUTS[3]}`,
    kind: 'instant',
    category: 'Lotto',
    themeColor: 'var(--rx-green)',
    glyph: '🎱',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each slip costs ${ENTRY_COST} coins.`,
    `Pick ${PICK_COUNT} numbers from 1–${POOL_MAX}, or use Lucky dip.`,
    `The ${PICK_COUNT} winning numbers are drawn from a provably-fair seed committed before your picks are locked in.`,
    `Payouts: match 3 → ×${PAYOUTS[3]}, match 2 → ×${PAYOUTS[2]}, match 1 → ×${PAYOUTS[1]}.`,
  ],
  Setup: PickSlip,
  decideOutcome: (rand, input) => {
    const picks = (input?.picks as number[] | undefined) ?? [];
    const valid =
      picks.length === PICK_COUNT &&
      new Set(picks).size === PICK_COUNT &&
      picks.every((n) => Number.isInteger(n) && n >= 1 && n <= POOL_MAX);
    if (!valid) {
      throw new Error(`Pick exactly ${PICK_COUNT} different numbers between 1 and ${POOL_MAX}.`);
    }
    // Winning numbers depend ONLY on the seeds — never on the player's picks.
    const winning = new Set<number>();
    while (winning.size < PICK_COUNT) winning.add(1 + Math.floor(rand() * POOL_MAX));
    const winArr = [...winning];
    const matches = winArr.filter((n) => picks.includes(n)).length;
    const mult = PAYOUTS[matches] ?? 0;
    return {
      won: mult > 0,
      prizeCoins: Math.round(ENTRY_COST * mult),
      label: matches > 0 ? `Matched ${matches} — ×${mult}` : 'No matches',
      detail: { winning: winArr, picks, matches },
    };
  },
  Play: Draw,
});
