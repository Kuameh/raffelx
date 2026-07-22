'use client';
import { useEffect, useState } from 'react';
import { cx } from './primitives';

export interface ToastMsg {
  id: number;
  title: string;
  body?: string;
  tone?: 'success' | 'danger' | 'info';
  leaving?: boolean;
}

const EXIT_MS = 200;

type Listener = (toasts: ToastMsg[]) => void;
let toasts: ToastMsg[] = [];
let listeners: Listener[] = [];
let nextId = 1;

function emit() {
  for (const l of listeners) l(toasts);
}

/** Fire a toast from anywhere (components, mutation callbacks). */
export function toast(title: string, opts: { body?: string; tone?: ToastMsg['tone']; duration?: number } = {}) {
  const t: ToastMsg = { id: nextId++, title, body: opts.body, tone: opts.tone ?? 'info' };
  toasts = [...toasts, t];
  emit();
  const duration = opts.duration ?? 4200;
  // Exit the way it entered: flag `leaving` so the out animation plays, then remove.
  setTimeout(() => {
    toasts = toasts.map((x) => (x.id === t.id ? { ...x, leaving: true } : x));
    emit();
  }, duration - EXIT_MS);
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    emit();
  }, duration);
}

const toneStyles = {
  success: 'border-[var(--rx-success)] text-[var(--rx-success)]',
  danger: 'border-[var(--rx-danger)] text-[var(--rx-danger)]',
  info: 'border-[var(--rx-gold)] text-[var(--rx-gold)]',
} as const;

/** Mount once per app (root layout). */
export function Toaster() {
  const [items, setItems] = useState<ToastMsg[]>([]);
  useEffect(() => {
    listeners.push(setItems);
    return () => {
      listeners = listeners.filter((l) => l !== setItems);
    };
  }, []);
  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[calc(100%-32px)] max-w-sm pointer-events-none top-4 sm:top-auto sm:bottom-6">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx(
            'pointer-events-auto rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border-l-4 px-4 py-3 shadow-[var(--rx-shadow-card)]',
            t.leaving
              ? 'animate-[rx-toast-out_200ms_var(--rx-ease-in)_both]'
              : 'animate-[rx-toast-in_var(--rx-dur-med)_var(--rx-ease-out)_both]',
            toneStyles[t.tone ?? 'info'],
          )}
        >
          <p className="text-sm font-semibold">{t.title}</p>
          {t.body && <p className="text-xs text-[var(--rx-text-dim)] mt-0.5">{t.body}</p>}
        </div>
      ))}
    </div>
  );
}
