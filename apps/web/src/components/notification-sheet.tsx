'use client';
import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { EmptyState, Sheet, Skeleton, cx } from '@rafflex/ui';

const KIND_ICON: Record<string, string> = {
  result: '🏆',
  wallet: '👛',
  referral: '🤝',
  rate: '📈',
  promo: '🎁',
  system: '📣',
};

export function NotificationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: qk.notifications, queryFn: api.notifications.list, enabled: open });
  const markRead = useMutation({
    mutationFn: api.notifications.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  });

  useEffect(() => {
    if (open && data?.some((n) => !n.read)) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data]);

  return (
    <Sheet open={open} onClose={onClose} title="Notifications" className="max-h-[80vh] overflow-y-auto">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : !data?.length ? (
        <EmptyState icon="🔕" title="Nothing yet" body="Results, rewards and rate changes will land here." />
      ) : (
        <ul className="flex flex-col divide-y divide-[var(--rx-border)]">
          {data.map((n) => (
            <li key={n.id} className={cx('flex gap-3 py-3', !n.read && 'bg-[var(--rx-gold-glow)]/20 -mx-2 px-2 rounded-[var(--rx-radius-sm)]')}>
              <span className="text-xl shrink-0" aria-hidden>
                {KIND_ICON[n.kind] ?? '📣'}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="text-xs text-[var(--rx-text-dim)]">{n.body}</p>
                <p className="text-[10px] text-[var(--rx-text-faint)] mt-1">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
