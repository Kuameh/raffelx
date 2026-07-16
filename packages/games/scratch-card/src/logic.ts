/** Server-safe module: constants + outcome logic only, no React/DOM. See spin-win/src/logic.ts for why. */
export const ENTRY_COST = 5;
export const SYMBOLS = ['🍍', '⭐', '💎', '🥇', '🔔', '7️⃣'];
export const PRIZES = [
  { mult: 1, weight: 40 },
  { mult: 2, weight: 35 },
  { mult: 5, weight: 20 },
  { mult: 10, weight: 5 },
];
export const WIN_CHANCE = 0.3;

/** Build a 3×3 grid deterministically from rand: a triple iff won. */
function buildGrid(rand: () => number, won: boolean): { grid: string[]; symbol: string } {
  const symbol = SYMBOLS[Math.floor(rand() * SYMBOLS.length)]!;
  const grid: string[] = [];
  if (won) {
    const positions = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => rand() - 0.5).slice(0, 3);
    for (let i = 0; i < 9; i++) {
      if (positions.includes(i)) grid.push(symbol);
      else {
        const others = SYMBOLS.filter((s) => s !== symbol);
        grid.push(others[Math.floor(rand() * others.length)]!);
      }
    }
    // ensure no accidental triple of any other symbol
    for (const s of SYMBOLS) {
      if (s === symbol) continue;
      while (grid.filter((g) => g === s).length >= 3) {
        const replacement = SYMBOLS.filter((x) => x !== s && x !== symbol).sort(
          (a, b) => grid.filter((g) => g === a).length - grid.filter((g) => g === b).length,
        )[0]!;
        grid[grid.indexOf(s)] = replacement;
      }
    }
    return { grid, symbol };
  }
  // losing grid: every symbol appears at most twice
  const counts = new Map<string, number>();
  for (let i = 0; i < 9; i++) {
    let pick = SYMBOLS[Math.floor(rand() * SYMBOLS.length)]!;
    while ((counts.get(pick) ?? 0) >= 2) {
      pick = SYMBOLS[(SYMBOLS.indexOf(pick) + 1) % SYMBOLS.length]!;
    }
    counts.set(pick, (counts.get(pick) ?? 0) + 1);
    grid.push(pick);
  }
  return { grid, symbol };
}

export function decideOutcome(rand: () => number) {
  const won = rand() < WIN_CHANCE;
  let mult = 0;
  if (won) {
    const total = PRIZES.reduce((s, p) => s + p.weight, 0);
    let roll = rand() * total;
    for (const p of PRIZES) {
      roll -= p.weight;
      if (roll <= 0) {
        mult = p.mult;
        break;
      }
    }
  }
  const { grid, symbol } = buildGrid(rand, won);
  return {
    won,
    prizeCoins: Math.round(ENTRY_COST * mult),
    label: won ? `Three ${symbol} — ×${mult}` : 'No match',
    detail: { grid, symbol },
  };
}
