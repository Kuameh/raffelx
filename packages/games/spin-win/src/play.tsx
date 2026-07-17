'use client';
import { useEffect, useRef, useState } from 'react';
import type { GamePlayProps } from '@rafflex/game-sdk';
import { Button, Card, CoinAmount, cx } from '@rafflex/ui';
import { SEGMENTS, SEG_ANGLE, SPIN_MS, SPIN_EASE } from './logic';

export function Wheel({ session, outcome, onSettled, onExit }: GamePlayProps) {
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
            <defs>
              {/* Fixed top-left light: glass dome gloss over the segments */}
              <radialGradient id="rx-wheel-gloss" cx="0.5" cy="0.3" r="0.75">
                <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
                <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
                <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity="0.25" />
              </radialGradient>
              <linearGradient id="rx-wheel-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffd873" />
                <stop offset="0.5" stopColor="#d99a1b" />
                <stop offset="1" stopColor="#8f6208" />
              </linearGradient>
            </defs>
            <circle cx={cxy} cy={cxy} r={r + 8} fill="var(--rx-surface-3)" stroke="url(#rx-wheel-rim)" strokeWidth="6" />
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
            {/* Glass dome + rivets at every segment boundary (they spin with the wheel) */}
            <circle cx={cxy} cy={cxy} r={r} fill="url(#rx-wheel-gloss)" pointerEvents="none" />
            {SEGMENTS.map((_, i) => {
              const a = ((i * SEG_ANGLE - 90) * Math.PI) / 180;
              const rx = cxy + (r + 3) * Math.cos(a);
              const ry = cxy + (r + 3) * Math.sin(a);
              return <circle key={`rivet-${i}`} cx={rx} cy={ry} r="3" fill="#ffd873" stroke="#8f6208" strokeWidth="1" />;
            })}
            <circle cx={cxy} cy={cxy} r="26" fill="url(#rx-wheel-rim)" stroke="var(--rx-gold-deep)" strokeWidth="2" />
            <circle cx={cxy} cy={cxy - 4} r="19" fill="rgba(255,255,255,0.18)" />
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
            href={`/games/${session.gameId}/verify?session=${session.id}`}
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
