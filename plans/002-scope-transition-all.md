# 002 — Replace `transition-all` with scoped transitions on high-frequency primitives

- **Status**: DONE
- **Commit**: 4b453a3
- **Severity**: HIGH
- **Category**: Performance & Cohesion
- **Estimated scope**: 3 files (`packages/ui/src/primitives.tsx`, `packages/ui/src/tabs.tsx`, `packages/games/lucky-numbers/src/play.tsx`)

## Problem

Tailwind's `transition-all` compiles to `transition-property: all`, which makes the browser watch every animatable CSS property on the element for changes — not just the ones that actually change. This repeats, hand-typed, across the app's highest-frequency interactive elements:

```tsx
// packages/ui/src/primitives.tsx:37 — Button, rendered on nearly every screen
'inline-flex items-center justify-center gap-2 rounded-[var(--rx-radius-full)] transition-all duration-[var(--rx-dur-fast)] select-none',
```

```tsx
// packages/ui/src/tabs.tsx:39 — Tabs (category chips, leaderboard/play toggle)
'shrink-0 rounded-full px-4 min-h-[38px] text-sm font-semibold transition-all duration-[var(--rx-dur-fast)]',
```

```tsx
// packages/games/lucky-numbers/src/play.tsx:66 — the 99-button Lucky Numbers pick grid
'min-h-[44px] rounded-[var(--rx-radius-sm)] text-sm font-semibold tabular-nums transition-all duration-[var(--rx-dur-fast)]',
```

On Button, only `transform` (press), `box-shadow` (bevel-in/out swap), and `filter` (Tailwind's `hover:brightness-105`/`hover:brightness-110` compile to `filter: brightness(...)`) actually change. On Tabs and the pick-grid buttons, the active/selected state swaps `background-image` (a gradient) plus `box-shadow`, `color`, and `text-shadow` — background-image itself can't interpolate as a gradient-to-gradient crossfade in CSS regardless of what transition-property is set, so `transition-all` here isn't even buying a smoother look, just extra property-watching cost on a dense grid of 99 simultaneous buttons.

Per this repo's own animation rules (recorded in `docs/RAFFLEX_DESIGN_SYSTEM.md`), animating `transform`/`opacity` is preferred; `transition: all` is flagged as an anti-pattern precisely because it doesn't discriminate.

## Target

Add a shared, scoped transition utility class to `packages/ui/src/animations.css` (co-located with the other `.rx-*` utilities already defined there) instead of hand-typing `transition-all` in five places:

```css
/* packages/ui/src/animations.css — new utility, alongside .rx-grain / .rx-gloss / .rx-stitch */
.rx-pressable {
  transition-property: transform, box-shadow, filter;
  transition-duration: var(--rx-dur-fast);
  transition-timing-function: var(--rx-ease-out);
}
```

Then replace each `transition-all duration-[var(--rx-dur-fast)]` with `rx-pressable`:

```tsx
/* packages/ui/src/primitives.tsx:37 — target */
'inline-flex items-center justify-center gap-2 rounded-[var(--rx-radius-full)] rx-pressable select-none',
```

```tsx
/* packages/ui/src/tabs.tsx:39 — target */
'shrink-0 rounded-full px-4 min-h-[38px] text-sm font-semibold rx-pressable',
```

```tsx
/* packages/games/lucky-numbers/src/play.tsx:66 — target */
'min-h-[44px] rounded-[var(--rx-radius-sm)] text-sm font-semibold tabular-nums rx-pressable',
```

`Tabs` and the pick-grid buttons also change `color`/`text-shadow` on state swap, which `rx-pressable`'s `transform, box-shadow, filter` list doesn't cover — that's fine and intentional: color-only changes are cheap and don't need explicit `transition-property` listing to look fine snapping, but if a smooth color fade is wanted, extend the shared class to include `color` too (see Steps, step 3) rather than adding a 4th one-off transition string.

## Repo conventions to follow

- Tactile/motion utility classes are defined in `packages/ui/src/animations.css` and applied as plain Tailwind-adjacent class names (`.rx-grain`, `.rx-gloss`, `.rx-stitch`, `.rx-letterpress` — see that file's "Tactile utilities (skeuomorph v2)" section). `.rx-pressable` should be added to that same section, not a new file.
- Duration/easing tokens already exist in `packages/ui/src/tokens.css`: `--rx-dur-fast: 150ms`, `--rx-ease-out: cubic-bezier(0.22, 1, 0.36, 1)`. Reuse them; do not introduce new duration/easing values.
- `IconButton` in `packages/ui/src/primitives.tsx` (around line 61) already does this correctly by hand — `transition-colors duration-[var(--rx-dur-fast)]` — as a scoped, single-property transition. Use it as the pattern reference for "scope to what actually changes," even though the new shared class covers a different property set.

## Steps

1. In `packages/ui/src/animations.css`, add the `.rx-pressable` rule shown in Target, placed after the existing `.rx-gloss` rule in the "Tactile utilities (skeuomorph v2)" section.
2. In `packages/ui/src/primitives.tsx` line 37, replace `transition-all duration-[var(--rx-dur-fast)]` with `rx-pressable`.
3. In `packages/ui/src/tabs.tsx` line 39, replace `transition-all duration-[var(--rx-dur-fast)]` with `rx-pressable`. If a smooth color crossfade on tab activation is desired (optional, judgment call — the AUDIT allows leaving subtle color snaps as-is), extend the shared rule instead of a one-off: change the CSS rule in step 1 to `transition-property: transform, box-shadow, filter, color;` — do this once, centrally, not per-consumer.
4. In `packages/games/lucky-numbers/src/play.tsx` line 66, replace `transition-all duration-[var(--rx-dur-fast)]` with `rx-pressable`.
5. Leave `apps/web/src/components/nav.tsx:117` (`BottomTabs`, `transition-all duration-[var(--rx-dur-fast)]`) and `apps/web/src/components/game-card.tsx:13` (`GameCard`) untouched in this plan — `BottomTabs`' active-tab swap is core navigation (very high frequency; out of scope per AUDIT category 1, don't touch working nav feedback casually) and `game-card.tsx` is handled by plan 003, which changes its class structure anyway.

## Boundaries

- Do NOT modify `apps/web/src/components/nav.tsx` or `apps/web/src/components/game-card.tsx` in this plan.
- Do NOT change any duration or easing values — only which properties are watched.
- Do NOT add a new CSS-in-JS dependency or inline `style` objects — stay within the existing Tailwind-class + shared-utility-class pattern already used by `.rx-grain`/`.rx-gloss`.
- If `rx-pressable` is applied somewhere and visually changes a color transition that was previously implicit (browser default `transition: all` did technically cover `color`), that's expected and desired — the point is to be explicit, not to preserve every incidental behavior of `all`.

## Verification

- **Mechanical**: `pnpm typecheck` at repo root — expect no new errors. `pnpm --filter web build` (or `pnpm --filter admin build`, whichever imports the touched game package) should still produce a clean static export.
- **Feel check**:
  - Press and release the primary "Confirm & play" button on any game's entry sheet — the press-down travel (2px translate) and shadow collapse should feel identical to before this change (same duration, same easing).
  - Switch between category chips on `/games` — the active chip's gold background swap and shadow should look the same as before (snap on background-image is expected and was expected before too; only the property list changed).
  - Open Lucky Numbers, tap several of the 99 pick-grid numbers rapidly — no visual regression, no dropped frames (open the Performance panel in DevTools, record a rapid multi-tap sequence, confirm no layout thrashing warnings tied to this component).
  - Toggle `prefers-reduced-motion` — confirm the reduced-motion collapse in `animations.css`'s global media query still applies (it targets `*` so `.rx-pressable` is covered automatically; no separate handling needed).
- **Done when**: all three target files use `rx-pressable` instead of `transition-all duration-[var(--rx-dur-fast)]`, the new utility exists once in `animations.css`, and pressing/selecting these elements looks unchanged from before the change.
