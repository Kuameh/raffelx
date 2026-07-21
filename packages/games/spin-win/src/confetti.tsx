'use client';
/** Lightweight DOM confetti for big-win takeovers. CSS-animated (off main thread),
    auto-disabled under prefers-reduced-motion. */
import { useMemo } from 'react';

const COLORS = ['#f5b841', '#2ebd6b', '#e4574f', '#8f7bff', '#3fc8e4', '#ffd873'];

export function Confetti({ count = 70 }: { count?: number }) {
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 1.6 + Math.random() * 1.6,
        color: COLORS[i % COLORS.length]!,
        size: 6 + Math.random() * 8,
        rotate: Math.random() * 360,
        drift: (Math.random() - 0.5) * 160,
      })),
    [count],
  );
  if (prefersReduced) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            top: '-6%',
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            borderRadius: 1,
            ['--rx-drift' as string]: `${p.drift}px`,
            animation: `rx-confetti ${p.duration}s cubic-bezier(0.3,0.7,0.4,1) ${p.delay}s forwards`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
      <style>{`@keyframes rx-confetti {
        0% { transform: translate3d(0,0,0) rotate(0deg); opacity: 1; }
        100% { transform: translate3d(var(--rx-drift), 115vh, 0) rotate(720deg); opacity: 0.9; }
      }`}</style>
    </div>
  );
}
