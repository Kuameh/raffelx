'use client';
import { useEffect, useRef, useState } from 'react';
import type { GamePlayProps } from '@rafflex/game-sdk';
import { Button, Card, CoinAmount, cx } from '@rafflex/ui';
import { useSound } from '@rafflex/sound';

const REVEAL_AT = 0.6; // auto-reveal once 60% scratched

export function ScratchSurface({ session, outcome, onSettled, onExit }: GamePlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const settledRef = useRef(false);
  const strokesRef = useRef(0);
  const { play } = useSound();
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
    // Brushed silver foil with diagonal sheen bands
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#a8aec9');
    grad.addColorStop(0.25, '#767d9e');
    grad.addColorStop(0.5, '#b9bfd8');
    grad.addColorStop(0.75, '#6d7494');
    grad.addColorStop(1, '#9ba1bf');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    for (let d = -size; d < size * 2; d += 14) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + size, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,24,41,0.4)';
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
    play('reveal');
    // Let the reveal breathe, then land the outcome.
    if (outcome.won) {
      const big = outcome.prizeCoins >= 300;
      setTimeout(() => play(big ? 'winBig' : 'winSmall'), 260);
      const pings = Math.min(6, 3 + Math.floor(Math.log10(outcome.prizeCoins + 1)));
      for (let i = 0; i < pings; i++) setTimeout(() => play('coin', { transpose: i, gain: 0.7 }), 340 + i * 70);
    } else {
      setTimeout(() => play('lose'), 240);
    }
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
    const n = ++strokesRef.current;
    if (n % 4 === 0 && !revealed) play('scratch', { transpose: (n % 3) - 1, gain: 0.9 }); // granular scrape
    if (n % 8 === 0) checkCleared();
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
            href={`/games/${session.gameId}/verify?session=${session.id}`}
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
