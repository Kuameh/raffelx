'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GamePlayProps } from '@rafflex/game-sdk';
import { Badge, Button, Card, CoinAmount, cx } from '@rafflex/ui';
import { useSound, scheduleSpinTicks } from '@rafflex/sound';
import { PRIZES, SEG_ANGLE, SPIN_MS, WINDUP_MS, SPIN_EASE, BIG_WIN_COINS, type PrizeKind } from './logic';
import { PrizeArt } from './art';
import { Confetti } from './confetti';

const R = 130;
const C = 140; // svg center (viewBox 280)
// Control points of SPIN_EASE ('cubic-bezier(0.16, 0.86, 0.22, 1)') — used to
// time the peg ticks to the wheel's real, easing-driven velocity.
const SPIN_EASE_POINTS: [number, number, number, number] = [0.16, 0.86, 0.22, 1];

type Phase = 'ready' | 'winding' | 'spinning' | 'done';

/** Neighbouring segments of the landed one — used to detect a "so close" near-miss. */
function isNearMiss(segment: number): boolean {
  const n = PRIZES.length;
  const big = (k: PrizeKind) => k === 'jackpot' || k === 'physical' || k === 'cash';
  return big(PRIZES[(segment + 1) % n]!.kind) || big(PRIZES[(segment - 1 + n) % n]!.kind);
}

function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function segmentTextColor(color: string) {
  return color === '#3a3016' || color === '#4a2a16' ? '#ffd873' : '#f4f5f9';
}

export function Wheel({ session, outcome, onSettled, onExit, onReplay, replayPending, context, sessionSummary }: GamePlayProps) {
  const segment = (outcome.detail?.segment as number) ?? 0;
  const kind = (outcome.detail?.kind as PrizeKind) ?? 'miss';
  const prize = PRIZES[segment]!;
  const [phase, setPhase] = useState<Phase>('ready');
  const [rotation, setRotation] = useState(0);
  const settledRef = useRef(false);
  const reduced = prefersReduced();
  const { play } = useSound();

  // Land the winning segment's center under the top pointer after several turns.
  const finalRotation = 6 * 360 + (360 - (segment * SEG_ANGLE + SEG_ANGLE / 2));

  const startSpin = useCallback(() => {
    setPhase((p) => {
      if (p !== 'ready') return p;
      play('whoosh'); // the launch
      return 'winding';
    });
  }, [play]);

  // A replay (spins already happened this sitting) auto-launches — one-tap re-spins.
  const isReplay = (sessionSummary?.spins ?? 0) > 0;
  useEffect(() => {
    if (isReplay && phase === 'ready') {
      const id = setTimeout(startSpin, 240);
      return () => clearTimeout(id);
    }
  }, [isReplay, phase, startSpin]);

  // Wind-up (small counter-rotation) → spin. Reduced motion skips the drama.
  useEffect(() => {
    if (phase !== 'winding') return;
    if (reduced) {
      setRotation(finalRotation);
      setPhase('spinning');
      return;
    }
    setRotation(-10);
    const id = setTimeout(() => {
      setRotation(finalRotation);
      setPhase('spinning');
    }, WINDUP_MS);
    return () => clearTimeout(id);
  }, [phase, reduced, finalRotation]);

  // Ride the peg ticks along the wheel's real velocity — the satisfying part.
  useEffect(() => {
    if (phase !== 'spinning' || reduced) return;
    return scheduleSpinTicks({
      play,
      totalDegrees: finalRotation + 10, // from the -10 wind-up position
      segmentDegrees: SEG_ANGLE,
      durationMs: SPIN_MS,
      ease: SPIN_EASE_POINTS,
    });
  }, [phase, reduced, play, finalRotation]);

  // Settle once the spin transition completes — then play the tiered outcome.
  useEffect(() => {
    if (phase !== 'spinning') return;
    const dur = reduced ? 200 : SPIN_MS + 200;
    const id = setTimeout(() => {
      setPhase('done');
      if (!settledRef.current) {
        settledRef.current = true;
        celebrate();
        onSettled(outcome);
      }
    }, dur);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reduced, onSettled, outcome]);

  // The emotional payoff, tiered by prize size (see recipes for the shapes).
  const celebrate = useCallback(() => {
    const big = kind === 'jackpot' || kind === 'physical' || kind === 'cash' || (kind === 'coins' && outcome.prizeCoins >= BIG_WIN_COINS);
    if (kind === 'jackpot') {
      play('jackpot');
    } else if (!outcome.won) {
      play(isNearMiss(segment) ? 'nearMiss' : 'lose');
    } else if (big) {
      play('winBig');
    } else {
      play('winSmall');
    }
    // Coin payout: a short ascending shower scaled (loosely) to the amount won.
    if (outcome.prizeCoins > 0) {
      const pings = Math.min(8, 3 + Math.floor(Math.log10(outcome.prizeCoins + 1) * 2));
      const base = big ? 260 : 180;
      for (let i = 0; i < pings; i++) {
        setTimeout(() => play('coin', { transpose: i, gain: 0.7 }), base + i * 70);
      }
    }
  }, [kind, outcome.won, outcome.prizeCoins, segment, play]);

  const spinning = phase === 'winding' || phase === 'spinning';
  const jackpot = context?.jackpotCoins;
  const streak = context?.streak ?? 0;
  const freeReady = context?.freeSpinAvailable;

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      {/* status strip: session tally · streak · free spin */}
      <div className="flex items-center gap-2 flex-wrap justify-center text-xs">
        {sessionSummary && sessionSummary.spins > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rx-bg)] shadow-[var(--rx-bevel-in)] px-3 py-1.5">
            <span className="text-[var(--rx-text-faint)]">This session</span>
            <CoinAmount value={sessionSummary.wonCoins} signed size={13} className="text-[var(--rx-gold)]" />
            <span className="text-[var(--rx-text-faint)]">· {sessionSummary.spins} spins</span>
          </span>
        )}
        {streak > 1 && <Badge tone="red">🔥 {streak}-day streak</Badge>}
        {freeReady && phase === 'ready' && !isReplay && <Badge tone="green">Free spin ready</Badge>}
      </div>

      <div className="relative">
        {/* pointer */}
        <svg width="30" height="24" viewBox="0 0 30 24" className="absolute left-1/2 -translate-x-1/2 -top-2 z-20 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" aria-hidden>
          <path d="M15 24 3 0h24L15 24Z" fill="var(--rx-gold)" stroke="var(--rx-gold-deep)" strokeWidth="1.5" />
        </svg>

        <div
          style={{
            transform: `rotate(${rotation}deg)`,
            transition:
              phase === 'winding'
                ? `transform ${WINDUP_MS}ms ease-in`
                : phase === 'spinning'
                  ? `transform ${reduced ? 200 : SPIN_MS}ms ${SPIN_EASE}`
                  : undefined,
            willChange: spinning ? 'transform' : undefined,
          }}
        >
          <svg width="288" height="288" viewBox="0 0 280 280" role="img" aria-label="Prize wheel">
            <defs>
              <radialGradient id="rx-wheel-gloss" cx="0.5" cy="0.3" r="0.75">
                <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
                <stop offset="0.5" stopColor="#fff" stopOpacity="0.06" />
                <stop offset="0.72" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity="0.28" />
              </radialGradient>
              <linearGradient id="rx-wheel-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffd873" />
                <stop offset="0.5" stopColor="#d99a1b" />
                <stop offset="1" stopColor="#8f6208" />
              </linearGradient>
            </defs>
            <circle cx={C} cy={C} r={R + 9} fill="var(--rx-surface-3)" stroke="url(#rx-wheel-rim)" strokeWidth="7" />

            {PRIZES.map((p, i) => {
              const a0 = ((i * SEG_ANGLE - 90) * Math.PI) / 180;
              const a1 = (((i + 1) * SEG_ANGLE - 90) * Math.PI) / 180;
              const p0 = [C + R * Math.cos(a0), C + R * Math.sin(a0)];
              const p1 = [C + R * Math.cos(a1), C + R * Math.sin(a1)];
              const midDeg = (i + 0.5) * SEG_ANGLE;
              return (
                <g key={p.id}>
                  <path d={`M${C},${C} L${p0[0]},${p0[1]} A${R},${R} 0 0 1 ${p1[0]},${p1[1]} Z`} fill={p.color} stroke="var(--rx-bg)" strokeWidth="1.5" />
                  {/* art + short label radiating outward */}
                  <g transform={`rotate(${midDeg} ${C} ${C})`}>
                    <g transform={`translate(${C - 13} ${C - R + 12})`}>
                      <svg width="26" height="26" viewBox="0 0 64 64" overflow="visible">
                        <PrizeArt art={p.art} size={26} />
                      </svg>
                    </g>
                    <text
                      x={C}
                      y={C - R + 52}
                      textAnchor="middle"
                      fontSize={p.short.length > 4 ? 9 : 11}
                      fontWeight="800"
                      fill={segmentTextColor(p.color)}
                      fontFamily="Bricolage Grotesque, sans-serif"
                    >
                      {p.short}
                    </text>
                  </g>
                </g>
              );
            })}

            <circle cx={C} cy={C} r={R} fill="url(#rx-wheel-gloss)" pointerEvents="none" />
            {/* rivets */}
            {PRIZES.map((_, i) => {
              const a = ((i * SEG_ANGLE - 90) * Math.PI) / 180;
              return <circle key={i} cx={C + (R + 4) * Math.cos(a)} cy={C + (R + 4) * Math.sin(a)} r="3" fill="#ffd873" stroke="#8f6208" strokeWidth="1" />;
            })}
            {/* hub — shows the live jackpot */}
            <circle cx={C} cy={C} r="34" fill="url(#rx-wheel-rim)" stroke="var(--rx-gold-deep)" strokeWidth="2" />
            <circle cx={C} cy={C - 5} r="26" fill="rgba(255,255,255,0.16)" />
            <text x={C} y={C - 4} textAnchor="middle" fontSize="9" fontWeight="800" fill="var(--rx-text-on-gold)" letterSpacing="0.05em">
              JACKPOT
            </text>
            <text x={C} y={C + 12} textAnchor="middle" fontSize="15" fontWeight="900" fill="var(--rx-text-on-gold)" fontFamily="Bricolage Grotesque, sans-serif">
              {jackpot ? jackpot.toLocaleString() : '—'}
            </text>
          </svg>
        </div>
      </div>

      {phase !== 'done' ? (
        <Button size="lg" onClick={startSpin} loading={spinning} className="min-w-[220px]">
          {spinning ? 'Spinning…' : freeReady && !isReplay ? '🎁 FREE SPIN' : 'SPIN'}
        </Button>
      ) : (
        <ResultOverlay
          prizeKind={kind}
          outcome={outcome}
          session={session}
          onReplay={onReplay}
          replayPending={replayPending}
          onExit={onExit}
          freeReady={freeReady}
        />
      )}
    </div>
  );
}

/* ---------- result: tiered celebration ---------- */
function ResultOverlay({
  prizeKind,
  outcome,
  session,
  onReplay,
  replayPending,
  onExit,
  freeReady,
}: {
  prizeKind: PrizeKind;
  outcome: GamePlayProps['outcome'];
  session: GamePlayProps['session'];
  onReplay?: () => void;
  replayPending?: boolean;
  onExit: () => void;
  freeReady?: boolean;
}) {
  const art = (outcome.detail?.art as string) ?? 'miss';
  const won = outcome.won;
  const big = prizeKind === 'physical' || prizeKind === 'cash' || prizeKind === 'jackpot' || (prizeKind === 'coins' && outcome.prizeCoins >= BIG_WIN_COINS);
  const replayLabel = freeReady ? '🎁 Free spin' : 'Spin again';

  const actions = (
    <div className="flex gap-2 mt-4 w-full">
      <Button variant="secondary" full onClick={onExit}>
        Done
      </Button>
      {onReplay && (
        <Button full loading={replayPending} onClick={onReplay}>
          {replayLabel}
        </Button>
      )}
    </div>
  );

  const fairness = (
    <a href={`/games/${session.gameId}/verify?session=${session.id}`} className="block mt-3 text-xs text-[var(--rx-text-faint)] underline underline-offset-2">
      Verify fairness of this spin
    </a>
  );

  // Big win → full-screen takeover with confetti.
  if (big) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-[var(--rx-bg)]/80 backdrop-blur-md animate-[rx-fade_var(--rx-dur-med)_var(--rx-ease-out)]">
        <Confetti />
        <Card glow className="relative w-full max-w-sm p-6 text-center animate-[rx-sheet-up_var(--rx-dur-slow)_var(--rx-ease-out)]">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--rx-gold)] font-bold">{prizeKind === 'jackpot' ? 'Jackpot!' : 'Big win!'}</p>
          <div className="mx-auto my-3 w-28 h-28 flex items-center justify-center animate-[rx-prize-pop_500ms_var(--rx-ease-out)]">
            <PrizeArt art={art} size={112} />
          </div>
          <p className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            You won {outcome.label}
          </p>
          {outcome.prizeCoins > 0 ? (
            <CoinAmount value={outcome.prizeCoins} signed size={22} className="mt-2 text-[var(--rx-gold)] text-xl" />
          ) : (
            <p className="mt-2 text-sm text-[var(--rx-text-dim)]">
              {prizeKind === 'physical' ? 'Prize claim created — we’ll arrange delivery.' : 'Cash payout claim created — track it in Payouts.'}
              {outcome.detail?.valueGhs ? ` Worth ~GHS ${(outcome.detail.valueGhs as number).toLocaleString()}.` : ''}
            </p>
          )}
          {actions}
          {fairness}
          <style>{`@keyframes rx-prize-pop { 0% { transform: scale(0.5) rotate(-8deg); opacity: 0; } 60% { transform: scale(1.12) rotate(3deg); } 100% { transform: scale(1) rotate(0); opacity: 1; } }`}</style>
        </Card>
      </div>
    );
  }

  // Small win / miss → inline card.
  return (
    <Card glow={won} className="w-full max-w-sm p-5 text-center animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)]">
      <div className="mx-auto mb-1 w-16 h-16 flex items-center justify-center animate-[rx-pop_260ms_var(--rx-ease-out)]">
        <PrizeArt art={art} size={64} />
      </div>
      <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        {won ? `You won ${outcome.label}` : 'No win this time'}
      </p>
      {won ? (
        <CoinAmount value={outcome.prizeCoins} signed size={18} className="mt-1 text-[var(--rx-gold)]" />
      ) : (
        <p className="text-sm text-[var(--rx-text-dim)] mt-1">The wheel was so close — go again.</p>
      )}
      {actions}
      {fairness}
    </Card>
  );
}
