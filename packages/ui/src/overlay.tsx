'use client';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx, IconButton } from './primitives';

function useLockScroll(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}

function Overlay({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useLockScroll(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-[rx-fade_var(--rx-dur-med)_var(--rx-ease-out)]"
        onClick={onClose}
        aria-hidden
      />
      {children}
    </div>,
    document.body,
  );
}

/** Mobile-first bottom sheet; becomes a centered dialog on ≥sm screens. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Overlay open={open} onClose={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        className={cx(
          // Material tray sliding up: top-lit gradient, grain, bright top lip
          'rx-grain relative w-full sm:max-w-md bg-[image:var(--rx-grad-raised)] border border-[var(--rx-border-strong)] border-t-[rgba(255,255,255,0.14)] shadow-[var(--rx-shadow-sheet)]',
          'rounded-t-[var(--rx-radius-lg)] sm:rounded-[var(--rx-radius-lg)] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3',
          'animate-[rx-sheet-up_var(--rx-dur-slow)_var(--rx-ease-out)]',
          className,
        )}
      >
        {/* Grab handle: a physical groove, not a painted line */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--rx-bg)] shadow-[var(--rx-bevel-in)] sm:hidden" aria-hidden />
        <div className="flex items-center justify-between gap-2 mb-3">
          {title && (
            <h2 className="text-lg font-bold text-[var(--rx-text)]" style={{ fontFamily: 'var(--rx-font-display)' }}>
              {title}
            </h2>
          )}
          <IconButton label="Close" onClick={onClose} className="-mr-2">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </IconButton>
        </div>
        {children}
      </div>
    </Overlay>
  );
}

export const Dialog = Sheet;
