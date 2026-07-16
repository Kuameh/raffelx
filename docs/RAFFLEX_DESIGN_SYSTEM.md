# RaffleX Design System — "Night Carnival"

**Status: law.** Every screen in `apps/web` and `apps/admin` maps to these tokens and primitives. New patterns must be added here in the same PR that introduces them. Companion visual reference: [RAFFLEX_DESIGN_SYSTEM.html](./RAFFLEX_DESIGN_SYSTEM.html).

## Direction

Playful but trustworthy — real money moves through this product. Dark-first "night carnival": deep ink surfaces, a single gold that always means **money/prizes/action**, and kente-inspired accents used only for categorization. Trust cues (fairness links, rate history, clear ledger) are first-class UI, not footnotes.

## Tokens

Source of truth: `packages/ui/src/tokens.css` (all prefixed `--rx-`).

### Color

| Token | Value | Use |
|---|---|---|
| `--rx-bg` | `#0B0E1A` | App background |
| `--rx-surface` / `-2` / `-3` | `#141829` / `#1C2138` / `#262C4A` | Cards / raised / interactive-raised |
| `--rx-border` / `-strong` | white @ 8% / 16% | Hairlines / inputs |
| `--rx-text` / `-dim` / `-faint` | `#F4F5F9` / `#9BA3BF` / `#626A8A` | Primary / secondary / labels |
| `--rx-gold` / `--rx-gold-deep` | `#F5B841` / `#D99A1B` | THE brand color: money, prizes, primary CTAs only |
| `--rx-text-on-gold` | `#221A05` | Text on gold fills |
| `--rx-green` `--rx-red` `--rx-violet` `--rx-cyan` | accents | Game category colors, sparing |
| `--rx-success(-bg)` / `--rx-danger(-bg)` | green/red @ 12% bg | Semantic states |

Rules: gold is never decorative — if it isn't money, a prize, or the primary action, don't use it. One gold CTA per view.

### Type

- Display: **Bricolage Grotesque** (`--rx-font-display`) — headings, big numbers, game names.
- Body: **Instrument Sans** (`--rx-font-body`) — everything else.
- Never swap base fonts for an aesthetic reference.
- Numbers (balances, counts) always `tabular-nums`.

### Radius & elevation

Cards 16px (`--rx-radius-md`), sheets/heroes 24px (`--rx-radius-lg`), pills/buttons full. Shadows: `--rx-shadow-card`, `--rx-shadow-sheet`, `--rx-shadow-glow-gold` (win moments only).

### Motion

| Token | Value | Use |
|---|---|---|
| `--rx-ease-out` | `cubic-bezier(0.22,1,0.36,1)` | Entrances, reveals, sheets |
| `--rx-ease-in-out` | `cubic-bezier(0.65,0,0.35,1)` | Moves, tab swaps |
| `--rx-dur-fast/med/slow` | 150/260/450ms | Micro / standard / sheet+reveal |

Game-specific choreography (wheel decel, scratch shimmer) is documented per game in `docs/GAME_PLUGIN_GUIDE.md`; `prefers-reduced-motion` collapses all animation (see `animations.css`).

## Primitives (`@rafflex/ui`)

`Button` (primary/secondary/ghost/danger, `loading`, min-height 44px) · `IconButton` (requires `label`) · `Card` (`glow` for win states) · `Badge` (tone = gold/green/red/violet/cyan/neutral) · `CoinAmount` + `CoinIcon` (the ONLY way to render coin values) · `Loader` / `Skeleton` (the ONLY loading states) · `EmptyState` · `StatTile` · `Sheet`/`Dialog` (bottom sheet on mobile, centered ≥sm) · `Tabs` (pill chips, scrollable) · `Sparkline` · `toast()` + `<Toaster/>`.

## Layout rules

- **Mobile-first.** Design at 375px, enhance up. Touch targets ≥44px (`--rx-touch`), inputs ≥16px font (no iOS zoom).
- Web app nav: bottom tab bar (mobile) ↔ top nav (desktop) with **full parity** — same five destinations.
- Page gutter: 16px mobile, 24px desktop; content max-width 640px (web) / 1100px (admin).
- Errors: always rendered from `getApiErrorText(err)` (`@rafflex/api-client`) — message AND details.
