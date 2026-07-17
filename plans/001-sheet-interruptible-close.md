# 001 — Make Sheet/Overlay enter+exit interruptible (transitions, not keyframes)

- **Status**: DONE
- **Commit**: 4b453a3
- **Severity**: HIGH
- **Category**: Interruptibility
- **Estimated scope**: 1 file (`packages/ui/src/overlay.tsx`), no new dependencies

## Problem

`packages/ui/src/overlay.tsx` animates both the backdrop and the sheet body with inline `animation:` (CSS `@keyframes`), swapping which keyframe plays based on a `closing` boolean:

```tsx
// packages/ui/src/overlay.tsx:50-59 — current
<div
  className="absolute inset-0 bg-black/60 backdrop-blur-sm"
  style={{
    animation: closing
      ? `rx-fade-out ${EXIT_MS}ms var(--rx-ease-in) both`
      : 'rx-fade var(--rx-dur-med) var(--rx-ease-out) both',
  }}
  onClick={closing ? undefined : onClose}
  aria-hidden
/>
```

```tsx
// packages/ui/src/overlay.tsx:89-93 — current
style={{
  animation: closing
    ? `rx-sheet-down ${EXIT_MS}ms var(--rx-ease-in) both`
    : 'rx-sheet-up var(--rx-dur-slow) var(--rx-ease-out) both',
}}
```

`@keyframes` always start from their `0%` frame — they do not know the element's current on-screen position. If a user closes a sheet and reopens it before the 220ms exit finishes (`EXIT_MS` at `packages/ui/src/overlay.tsx:6`), React re-renders with `closing = false`, which swaps the inline `animation` back to `rx-sheet-up`. That keyframe's `0%` is `translateY(24px); opacity: 0` (see `packages/ui/src/animations.css`), so the sheet visibly snaps down to that position and slides up again — a jump, not a reversal — even though a moment ago it was already most of the way open.

This is exactly the class of bug Apple's fluid-interface rule (animate from the *presentation* value, not the target) and this repo's own AUDIT.md category 4 call out: keyframes restart from zero on rapidly re-triggered/reversible UI; transitions retarget smoothly from whatever the current computed style is.

## Target

Drop the keyframe swap. Drive open/close with a boolean class list and CSS **transitions**, so re-triggering mid-animation retargets from the live value instead of restarting:

```tsx
// packages/ui/src/overlay.tsx — target shape for the backdrop
<div
  className={cx(
    'absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity',
    closing ? `duration-[${EXIT_MS}ms] ease-[var(--rx-ease-in)]` : 'duration-[var(--rx-dur-med)] ease-[var(--rx-ease-out)]',
  )}
  style={{ opacity: mounted && !closing ? 1 : 0 }}
  onClick={closing ? undefined : onClose}
  aria-hidden
/>
```

```tsx
// packages/ui/src/overlay.tsx — target shape for the sheet body
<div
  style={{
    transform: mounted && !closing ? 'translateY(0)' : 'translateY(24px)',
    opacity: mounted && !closing ? 1 : 0,
    transitionProperty: 'transform, opacity',
    transitionDuration: closing ? `${EXIT_MS}ms` : 'var(--rx-dur-slow)',
    transitionTimingFunction: closing ? 'var(--rx-ease-in)' : 'var(--rx-ease-out)',
  }}
  ...
>
```

The key property: because these are `transition`s reacting to a `style`/class value (not `@keyframes`), if `closing` flips back to `false` mid-transition, the browser starts the new transition from whatever `transform`/`opacity` the element is *currently* rendering — no jump.

A one-line mount trick is needed for the very first paint: the "open" transition must start from the closed values. Use the existing `mounted` boolean from `useExitPresence` (already returned by the hook) plus a `requestAnimationFrame`-deferred "entered" flag, OR simplify by keeping the existing `rx-sheet-up`/`rx-fade` `@keyframes` **only for the very first mount's entrance** (they're not the interruptibility problem — a sheet freshly opening from nothing has no "current state" to retarget from) and switching **only the closing path** to a transition. This is the smaller, lower-risk fix — see Steps.

## Repo conventions to follow

- Easing tokens live in `packages/ui/src/tokens.css`: `--rx-ease-out: cubic-bezier(0.22, 1, 0.36, 1)`, `--rx-ease-in: cubic-bezier(0.64, 0, 0.78, 0)`, durations `--rx-dur-med: 260ms`, `--rx-dur-slow: 450ms`. Do not invent new values — `EXIT_MS = 220` in `overlay.tsx:6` stays as the exit duration.
- `cx()` helper for conditional classes lives in `packages/ui/src/primitives.tsx` and is already imported in `overlay.tsx:4`.
- Good exemplar of transition-based (not keyframe) interactive state already in this repo: `packages/ui/src/primitives.tsx` `Button` component's `active:` press states use Tailwind's `transition-all` (itself flagged in plan 002, but structurally the right idea — state-driven transition, not a keyframe swap).

## Steps

1. In `packages/ui/src/overlay.tsx`, keep `rx-fade`/`rx-sheet-up` `@keyframes` (from `packages/ui/src/animations.css`) for the **entrance only** — i.e., when `mounted` just became `true` and `closing` is `false`. No change needed there; entrances aren't the bug (nothing to interrupt on first appearance).
2. For the **closing** path only: instead of switching to `animation: rx-fade-out ...` / `animation: rx-sheet-down ...`, apply an inline `style` that sets `opacity: 0` (backdrop) / `transform: translateY(24px); opacity: 0` (sheet) directly, paired with `transition: opacity ${EXIT_MS}ms var(--rx-ease-in)` (backdrop) and `transition: transform ${EXIT_MS}ms var(--rx-ease-in), opacity ${EXIT_MS}ms var(--rx-ease-in)` (sheet). Because this is a transition reacting to a style change (not a keyframe), if `closing` flips back to `false` before it finishes, the next render's entrance path (step 1) will itself need to also be transition-based FROM the current live values, not restart the `rx-sheet-up` keyframe from its 0%.
3. To make step 2 fully correct in both directions (reopen-while-closing must also not jump), convert the entrance to the same transition mechanism: drop the `rx-fade`/`rx-sheet-up` keyframes entirely from the inline `style` and instead always render `opacity`/`transform` as a function of `mounted && !closing`, with `transitionDuration`/`transitionTimingFunction` chosen by `closing` (per the Target code block above). Keep the keyframes in `animations.css` unused by this component from then on (do not delete them — `spin-win`/`scratch-card` reveal cards still use `rx-sheet-up` directly via `animate-[rx-sheet-up_...]` Tailwind classes elsewhere).
4. Verify `useExitPresence`'s `mounted` still gates `if (!mounted) return null;` at `overlay.tsx:47` unchanged — the mount/unmount lifecycle logic is correct as-is; only the *how it animates* changes.

## Boundaries

- Do NOT touch `packages/ui/src/animations.css` — the `rx-sheet-up`/`rx-sheet-down`/`rx-fade`/`rx-fade-out` keyframes stay defined there for other consumers (game reveal cards use `rx-sheet-up` directly).
- Do NOT change the `Sheet`/`Dialog` public API (`open`, `onClose`, `title`, `children`, `className` props) — only the internal animation mechanism.
- Do NOT touch `Toast`/`toast.tsx` — that's plan scope only for overlay.tsx (Sheet/Dialog). Toasts are keyed by a unique `id` per toast, so each is a fresh DOM node and doesn't have the same reopen-mid-close scenario; leave as-is.
- If the sheet's content re-renders and changes height while closing (e.g. `NotificationSheet` swapping from Skeleton to a list mid-close), that's out of scope — don't try to solve height changes here, only the open/close transform+opacity path.

## Verification

- **Mechanical**: `pnpm --filter web typecheck` and `pnpm --filter ui typecheck` (or root `pnpm typecheck`) — expect no new errors.
- **Feel check**:
  - Open the wallet "Buy coins" sheet, tap the X to close, then immediately (within ~150ms) tap "Buy coins" again. Confirm the sheet does **not** flash back down to the bottom before rising again — it should reverse smoothly from wherever it was.
  - In Chrome DevTools, open the Animations panel (More tools → Animations), set playback to 10%, repeat the close→reopen tap, and confirm no visible "snap to bottom" frame.
  - Toggle `prefers-reduced-motion` (Rendering panel) and confirm the sheet still opens/closes (near-instant per the global `animations.css` reduced-motion rule) with no console errors.
  - Confirm the backdrop and sheet still animate in sync (no backdrop-vs-sheet desync) on a normal, uninterrupted open and close.
- **Done when**: rapid close→reopen never shows a visible jump/restart, and a normal single open or single close still looks identical to before this change.
