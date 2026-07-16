'use client';
import { useEffect, useRef, useState } from 'react';
import { defineGame, type GamePlayProps } from '@rafflex/game-sdk';
import { Button, Card, CoinAmount, cx } from '@rafflex/ui';

const ENTRY_COST = 10;

/** Wheel segments, clockwise from 12 o'clock. Weight = mock outcome probability. */
const SEGMENTS = [
  { label: '×0', mult: 0, weight: 22, color: '#1C2138' },
  { label: '×2', mult: 2, weight: 10, color: '#2EBD6B' },
  { label: '×0.5', mult: 0.5, weight: 18, color: '#3FC8E4' },
  { label: '×3', mult: 3, weight: 6, color: '#8F7BFF' },
  { label: '×0', mult: 0, weight: 24, color: '#1C2138' },
  { label: '×1', mult: 1, weight: 10, color: '#3FC8E4' },
  { label: 'FREE', mult: 1, weight: 8, color: '#E4574F' },
  { label: '×5', mult: 5, weight: 2, color: '#F5B841' },
] as const;

const SEG_ANGLE = 360 / SEGMENTS.length;
/* Motion (per motion-design): transform-only rotation, steep start + long decel tail. */
const SPIN_MS = 4200;
const SPIN_EASE = 'cubic-bezier(0.12, 0.8, 0.16, 1)';

function Wheel({ session, outcome, onSettled, onExit }: GamePlayProps) {
  const [phase, setPhase] = useState<'ready' | 'spinning' | 'done'>('ready');
  const [rotation, setRotation] = useState(0);
  const settledRef = useRef(false);
  const segment = (outcome.detail?.segment as number) ?? 0;

  const spin = () => {
    if (phase !== 'ready') return;
    // Land the winning segment's center under the top pointer after 5 full turns.
    const target = 5 * 360 + (360 - (segment * SEG_ANGLE + SEG_ANGLE / 2));
    setRotation(target);
    setPhase('spinning');
  };

  useEffect(() => {
    if (phase !== 'spinning') return;
    const id = setTimeout(() => {
      setPhase('done');
      if (!settledRef.current) {
        settledRef.current = true;
        onSettled(outcome);
      }
    }, SPIN_MS + 150);
    return () => clearTimeout(id);
  }, [phase, outcome, onSettled]);

  const r = 130;
  const cxy = 140;

  return (
    <div className="flex flex-col items-center gap-6 py-4">
      <div className="relative">
        {/* Pointer */}
        <svg width="28" height="22" viewBox="0 0 28 22" className="absolute left-1/2 -translate-x-1/2 -top-1 z-10" aria-hidden>
          <path d="M14 22 2 0h24L14 22Z" fill="var(--rx-gold)" stroke="var(--rx-gold-deep)" />
        </svg>
        <div
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: phase === 'spinning' ? `transform ${SPIN_MS}ms ${SPIN_EASE}` : undefined,
            willChange: phase === 'spinning' ? 'transform' : undefined,
          }}
        >
          <svg width="280" height="280" viewBox="0 0 280 280" role="img" aria-label="Prize wheel">
            <circle cx={cxy} cy={cxy} r={r + 6} fill="var(--rx-surface-3)" stroke="var(--rx-gold-deep)" strokeWidth="3" />
            {SEGMENTS.map((seg, i) => {
              const a0 = ((i * SEG_ANGLE - 90) * Math.PI) / 180;
              const a1 = (((i + 1) * SEG_ANGLE - 90) * Math.PI) / 180;
              const mid = ((i + 0.5) * SEG_ANGLE - 90) * (Math.PI / 180);
              const p0 = [cxy + r * Math.cos(a0), cxy + r * Math.sin(a0)];
              const p1 = [cxy + r * Math.cos(a1), cxy + r * Math.sin(a1)];
              const tx = cxy + r * 0.68 * Math.cos(mid);
              const ty = cxy + r * 0.68 * Math.sin(mid);
              return (
                <g key={i}>
                  <path
                    d={`M${cxy},${cxy} L${p0[0]},${p0[1]} A${r},${r} 0 0 1 ${p1[0]},${p1[1]} Z`}
                    fill={seg.color}
                    stroke="var(--rx-bg)"
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="16"
                    fontWeight="800"
                    fill={seg.color === '#F5B841' || seg.color === '#2EBD6B' || seg.color === '#3FC8E4' ? '#0B0E1A' : '#F4F5F9'}
                    transform={`rotate(${(i + 0.5) * SEG_ANGLE}, ${tx}, ${ty})`}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
            <circle cx={cxy} cy={cxy} r="26" fill="var(--rx-gold)" stroke="var(--rx-gold-deep)" strokeWidth="3" />
            <text x={cxy} y={cxy + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--rx-text-on-gold)">
              RX
            </text>
          </svg>
        </div>
      </div>

      {phase === 'done' ? (
        <Card glow={outcome.won} className={cx('w-full max-w-sm p-5 text-center animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)]')}>
          <p className="text-2xl mb-1">{outcome.won ? '🎉' : '😐'}</p>
          <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {outcome.won ? `You won — ${outcome.label}` : 'No win this time'}
          </p>
          {outcome.won && <CoinAmount value={outcome.prizeCoins} signed className="mt-1 text-[var(--rx-gold)]" size={18} />}
          <div className="flex gap-2 mt-4">
            <Button variant="secondary" full onClick={onExit}>
              Back
            </Button>
            <Button full onClick={onExit}>
              Spin again
            </Button>
          </div>
          <a
            href={`/games/${session.gameId}/verify/${session.id}`}
            className="block mt-3 text-xs text-[var(--rx-text-faint)] underline underline-offset-2"
          >
            Verify fairness of this spin
          </a>
        </Card>
      ) : (
        <Button size="lg" onClick={spin} loading={phase === 'spinning'} className="min-w-[200px]">
          {phase === 'spinning' ? 'Spinning…' : 'SPIN'}
        </Button>
      )}
    </div>
  );
}

export const spinWinGame = defineGame({
  meta: {
    id: 'spin-win',
    name: 'Spin & Win',
    tagline: 'Spin the wheel, multiply your coins up to ×5',
    kind: 'instant',
    category: 'Instant',
    themeColor: 'var(--rx-gold)',
    glyph: '🎡',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each spin costs ${ENTRY_COST} coins.`,
    'The wheel result is decided by a provably-fair seed committed before you spin.',
    'Multiplier segments pay your entry × the multiplier; FREE returns your entry.',
    'Winnings are credited to your wallet instantly.',
  ],
  decideOutcome: (rand) => {
    const total = SEGMENTS.reduce((s, x) => s + x.weight, 0);
    let roll = rand() * total;
    let idx = 0;
    for (let i = 0; i < SEGMENTS.length; i++) {
      roll -= SEGMENTS[i]!.weight;
      if (roll <= 0) {
        idx = i;
        break;
      }
    }
    const seg = SEGMENTS[idx]!;
    const prize = Math.round(ENTRY_COST * seg.mult);
    return {
      won: prize > 0,
      prizeCoins: prize,
      label: seg.label === 'FREE' ? 'Free spin (entry back)' : `${seg.label} multiplier`,
      detail: { segment: idx },
    };
  },
  Play: Wheel,
});
