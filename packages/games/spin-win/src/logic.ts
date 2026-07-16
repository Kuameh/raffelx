/**
 * Server-safe module: constants + outcome logic only, no React/DOM.
 * Kept separate from play.tsx ('use client') so Server Components
 * (e.g. generateStaticParams) can read game metadata without tripping
 * the RSC client-boundary, which turns 'use client' exports into opaque
 * references when read outside a browser render.
 */
export const ENTRY_COST = 10;

/** Wheel segments, clockwise from 12 o'clock. Weight = mock outcome probability. */
export const SEGMENTS = [
  { label: '×0', mult: 0, weight: 22, color: '#1C2138' },
  { label: '×2', mult: 2, weight: 10, color: '#2EBD6B' },
  { label: '×0.5', mult: 0.5, weight: 18, color: '#3FC8E4' },
  { label: '×3', mult: 3, weight: 6, color: '#8F7BFF' },
  { label: '×0', mult: 0, weight: 24, color: '#1C2138' },
  { label: '×1', mult: 1, weight: 10, color: '#3FC8E4' },
  { label: 'FREE', mult: 1, weight: 8, color: '#E4574F' },
  { label: '×5', mult: 5, weight: 2, color: '#F5B841' },
] as const;

export const SEG_ANGLE = 360 / SEGMENTS.length;
/* Motion (per motion-design): transform-only rotation, steep start + long decel tail. */
export const SPIN_MS = 4200;
export const SPIN_EASE = 'cubic-bezier(0.12, 0.8, 0.16, 1)';

export function decideOutcome(rand: () => number) {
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
}
