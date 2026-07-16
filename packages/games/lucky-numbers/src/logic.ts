/** Server-safe module: constants + outcome logic only, no React/DOM. See spin-win/src/logic.ts for why. */
export const ENTRY_COST = 10;
export const POOL_MAX = 99; // pick from 1–99, like the lotto slips in the product thread
export const PICK_COUNT = 3;
/** Payout multipliers by number of matched balls. */
export const PAYOUTS: Record<number, number> = { 3: 100, 2: 10, 1: 2, 0: 0 };

export function decideOutcome(rand: () => number, input?: Record<string, unknown>) {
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
}
