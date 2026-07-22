# 004 — Animate the notification unread-dot's entrance

- **Status**: DONE
- **Commit**: 4b453a3
- **Severity**: MEDIUM
- **Category**: Missed opportunity (state indication)
- **Estimated scope**: 1 file (`apps/web/src/components/nav.tsx`)

## Problem

```tsx
// apps/web/src/components/nav.tsx:50-62 — current, inside function Bell()
<IconButton label="Notifications" onClick={() => setOpen(true)} className="relative">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path
      d="M12 3a6 6 0 0 0-6 6v3.3l-1.4 2.8a1 1 0 0 0 .9 1.4h13a1 1 0 0 0 .9-1.4L18 12.3V9a6 6 0 0 0-6-6Zm-2 15a2 2 0 0 0 4 0"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
  {unread > 0 && (
    <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-[var(--rx-gold)] ring-2 ring-[var(--rx-bg)]" aria-label={`${unread} unread`} />
  )}
</IconButton>
```

The gold unread dot is a bare conditional render (`{unread > 0 && (...)}`) with no transition. It mounts instantly the moment `unread` goes from `0` to `1+` (a notification arrived — result, referral reward, rate change, per `NotificationSheet`'s `KIND_ICON` map) and unmounts instantly when the user reads it (via `NotificationSheet`'s `markAllRead` mutation on open). This is precisely a "state change teleports with no bridge" moment from AUDIT.md category 8 — and it's also the one UI element in the app whose entire job is to signal "something happened, look here," which makes the lack of any entrance motion a genuine missed opportunity rather than just cosmetic. Frequency is occasional (whenever the notification count changes, not a high-frequency element), so it's eligible for standard animation.

## Target

Give the dot a small scale+fade entrance and exit using this repo's existing `rx-pop`-style vocabulary (a quick overshoot-then-settle, already used for balance-change feedback), plus a `key` so React remounts (and thus re-triggers the entrance) each time the unread count changes to a new nonzero value — not just on the 0→1 transition:

```tsx
// apps/web/src/components/nav.tsx — target
{unread > 0 && (
  <span
    key={unread}
    className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-[var(--rx-gold)] ring-2 ring-[var(--rx-bg)] animate-[rx-badge-in_220ms_var(--rx-ease-out)_both]"
    aria-label={`${unread} unread`}
  />
)}
```

```css
/* packages/ui/src/animations.css — new keyframe, alongside rx-toast-in/rx-pop */
@keyframes rx-badge-in {
  from { transform: scale(0.4); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  to { transform: scale(1); opacity: 1; }
}
```

This follows the "never `scale(0)`" rule loosely — `scale(0.4)` rather than `0` is used deliberately since a notification badge is small and rare enough that a slightly stronger pop (not just `0.9–0.97`) reads as more "a thing just happened" without feeling broken; the AUDIT's floor of avoiding literal `scale(0)` is still respected.

Unmounting (dot disappearing when read) is a plain instant removal, matching how `EmptyState`/conditional UI already behaves elsewhere in this codebase for "state resolved, get out of the way" moments — no exit animation is added for the disappear, since that's a resolution, not a new event needing attention.

## Repo conventions to follow

- Keyframes live in `packages/ui/src/animations.css`, grouped under "Shared keyframes referenced by @rafflex/ui components" and (for the newer additions) "Tactile utilities (skeuomorph v2)". Add `rx-badge-in` alongside `rx-pop` (both are "value/state changed, draw attention" keyframes).
- Easing/duration tokens: reuse `--rx-ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; use `220ms` inline (matching this repo's existing pattern of writing exact ms values for one-off animations, e.g. `rx-pop 180ms` in `apps/web/src/app/(app)/wallet/page.tsx` and `apps/web/src/components/nav.tsx`'s `BalanceChip`) rather than adding a new named duration token for a single consumer.
- The `key={unread}` remount trick is already the pattern used in this exact file for `BalanceChip` (`key={data.balance}` at `nav.tsx:35`) and in `apps/web/src/app/(app)/wallet/page.tsx` (`key={wallet.data.balance}`) — follow that precedent exactly.

## Steps

1. In `packages/ui/src/animations.css`, add the `@keyframes rx-badge-in` block shown in Target, placed near the existing `@keyframes rx-pop` definition.
2. In `apps/web/src/components/nav.tsx`, inside `function Bell()`, change the unread-dot `<span>` (around line 60-62) to add `key={unread}` and the class `animate-[rx-badge-in_220ms_var(--rx-ease-out)_both]`, per the Target code block.
3. Do not add any exit animation for the dot's disappearance — leave that as instant removal.

## Boundaries

- Do NOT modify `NotificationSheet` (`apps/web/src/components/notification-sheet.tsx`) — the mark-as-read logic and list rendering are out of scope.
- Do NOT add a badge-entrance animation anywhere else (e.g. do not touch `BalanceChip`'s existing `rx-pop` — that's already correct and out of scope for this plan).
- Do NOT make the dot animate on every render — the `key={unread}` must only change (and thus only re-trigger the entrance) when the unread *count* changes, not on unrelated re-renders of `Bell()`.

## Verification

- **Mechanical**: `pnpm --filter web typecheck` — expect no new errors.
- **Feel check**:
  - Use the app as a signed-in user with zero unread notifications, then trigger an event that creates one (e.g. play a game to completion so a result notification lands, per `NotificationSheet`'s `result` kind). Confirm the gold dot pops in with a small overshoot rather than simply appearing.
  - Open the notification bell (which triggers `markAllRead`) and confirm the dot disappears immediately with no jarring animation artifact (this is expected — exit is intentionally instant per Target).
  - Trigger two unread-increasing events in a row without opening the bell in between (e.g. two game results back to back) and confirm the badge re-pops on the second arrival too (proving the `key={unread}` remount is working, not just the very first 0→1 transition).
  - Toggle `prefers-reduced-motion` and confirm the badge still appears (state is preserved) with the animation collapsed to near-instant per the existing global reduced-motion rule in `animations.css`.
- **Done when**: the unread dot visibly announces its own arrival (small pop-in) instead of teleporting into existence, and disappears cleanly and instantly when read.
