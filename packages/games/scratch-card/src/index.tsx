'use client';
import { useEffect, useRef, useState } from 'react';
import { defineGame, type GamePlayProps } from '@rafflex/game-sdk';
import { Button, Card, CoinAmount, cx } from '@rafflex/ui';

const ENTRY_COST = 5;
const SYMBOLS = ['🍍', '⭐', '💎', '🥇', '🔔', '7️⃣'];
const PRIZES = [
  { mult: 1, weight: 40 },
  { mult: 2, weight: 35 },
  { mult: 5, weight: 20 },
  { mult: 10, weight: 5 },
];
const WIN_CHANCE = 0.3;
const REVEAL_AT = 0.6; // auto-reveal once 60% scratched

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

function ScratchSurface({ session, outcome, onSettled, onExit }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const settledRef = useRef(false);
  const strokesRef = useRef(0);
  const grid = (outcome.detail?.grid as string[]) ?? [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const size = canvas.clientWidth;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    // Foil
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#3a4166');
    grad.addColorStop(0.5, '#262c4a');
    grad.addColorStop(1, '#3a4166');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(244,245,249,0.35)';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    for (let y = 30; y < size; y += 52) {
      for (let x = 40; x < size; x += 110) {
        ctx.fillText('SCRATCH', x, y);
      }
    }
  }, []);

  const checkCleared = () => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d')!;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    const step = 16 * 4;
    for (let i = 3; i < data.length; i += step) if (data[i] === 0) clear++;
    if (clear / (data.length / step) >= REVEAL_AT) reveal();
  };

  const reveal = () => {
    if (settledRef.current) return;
    settledRef.current = true;
    setRevealed(true);
    onSettled(outcome);
  };

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealed || e.buttons !== 1) return;
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d')!;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(e.clientX - rect.left, e.clientY - rect.top, 24, 0, Math.PI * 2);
    ctx.fill();
    if (++strokesRef.current % 8 === 0) checkCleared();
  };

  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <div className="relative w-full max-w-[320px] aspect-square rounded-[var(--rx-radius-lg)] overflow-hidden border-2 border-[var(--rx-gold-deep)] select-none">
        {/* Symbols underneath */}
        <div className="absolute inset-0 grid grid-cols-3 gap-1.5 p-3 bg-[var(--rx-surface)]">
          {grid.map((sym, i) => (
            <div
              key={i}
              className={cx(
                'flex items-center justify-center rounded-[var(--rx-radius-sm)] bg-[var(--rx-surface-2)] text-4xl',
                revealed && outcome.won && sym === (outcome.detail?.symbol as string) && 'bg-[var(--rx-gold-glow)] animate-pulse',
              )}
            >
              {sym}
            </div>
          ))}
        </div>
        {/* Foil layer — 450ms ease-out fade on reveal (motion-design) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair transition-opacity duration-[var(--rx-dur-slow)] ease-[var(--rx-ease-out)]"
          style={{ opacity: revealed ? 0 : 1, pointerEvents: revealed ? 'none' : 'auto' }}
          onPointerDown={scratch}
          onPointerMove={scratch}
          onPointerUp={checkCleared}
        />
      </div>

      {revealed ? (
        <Card glow={outcome.won} className="w-full max-w-sm p-5 text-center animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)]">
          <p className="text-2xl mb-1">{outcome.won ? '🎉' : '🃏'}</p>
          <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {outcome.won ? `Three ${outcome.detail?.symbol as string} — you won!` : 'No match this time'}
          </p>
          {outcome.won && <CoinAmount value={outcome.prizeCoins} signed className="mt-1 text-[var(--rx-gold)]" size={18} />}
          <div className="flex gap-2 mt-4">
            <Button variant="secondary" full onClick={onExit}>
              Back
            </Button>
            <Button full onClick={onExit}>
              New card
            </Button>
          </div>
          <a
            href={`/games/${session.gameId}/verify/${session.id}`}
            className="block mt-3 text-xs text-[var(--rx-text-faint)] underline underline-offset-2"
          >
            Verify fairness of this card
          </a>
        </Card>
      ) : (
        <div className="text-center">
          <p className="text-sm text-[var(--rx-text-dim)]">Scratch the foil — match 3 symbols to win.</p>
          <Button variant="ghost" className="mt-2" onClick={reveal}>
            Reveal instantly
          </Button>
        </div>
      )}
    </div>
  );
}

export const scratchCardGame = defineGame({
  meta: {
    id: 'scratch-card',
    name: 'Scratch Card',
    tagline: 'Match 3 symbols under the foil to win up to ×10',
    kind: 'instant',
    category: 'Instant',
    themeColor: 'var(--rx-cyan)',
    glyph: '🎟️',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each card costs ${ENTRY_COST} coins.`,
    'Scratch the foil with your finger; three matching symbols wins.',
    'The card contents are decided by a provably-fair seed before you scratch.',
    'Prizes range from ×1 to ×10 your entry, credited instantly.',
  ],
  decideOutcome: (rand) => {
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
  },
  Play: ScratchSurface,
});
