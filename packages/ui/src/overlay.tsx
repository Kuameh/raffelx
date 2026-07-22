'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx, IconButton } from './primitives';

const EXIT_MS = 220;

function useLockScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/**
 * Keeps the overlay mounted for EXIT_MS after `open` flips false so the
 * exit animation can play (leave the way you came — spatial consistency).
 */
function useExitPresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  const closing = mounted && !open;
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    const id = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(id);
  }, [open, mounted]);
  return { mounted, closing };
}

/**
 * A CSS transition doesn't fire on first paint — there's no prior style value
 * to transition from. Render one frame at the "closed" values, then flip to
 * "entered" so the transition to open values actually plays. Resets whenever
 * the overlay unmounts and later remounts, so each fresh open re-enters.
 */
function useEntered(mounted: boolean) {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!mounted) {
      setEntered(false);
      return;
    }
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [mounted]);
  return entered;
}

function Overlay({ open, onClose, children }: { open: boolean; onClose: () => void; children: (closing: boolean) => ReactNode }) {
  const { mounted, closing } = useExitPresence(open);
  const entered = useEntered(mounted);
  // Visible (settled-open) whenever we've entered and aren't closing yet.
  const settled = entered && !closing;
  useLockScroll(mounted);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!mounted || typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        style={{
          opacity: settled ? 1 : 0,
          transitionProperty: 'opacity',
          transitionDuration: closing ? `${EXIT_MS}ms` : 'var(--rx-dur-med)',
          transitionTimingFunction: closing ? 'var(--rx-ease-in)' : 'var(--rx-ease-out)',
        }}
        onClick={closing ? undefined : onClose}
        aria-hidden
      />
      {children(settled)}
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
  const titleRef = useRef(title);
  if (open) titleRef.current = title;
  return (
    <Overlay open={open} onClose={onClose}>
      {(settled) => (
        <div
          role="dialog"
          aria-modal
          aria-label={titleRef.current}
          style={{
            transform: settled ? 'translateY(0)' : 'translateY(24px)',
            opacity: settled ? 1 : 0,
            transitionProperty: 'transform, opacity',
            transitionDuration: settled ? 'var(--rx-dur-slow)' : `${EXIT_MS}ms`,
            transitionTimingFunction: settled ? 'var(--rx-ease-out)' : 'var(--rx-ease-in)',
          }}
          className={cx(
            // Material tray sliding up: top-lit gradient, grain, bright top lip
            'rx-grain relative w-full sm:max-w-md bg-[image:var(--rx-grad-raised)] border border-[var(--rx-border-strong)] border-t-[rgba(255,255,255,0.14)] shadow-[var(--rx-shadow-sheet)]',
            'rounded-t-[var(--rx-radius-lg)] sm:rounded-[var(--rx-radius-lg)] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3',
            className,
          )}
        >
          {/* Grab handle: a physical groove, not a painted line */}
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--rx-bg)] shadow-[var(--rx-bevel-in)] sm:hidden" aria-hidden />
          <div className="flex items-center justify-between gap-2 mb-3">
            {titleRef.current && (
              <h2 className="text-lg font-bold text-[var(--rx-text)]" style={{ fontFamily: 'var(--rx-font-display)' }}>
                {titleRef.current}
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
      )}
    </Overlay>
  );
}

export const Dialog = Sheet;
