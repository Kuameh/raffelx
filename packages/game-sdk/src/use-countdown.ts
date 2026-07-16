'use client';
import { useEffect, useRef, useState } from 'react';

/** Ticks down from `seconds` once `running` is true. Returns remaining (float, 0.1s steps). */
export function useCountdown(seconds: number, running: boolean, onDone?: () => void) {
  const [remaining, setRemaining] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!running) return;
    setRemaining(seconds);
    const startedAt = performance.now();
    const id = setInterval(() => {
      const left = Math.max(0, seconds - (performance.now() - startedAt) / 1000);
      setRemaining(left);
      if (left <= 0) {
        clearInterval(id);
        doneRef.current?.();
      }
    }, 100);
    return () => clearInterval(id);
  }, [running, seconds]);

  return remaining;
}
