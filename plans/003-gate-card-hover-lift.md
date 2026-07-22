# 003 — Gate GameCard's hover lift behind a hover-capable media query

- **Status**: DONE
- **Commit**: 4b453a3
- **Severity**: MEDIUM
- **Category**: Physicality & origin (false-hover on touch)
- **Estimated scope**: 1 file (`apps/web/src/components/game-card.tsx`)

## Problem

```tsx
// apps/web/src/components/game-card.tsx:12-13 — current
{/* A physical game tile: lifts toward you on hover, presses down on tap */}
<Card className="p-4 h-full flex flex-col gap-3 transition-all duration-[var(--rx-dur-fast)] hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)]">
```

`hover:-translate-y-0.5` compiles to a bare `:hover` selector with no `@media (hover: hover)` gate. RaffleX is mobile-first (bottom tab bar, 44px touch targets, per `docs/RAFFLEX_DESIGN_SYSTEM.md`) and `GameCard` is the primary tile on the most-visited surfaces (`/` featured rail, `/games` hub grid). On iOS Safari and most Android touch browsers, tapping an element with a `:hover` style triggers that hover state, and it does not clear until the user taps something else — so on a touch device, tapping a game card visibly lifts it via `-translate-y-0.5`, and it stays lifted (a "stuck hover") until another tap elsewhere clears it. This looks like a rendering glitch, not intentional design, on the exact surface most users interact with first.

The `:active` press feedback (`active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)]`) is correct and unaffected — it already fires on tap and is the right feedback for touch.

## Target

Gate the hover-only lift behind `@media (hover: hover) and (pointer: fine)` so it only applies on devices that have a real hover-capable pointer (mouse/trackpad), leaving touch devices with just the (already-correct) `:active` press-down:

```tsx
// apps/web/src/components/game-card.tsx — target
<Card className="p-4 h-full flex flex-col gap-3 rx-pressable [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)]">
```

(`rx-pressable` here assumes plan 002 has been applied first, replacing `transition-all duration-[var(--rx-dur-fast)]`; if plan 002 is not applied, keep `transition-all duration-[var(--rx-dur-fast)]` unchanged and only add the hover media-query gate.)

Tailwind v4's built-in `hover:` variant does **not** auto-gate behind `(hover: hover)` — this repo is on Tailwind v4 per `apps/web/package.json`'s dependency on `tailwindcss@^4`, so the explicit arbitrary-variant media query above is required rather than relying on a hypothetical automatic behavior.

## Repo conventions to follow

- This repo uses Tailwind arbitrary variants elsewhere for one-off CSS not covered by a named utility (e.g. `apps/web/src/app/globals.css` arbitrary values). Follow that same "arbitrary variant inline" pattern here rather than introducing a new named Tailwind plugin/config change, since this is the only hover-lift instance in the codebase (confirmed by grep — no other `hover:-translate` or `hover:translate` usage exists in `apps/web/src` or `packages/ui/src` or `packages/games`).
- If plan 002 (`002-scope-transition-all.md`) has already replaced `transition-all duration-[var(--rx-dur-fast)]` with `rx-pressable` on this same line, keep that substitution — do not revert it back to `transition-all`.

## Steps

1. Open `apps/web/src/components/game-card.tsx`.
2. On line 13 (the `<Card className="...">` string), change `hover:-translate-y-0.5` to `[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5`.
3. Confirm `active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)]` is left untouched — that's the correct, always-on touch feedback and is not part of this finding.
4. If plan 002 has already run, the `transition-all duration-[var(--rx-dur-fast)]` on this line will already read `rx-pressable` — leave it as `rx-pressable`. If plan 002 has not run, leave `transition-all duration-[var(--rx-dur-fast)]` exactly as it is; this plan only changes the hover variant, not the transition-property.

## Boundaries

- Do NOT modify `packages/ui/src/primitives.tsx`'s `Card` component itself — only the `GameCard` wrapper in `apps/web/src/components/game-card.tsx` that applies the hover class.
- Do NOT remove or alter the `:active` press feedback.
- Do NOT touch any other file — this is a single-line, single-file change.

## Verification

- **Mechanical**: `pnpm --filter web typecheck` — expect no new errors (this is a pure className string edit, no logic change).
- **Feel check**:
  - On a real touch device or Chrome DevTools' device toolbar with touch simulation enabled, tap a game card on `/games` or the home featured rail. Confirm the card does **not** lift and stay lifted after the tap — it should only show the `:active` press-down (2px translate + inset shadow) while actively pressed, then return to rest.
  - On desktop with a mouse, hover a game card and confirm the lift (`-translate-y-0.5`) still works exactly as before — this change must not remove the desktop hover affordance, only gate it away from touch.
  - In DevTools' Rendering panel, there's no direct toggle for `(hover: hover)` — instead, use the Device Toolbar (Cmd+Shift+M) to simulate a touch device, which sets `(hover: none) and (pointer: coarse)`, and confirm the lift class no longer applies (inspect the computed style — `transform` should stay `none` on tap, only `:active` should apply).
- **Done when**: mouse/trackpad users still see the hover lift; touch users see only the press-down feedback with no persistent stuck lift after tapping.
