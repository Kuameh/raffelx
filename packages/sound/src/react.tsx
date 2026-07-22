'use client';
/**
 * React bindings for the sound engine: a provider that loads/persists the
 * user's preference, unlocks audio on the first gesture, a `useSound` hook,
 * and a self-styled mute toggle. The engine itself (engine.ts) is
 * framework-agnostic; this file is the only React surface.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getVolume, isEnabled, play, setEnabled as engineSetEnabled, setVolume as engineSetVolume, unlock, type PlayOptions, type SoundName } from './engine';

const STORAGE_KEY = 'rafflex.sound';

interface SoundContextValue {
  enabled: boolean;
  volume: number;
  play: (sound: SoundName, options?: PlayOptions) => void;
  setEnabled: (value: boolean) => void;
  toggle: () => void;
  setVolume: (value: number) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

function readPref(): { enabled: boolean; volume: number } {
  if (typeof window === 'undefined') return { enabled: true, volume: getVolume() };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{ enabled: boolean; volume: number }>;
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
        volume: typeof parsed.volume === 'number' ? parsed.volume : getVolume(),
      };
    }
  } catch {
    // ignore malformed / unavailable storage
  }
  return { enabled: true, volume: getVolume() };
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(true);
  const [volume, setVolumeState] = useState(getVolume());

  // Load the stored preference once, on mount (client only).
  useEffect(() => {
    const pref = readPref();
    setEnabledState(pref.enabled);
    setVolumeState(pref.volume);
    engineSetEnabled(pref.enabled);
    engineSetVolume(pref.volume);
  }, []);

  // Unlock the audio context on the first real user gesture so timer-fired
  // cues (win jingles, countdowns) are not blocked by autoplay policy.
  useEffect(() => {
    const onGesture = () => unlock();
    const opts = { once: true, passive: true } as const;
    window.addEventListener('pointerdown', onGesture, opts);
    window.addEventListener('keydown', onGesture, opts);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, []);

  const persist = useCallback((next: { enabled: boolean; volume: number }) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const setEnabled = useCallback(
    (value: boolean) => {
      setEnabledState(value);
      engineSetEnabled(value);
      persist({ enabled: value, volume });
      if (value) play('toggle');
    },
    [persist, volume],
  );

  const toggle = useCallback(() => setEnabled(!isEnabled()), [setEnabled]);

  const setVolume = useCallback(
    (value: number) => {
      setVolumeState(value);
      engineSetVolume(value);
      persist({ enabled, volume: value });
    },
    [persist, enabled],
  );

  const value = useMemo<SoundContextValue>(
    () => ({ enabled, volume, play, setEnabled, toggle, setVolume }),
    [enabled, volume, setEnabled, toggle, setVolume],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

/**
 * Access the sound engine. Works even outside a provider (falls back to the
 * module-level engine state), so games can `useSound().play(...)` regardless
 * of where they are mounted.
 */
export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (ctx) return ctx;
  return {
    enabled: isEnabled(),
    volume: getVolume(),
    play,
    setEnabled: engineSetEnabled,
    toggle: () => engineSetEnabled(!isEnabled()),
    setVolume: engineSetVolume,
  };
}

/**
 * Schedules the wheel's peg ticks across an eased spin so the rate rises and
 * falls with the wheel's real velocity, riding pitch up on the fast part and
 * relaxing as it settles — the core "satisfying" moment. Returns a canceller.
 *
 * `ease` is the four control-point tuple of the CSS cubic-bezier used for the
 * spin transition; we invert it to find when each segment boundary passes.
 */
export function scheduleSpinTicks(opts: {
  play: (sound: SoundName, options?: PlayOptions) => void;
  totalDegrees: number;
  segmentDegrees: number;
  durationMs: number;
  ease: [number, number, number, number];
  maxTicks?: number;
}): () => void {
  const { play: emit, totalDegrees, segmentDegrees, durationMs, ease, maxTicks = 120 } = opts;
  const [x1, y1, x2, y2] = ease;

  // Cubic bezier basis on one axis (control points 0, c1, c2, 1).
  const axis = (t: number, c1: number, c2: number) => {
    const u = 1 - t;
    return 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t;
  };
  // Given eased output p (0..1), find bezier param T with Y(T)=p, then X(T) is
  // the normalized elapsed time. Bisection is plenty precise for tick timing.
  const timeForProgress = (p: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (axis(mid, y1, y2) < p) lo = mid;
      else hi = mid;
    }
    return axis((lo + hi) / 2, x1, x2);
  };

  const crossings = Math.min(maxTicks, Math.floor(totalDegrees / segmentDegrees));
  const timers: ReturnType<typeof setTimeout>[] = [];
  let last = 0;

  for (let k = 1; k <= crossings; k++) {
    const progress = (k * segmentDegrees) / totalDegrees;
    const at = timeForProgress(progress) * durationMs;
    // Instantaneous rate → pitch: faster passes ring higher/brighter.
    const gap = at - last;
    last = at;
    const speed = gap > 0 ? Math.min(1, 90 / gap) : 1; // ~fast when gaps are small
    const transpose = Math.round(speed * 7); // up to a fifth at peak velocity
    const gain = 0.6 + speed * 0.5;
    timers.push(setTimeout(() => emit('tick', { transpose, gain }), at));
  }

  return () => {
    for (const id of timers) clearTimeout(id);
  };
}

/* ------------------------------------------------------------------ *
 * SoundToggle — self-styled mute control (no @rafflex/ui dependency, to
 * keep this package's only workspace edge one-directional).
 * ------------------------------------------------------------------ */

export function SoundToggle({ className }: { className?: string }) {
  const { enabled, toggle } = useSound();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []); // avoid SSR/client icon mismatch

  const on = mounted ? enabled : true;
  return (
    <button
      type="button"
      aria-label={on ? 'Mute sound' : 'Unmute sound'}
      aria-pressed={!on}
      onClick={toggle}
      className={
        'inline-flex items-center justify-center size-[var(--rx-touch)] rounded-full text-[var(--rx-text-dim)] ' +
        'hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)] transition-colors duration-[var(--rx-dur-fast)] active:scale-95 ' +
        (className ?? '')
      }
    >
      {on ? <SpeakerOnIcon /> : <SpeakerOffIcon />}
    </button>
  );
}

function SpeakerOnIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M18.8 6.2a8 8 0 0 1 0 11.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function SpeakerOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="m16 9 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** Full mute-and-volume control row for settings surfaces. */
export function SoundControl() {
  const { enabled, volume, toggle, setVolume, play: emit } = useSound();
  return (
    <div className="flex items-center gap-3">
      <SoundToggle />
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={enabled ? volume : 0}
        disabled={!enabled}
        onChange={(e) => setVolume(Number(e.target.value))}
        onPointerUp={() => emit('coin')}
        aria-label="Sound volume"
        className="flex-1 accent-[var(--rx-gold)] disabled:opacity-40"
      />
    </div>
  );
}
