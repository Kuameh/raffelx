'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk } from '@rafflex/api-client';
import { Badge, Button, Card, CoinAmount, Skeleton, toast } from '@rafflex/ui';

export default function AdminGamesPage() {
  const qc = useQueryClient();
  const games = useQuery({ queryKey: qk.games, queryFn: api.games.list });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { status?: 'live' | 'paused'; featured?: boolean } }) => api.admin.updateGame(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.games }),
    onError: (e) => toast('Update failed', { body: getApiErrorText(e), tone: 'danger' }),
  });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Games
      </h1>
      {games.isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <Card className="divide-y divide-[var(--rx-border)]">
          {games.data?.map((g) => (
            <div key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="text-2xl" aria-hidden>
                {g.glyph}
              </span>
              <div className="flex-1 min-w-[160px]">
                <p className="text-sm font-bold">{g.name}</p>
                <p className="text-xs text-[var(--rx-text-faint)]">
                  {g.kind} · <CoinAmount value={g.entryCost} size={11} className="text-xs" /> · {g.playsToday.toLocaleString()} plays today
                </p>
              </div>
              <Badge tone={g.status === 'live' ? 'green' : 'red'}>{g.status}</Badge>
              {g.featured && <Badge tone="gold">featured</Badge>}
              <Button
                variant="secondary"
                onClick={() => update.mutate({ id: g.id, patch: { featured: !g.featured } })}
                className="min-h-[36px] px-3 text-xs"
              >
                {g.featured ? 'Unfeature' : 'Feature'}
              </Button>
              <Button
                variant={g.status === 'live' ? 'danger' : 'primary'}
                onClick={() => update.mutate({ id: g.id, patch: { status: g.status === 'live' ? 'paused' : 'live' } })}
                className="min-h-[36px] px-3 text-xs"
              >
                {g.status === 'live' ? 'Pause' : 'Go live'}
              </Button>
            </div>
          ))}
        </Card>
      )}
      <p className="text-xs text-[var(--rx-text-faint)]">
        New games ship as packages registered in @rafflex/games-catalog — see docs/GAME_PLUGIN_GUIDE.md.
      </p>
    </div>
  );
}
