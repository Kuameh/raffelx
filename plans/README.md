# Animation improvement plans

Audited `apps/web` (+ the `packages/ui` and `packages/games` it consumes) against `AUDIT.md`'s eight categories, stamped at commit `4b453a3`. All four plans below were selected as the top findings by leverage and implemented in the same pass — see each plan's `Status`.

| # | Title | Severity | Category | Status |
|---|---|---|---|---|
| [001](001-sheet-interruptible-close.md) | Make Sheet/Overlay enter+exit interruptible | HIGH | Interruptibility | DONE |
| [002](002-scope-transition-all.md) | Replace `transition-all` with scoped transitions | HIGH | Performance & Cohesion | DONE |
| [003](003-gate-card-hover-lift.md) | Gate GameCard's hover lift behind `(hover: hover)` | MEDIUM | Physicality (false hover) | DONE |
| [004](004-notification-badge-entrance.md) | Animate the notification unread-dot's entrance | MEDIUM | Missed opportunity | DONE |

## Recommended execution order & dependencies

1. **002 first** — introduces the shared `.rx-pressable` utility class that 003 references (003's target code assumes 002 already swapped `game-card.tsx`'s `transition-all` for `rx-pressable`, though 003 also documents the fallback if applied standalone).
2. **003** — depends on 002 only for which exact class string appears on the same line; functionally independent otherwise.
3. **001** and **004** — fully independent of the above and each other; can be done in any order.

## Not planned (noted for the record)

- Skeleton→content pop-in on wallet, games-hub, and admin-dashboard data loads (LOW, additive). Common industry pattern; left as-is rather than padding the plan set — revisit if it's ever called out as feeling abrupt.
