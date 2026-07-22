'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCountdown, type GamePlayProps, type LeaderboardRow } from '@rafflex/game-sdk';
import { Button, Card, cx, Loader } from '@rafflex/ui';
import { useSound } from '@rafflex/sound';
import { GAME_SECONDS, TARGET_LIFE_MS, MAX_LIVE, BASE_POINTS, MAX_COMBO } from './logic';

interface Target {
  id: number;
  x: number; // percentage
  y: number;
  bornAt: number;
}

type Phase = 'ready' | 'countdown' | 'playing' | 'submitting' | 'done';

export function TapRace({ outcome, onSettled, submitScore, onExit }: GamePlayProps) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [targets, setTargets] = useState<Target[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [row, setRow] = useState<LeaderboardRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const scoreRef = useRef(0);
  const settledRef = useRef(false);
  const { play } = useSound();

  const pre = useCountdown(3, phase === 'countdown', () => {
    play('go');
    setPhase('playing');
  });
  const remaining = useCountdown(GAME_SECONDS, phase === 'playing', () => setPhase('submitting'));

  // Three ascending countdown pips as the round arms.
  useEffect(() => {
    if (phase !== 'countdown') return;
    const ids = [0, 1, 2].map((i) => setTimeout(() => play('countdown', { transpose: i * 3 }), i * 1000));
    return () => ids.forEach(clearTimeout);
  }, [phase, play]);

  // Spawn + expire targets while playing
  useEffect(() => {
    if (phase !== 'playing') return;
    let alive = true;
    const spawn = () => {
      if (!alive) return;
      setTargets((ts) => {
        if (ts.length >= MAX_LIVE) return ts;
        return [
          ...ts,
          { id: nextId.current++, x: 10 + Math.random() * 80, y: 12 + Math.random() * 72, bornAt: performance.now() },
        ];
      });
      setTimeout(spawn, 450 + Math.random() * 450);
    };
    spawn();
    const sweeper = setInterval(() => {
      setTargets((ts) => {
        const now = performance.now();
        const kept = ts.filter((t) => now - t.bornAt < TARGET_LIFE_MS);
        if (kept.length < ts.length)
          setCombo((c) => {
            if (c > 1) play('comboBreak'); // a missed target breaks the combo
            return 1;
          });
        return kept;
      });
    }, 120);
    return () => {
      alive = false;
      clearInterval(sweeper);
      setTargets([]);
    };
  }, [phase, play]);

  const hit = useCallback((id: number) => {
    setTargets((ts) => ts.filter((t) => t.id !== id));
    setCombo((c) => Math.min(MAX_COMBO, c + 0.5));
    play('hit', { transpose: Math.round(Math.min(MAX_COMBO, combo) * 2) }); // pitch climbs with the combo
    setScore((s) => {
      const next = s + Math.round(BASE_POINTS * combo);
      scoreRef.current = next;
      return next;
    });
  }, [combo, play]);

  // Submit when time is up
  useEffect(() => {
    if (phase !== 'submitting' || settledRef.current) return;
    settledRef.current = true;
    (async () => {
      try {
        const r = await submitScore?.(scoreRef.current);
        setRow(r ?? null);
        play(r && r.rank <= 3 ? 'winBig' : 'success'); // podium gets the fanfare
        onSettled(outcome);
        setPhase('done');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not submit score');
        play('error');
        setPhase('done');
      }
    })();
  }, [phase, submitScore, onSettled, outcome, play]);

  if (phase === 'ready') {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-5xl">⚡</p>
        <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
          Tap every target before it vanishes
        </p>
        <p className="text-sm text-[var(--rx-text-dim)] max-w-xs">
          {GAME_SECONDS} seconds. Streaks build a combo multiplier up to ×{MAX_COMBO}. Missing one resets it.
        </p>
        <Button size="lg" onClick={() => setPhase('countdown')}>
          Start
        </Button>
      </div>
    );
  }

  if (phase === 'countdown') {
    return (
      <div className="flex items-center justify-center h-72">
        <span
          key={Math.ceil(pre)}
          className="text-7xl font-bold text-[var(--rx-gold)] animate-[rx-toast-in_var(--rx-dur-med)_var(--rx-ease-out)]"
          style={{ fontFamily: 'var(--rx-font-display)' }}
        >
          {Math.max(1, Math.ceil(pre))}
        </span>
      </div>
    );
  }

  if (phase === 'playing') {
    const pct = (remaining / GAME_SECONDS) * 100;
    return (
      <div className="flex flex-col gap-3 py-2">
        <div className="flex items-center justify-between text-sm font-semibold tabular-nums">
          <span>
            Score <span className="text-[var(--rx-gold)]">{score}</span>
          </span>
          <span className={cx('transition-transform duration-[var(--rx-dur-fast)]', combo > 1 && 'text-[var(--rx-green)] scale-110')}>
            ×{combo.toFixed(1)}
          </span>
          <span>{remaining.toFixed(1)}s</span>
        </div>
        {/* Timer: linear, duration = real time (motion-design) */}
        <div className="h-1.5 rounded-full bg-[var(--rx-surface-2)] overflow-hidden">
          <div className="h-full bg-[var(--rx-gold)]" style={{ width: `${pct}%`, transition: 'width 100ms linear' }} />
        </div>
        <div className="relative w-full h-[380px] rounded-[var(--rx-radius-lg)] bg-[var(--rx-surface)] border border-[var(--rx-border)] overflow-hidden touch-none">
          {targets.map((t) => (
            <button
              key={t.id}
              aria-label="Target"
              onPointerDown={() => hit(t.id)}
              className="rx-gloss absolute size-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--rx-gold)] border-4 border-[var(--rx-gold-deep)] shadow-[0_6px_12px_rgba(0,0,0,0.45),var(--rx-shadow-glow-gold)] animate-[rx-target-in_180ms_var(--rx-ease-out)] active:scale-90 transition-transform duration-[var(--rx-dur-fast)]"
              style={{ left: `${t.x}%`, top: `${t.y}%` }}
            >
              <span className="text-xl" aria-hidden>
                ⚡
              </span>
            </button>
          ))}
        </div>
        <style>{`@keyframes rx-target-in { from { transform: translate(-50%,-50%) scale(0.5); opacity: 0; } to { transform: translate(-50%,-50%) scale(1); opacity: 1; } }`}</style>
      </div>
    );
  }

  if (phase === 'submitting') {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <Loader size={28} />
        <p className="text-sm text-[var(--rx-text-dim)]">Submitting your score…</p>
      </div>
    );
  }

  return (
    <Card glow={!!row && row.rank <= 3} className="p-5 text-center animate-[rx-sheet-up_var(--rx-dur-med)_var(--rx-ease-out)]">
      <p className="text-2xl mb-1">🏁</p>
      <p className="text-lg font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Final score: {scoreRef.current}
      </p>
      {row && (
        <p className="text-sm text-[var(--rx-text-dim)] mt-1">
          You're ranked <span className="text-[var(--rx-gold)] font-bold">#{row.rank}</span> on this week's board
          {row.rank <= 3 ? ' — prize zone! 🏆' : ''}
        </p>
      )}
      {error && <p className="text-sm text-[var(--rx-danger)] mt-2">{error}</p>}
      <div className="flex gap-2 mt-4">
        <Button variant="secondary" full onClick={onExit}>
          Back
        </Button>
        <Button full onClick={onExit}>
          Race again
        </Button>
      </div>
    </Card>
  );
}
