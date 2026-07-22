# RaffleX Design System — "Night Carnival"

**Status: law.** Every screen in `apps/web` and `apps/admin` maps to these tokens and primitives. New patterns must be added here in the same PR that introduces them. Companion visual reference: [RAFFLEX_DESIGN_SYSTEM.html](./RAFFLEX_DESIGN_SYSTEM.html).

## Direction

Playful but trustworthy — real money moves through this product. Dark-first "night carnival": deep ink surfaces, a single gold that always means **money/prizes/action**, and kente-inspired accents used only for categorization. Trust cues (fairness links, rate history, clear ledger) are first-class UI, not footnotes.

**v2 — tactile skeuomorph layer.** The whole interface is now built as physical material (ref: namethatui.com/styles/skeuomorphism): one top-down light source everywhere, raised things bulge (top highlight + bottom shade), recessed things sink (inner top shadow), surfaces carry grain, and games sit on stitched felt tables. Flat unshaded fills are a violation — every surface must read as *made of something*.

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

### Material (tactile layer)

| Token / class | Value | Use |
|---|---|---|
| `--rx-grad-surface` / `--rx-grad-raised` | top-lit ink gradients | Card faces / buttons, sheets, trays |
| `--rx-grad-gold` | `#FFD873 → #F5B841 → #D99A1B` | Primary buttons, active tab, coin faces |
| `--rx-grad-felt` | radial green felt | Game tables only |
| `--rx-bevel-out` / `--rx-bevel-out-gold` | top inner highlight + bottom shade + drop | Anything raised |
| `--rx-bevel-in` | inner top shadow | Anything recessed: inputs, badges, active nav, tab tracks |
| `--rx-noise` | SVG grain data-URI | Via `.rx-grain` on material surfaces |
| `--rx-letterpress(-on-gold)` | 1px text-shadow | Stamped text on raised surfaces |
| `.rx-gloss` | radial specular overlay | Balls, targets, coins — anything spherical |
| `.rx-stitch` | inset dashed seam | Felt/leather panels |

Rules: **one light source, top-down** — never mix highlight directions. Pressed state = travel down 1–2px + `--rx-bevel-in` (shadow collapses), never opacity-only. Active nav/tab = pressed *into* the tray, not painted. Gold gradient carries the same "money only" restriction as flat gold.

### Motion

| Token | Value | Use |
|---|---|---|
| `--rx-ease-out` | `cubic-bezier(0.22,1,0.36,1)` | Entrances, reveals, sheets |
| `--rx-ease-in` | `cubic-bezier(0.64,0,0.78,0)` | Exits only — the mirror of ease-out |
| `--rx-ease-in-out` | `cubic-bezier(0.65,0,0.35,1)` | Moves, tab swaps |
| `--rx-dur-fast/med/slow` | 150/260/450ms | Micro / standard / sheet+reveal |

Motion rules (Apple-design pass): **everything exits the way it entered** — sheets slide back down (`rx-sheet-down`, 220ms `--rx-ease-in`), toasts fade back up (`rx-toast-out`, 200ms); never unmount an overlay instantly. Grids/rails on occasional pages stagger in with `rx-rise` (240ms, 40ms/item, capped at item 8). Balance displays pop (`rx-pop`, 180ms) when the value changes — money moments only, never lists being read. Core navigation never animates.

Game-specific choreography (wheel decel, scratch shimmer) is documented per game in `docs/GAME_PLUGIN_GUIDE.md`; `prefers-reduced-motion` collapses all animation (see `animations.css`).

### Sound (`@rafflex/sound`)

Sound is the audible half of the tactile layer. Every cue is **synthesized live** via the Web Audio API — no audio files, no dependencies, one shared `AudioContext` behind a single master bus (mute/volume is one click-free ramp). The palette is declarative: a cue is a set of layered tone/noise envelopes + an optional shimmer tail in `packages/sound/src/recipes.ts`; add one there without touching the audio graph.

| Group | Cues | Where |
|---|---|---|
| UI | `tap` `press` `release` `toggle` `hover` `nav` | `Button`/`IconButton` fire on `pointerdown` automatically |
| Selection | `select` `deselect` | Token pick/clear (pitch climbs as a slip fills) |
| Money & system | `coin` `notify` `success` `error` | Payout shower, confirmations, refusals |
| Game motion | `whoosh` `tick` `countdown` `go` `reveal` `scratch` | Anticipation & reveals |
| Outcomes | `nearMiss` `lose` `winSmall` `winBig` `jackpot` | Tiered by prize size; misses are neutral, not punishing |
| Game texture | `ballDrop` `ballMatch` `hit` `comboBreak` | Per-game flavour |

Rules: **cues are quiet and short** (soft envelopes, never a hard transient). `play(name, { transpose, gain })` shifts pitch (semitones) and level per call — choreography rides pitch up for anticipation (wheel `tick`s accelerating, countdown pips, ascending coins/picks) and relaxes it to settle. Losses use `nearMiss`/`lose`, never a buzzer. Sound respects a user preference persisted in `localStorage` (`rafflex.sound`) and is unlocked on the first gesture; the engine is a no-op during SSR, before any gesture, and when muted. Mount `<SoundProvider>` once at the app root; expose `<SoundToggle/>` in the shell and `<SoundControl/>` (toggle + volume) on settings. Games call `useSound().play(...)`. Audition & tune the palette at `/sound-lab` (dev-only). Reduced-motion collapses *visuals*; sound is governed by the mute toggle, independently.

## Primitives (`@rafflex/ui`)

`Button` (primary/secondary/ghost/danger, `loading`, min-height 44px) · `IconButton` (requires `label`) · `Card` (`glow` for win states) · `Badge` (tone = gold/green/red/violet/cyan/neutral) · `CoinAmount` + `CoinIcon` (the ONLY way to render coin values) · `Loader` / `Skeleton` (the ONLY loading states) · `EmptyState` · `StatTile` · `Sheet`/`Dialog` (bottom sheet on mobile, centered ≥sm) · `Tabs` (pill chips, scrollable) · `Sparkline` · `toast()` + `<Toaster/>`.

## Admin shell (sidebar)

`apps/admin` uses a collapsible sidebar whose **structure** is ported from shadcn's `sidebar-07` block (workspace switcher → collapsible nav groups → user footer → rail, plus a `SidebarInset` with a trigger + breadcrumb header), but **skinned entirely in this design system** — no Radix, no lucide, no shadcn theme. Behavior parity with sidebar-07: collapse-to-icon (⌘B or the rail), cookie-persisted state, mobile off-canvas drawer, native-`title` tooltips on the icon rail. Components live in `apps/admin/src/components/sidebar/`. Sidebar widths are admin-scoped tokens: `--rx-sidebar-w` (15rem) / `--rx-sidebar-w-icon` (3.5rem). The web player app keeps its own top-nav + bottom-tab shell — the sidebar is admin-only.

## Layout rules

- **Mobile-first.** Design at 375px, enhance up. Touch targets ≥44px (`--rx-touch`), inputs ≥16px font (no iOS zoom).
- Web app nav: bottom tab bar (mobile) ↔ top nav (desktop) with **full parity** — same five destinations.
- Page gutter: 16px mobile, 24px desktop; content max-width 640px (web) / 1100px (admin).
- Errors: always rendered from `getApiErrorText(err)` (`@rafflex/api-client`) — message AND details.
