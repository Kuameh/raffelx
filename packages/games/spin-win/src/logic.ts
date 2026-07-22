/**
 * Server-safe module: the prize table + outcome logic, no React/DOM.
 * (Split from play.tsx so Server Components can read metadata — see the note
 * in the sibling scratch-card/logic.ts.)
 *
 * Segments are REAL prizes now, not multipliers: physical goods and cash create
 * fulfillment claims, coin bundles credit the wallet, the jackpot pays the live
 * progressive pool, and misses keep the odds honest. Weights are tuned to read
 * as ~percentages (they sum to 100).
 */
export const ENTRY_COST = 10;

export type PrizeKind = 'coins' | 'cash' | 'physical' | 'jackpot' | 'miss';

export interface WheelPrize {
  id: string;
  kind: PrizeKind;
  /** Full label for reveals + showcase. */
  label: string;
  /** Compact label rendered on the wheel segment. */
  short: string;
  /** Key into PRIZE_ART. */
  art: string;
  /** Segment fill (design-system token or hex). */
  color: string;
  /** Probability weight (sums to 100 → reads as %). */
  weight: number;
  /** Coin reward for `coins` prizes. */
  coins?: number;
  /** Approx GHS value for physical/cash prizes (display + claim record). */
  valueGhs?: number;
}

// Order = clockwise around the wheel from 12 o'clock. Big prizes are spread out.
export const PRIZES: WheelPrize[] = [
  { id: 'miss-1', kind: 'miss', label: 'So close!', short: 'Try again', art: 'miss', color: '#161a2b', weight: 20 },
  { id: 'coins-100', kind: 'coins', label: '100 coins', short: '100', art: 'coinsSm', color: '#173a4a', weight: 12, coins: 100 },
  { id: 'earbuds', kind: 'physical', label: 'Wireless earbuds', short: 'Earbuds', art: 'earbuds', color: '#2c2350', weight: 2, valueGhs: 600 },
  { id: 'coins-50', kind: 'coins', label: '50 coins', short: '50', art: 'coinsSm', color: '#173a4a', weight: 16, coins: 50 },
  { id: 'cash-200', kind: 'cash', label: 'GHS 200 cash', short: '₵200', art: 'cash', color: '#183a2a', weight: 3, valueGhs: 200 },
  { id: 'coins-500', kind: 'coins', label: '500 coins', short: '500', art: 'coinsMd', color: '#3a3016', weight: 5, coins: 500 },
  { id: 'miss-2', kind: 'miss', label: 'So close!', short: 'Try again', art: 'miss', color: '#161a2b', weight: 20 },
  { id: 'coins-200', kind: 'coins', label: '200 coins', short: '200', art: 'coinsSm', color: '#173a4a', weight: 10, coins: 200 },
  { id: 'jackpot', kind: 'jackpot', label: 'THE JACKPOT', short: 'JACKPOT', art: 'jackpot', color: '#4a2a16', weight: 1 },
  { id: 'coins-1000', kind: 'coins', label: '1,000 coins', short: '1,000', art: 'coinsLg', color: '#3a3016', weight: 4, coins: 1000 },
  { id: 'phone', kind: 'physical', label: 'a Smartphone', short: 'Phone', art: 'phone', color: '#4a1c22', weight: 1, valueGhs: 4500 },
  { id: 'freespin', kind: 'coins', label: 'Free spin — entry back', short: 'Free', art: 'freespin', color: '#183a2a', weight: 6, coins: ENTRY_COST },
];

export const SEG_ANGLE = 360 / PRIZES.length;

/* Motion (per emil-design-eng): rare/delightful moment, so a long anticipatory
   spin is allowed. Strong ease-out with a long tail; a short wind-up + settle
   overshoot are layered on in play.tsx. */
export const SPIN_MS = 5200;
export const WINDUP_MS = 260;
export const SPIN_EASE = 'cubic-bezier(0.16, 0.86, 0.22, 1)';

/** A coin win at/above this is celebrated with the full-screen takeover. */
export const BIG_WIN_COINS = 300;

export function decideOutcome(rand: () => number) {
  const total = PRIZES.reduce((s, p) => s + p.weight, 0);
  let roll = rand() * total;
  let idx = 0;
  for (let i = 0; i < PRIZES.length; i++) {
    roll -= PRIZES[i]!.weight;
    if (roll <= 0) {
      idx = i;
      break;
    }
  }
  const p = PRIZES[idx]!;
  return {
    won: p.kind !== 'miss',
    // jackpot prizeCoins is filled in by the platform (live pool); physical/cash pay via claim.
    prizeCoins: p.kind === 'coins' ? (p.coins ?? 0) : 0,
    label: p.label,
    detail: { segment: idx, prizeId: p.id, kind: p.kind, art: p.art, valueGhs: p.valueGhs, coins: p.coins },
  };
}

/** Win odds per prize, for the honest showcase display. */
export function prizeOdds(): { prize: WheelPrize; pct: number }[] {
  const total = PRIZES.reduce((s, p) => s + p.weight, 0);
  return PRIZES.map((prize) => ({ prize, pct: (prize.weight / total) * 100 }));
}
