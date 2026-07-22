'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk, type GameSession } from '@rafflex/api-client';
import { getGameDef } from '@rafflex/games-catalog';
import type { GameOutcome, SessionSummary } from '@rafflex/game-sdk';
import { Badge, Button, Card, CoinAmount, EmptyState, Sheet, Skeleton, Tabs, cx, toast } from '@rafflex/ui';
import { useAuthStore } from '@/lib/auth-store';

export default function GameDetailPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const authStatus = useAuthStore((s) => s.status);

  const def = getGameDef(gameId);
  const game = useQuery({ queryKey: qk.game(gameId), queryFn: () => api.games.get(gameId), enabled: !!def });
  const wallet = useQuery({ queryKey: qk.wallet, queryFn: api.wallet.get, enabled: authStatus === 'authed' });
  const gameState = useQuery({
    queryKey: qk.gameState(gameId),
    queryFn: () => api.games.state(gameId),
    enabled: !!def && authStatus === 'authed',
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [session, setSession] = useState<GameSession | null>(null);
  const [lastInput, setLastInput] = useState<Record<string, unknown> | undefined>(undefined);
  const [summary, setSummary] = useState<SessionSummary>({ spins: 0, wonCoins: 0 });
  const [tab, setTab] = useState('play');

  const invalidateMoney = () => {
    qc.invalidateQueries({ queryKey: qk.wallet });
    qc.invalidateQueries({ queryKey: qk.ledger });
    qc.invalidateQueries({ queryKey: qk.winners });
    qc.invalidateQueries({ queryKey: qk.notifications });
    qc.invalidateQueries({ queryKey: qk.game(gameId) });
    qc.invalidateQueries({ queryKey: qk.gameState(gameId) });
  };

  const enter = useMutation({
    mutationFn: (input?: Record<string, unknown>) => api.games.enter(gameId, input),
    onSuccess: (s) => {
      setConfirmOpen(false);
      setSetupOpen(false);
      setSession(s);
      invalidateMoney();
    },
    onError: (err) => {
      toast('Could not start game', { body: getApiErrorText(err), tone: 'danger' });
    },
  });

  const settle = useMutation({
    mutationFn: (sessionId: string) => api.games.settle(sessionId),
    onSuccess: (s) => {
      invalidateMoney();
      const o = s.outcome;
      if (o) setSummary((prev) => ({ spins: prev.spins + 1, wonCoins: prev.wonCoins + o.prizeCoins }));
      if (o && o.prizeCoins > 0) toast(`+${o.prizeCoins} coins`, { body: o.label, tone: 'success' });
    },
  });

  if (!def) {
    return (
      <EmptyState
        icon="🕳️"
        title="Game not found"
        body="This game is not registered on the platform."
        action={
          <Link href="/games">
            <Button variant="secondary">Back to games</Button>
          </Link>
        }
      />
    );
  }

  const handleSettled = (o: GameOutcome) => {
    if (session) settle.mutate(session.id);
    void o;
  };

  const submitScore =
    def.meta.kind === 'skill' && session
      ? async (score: number) => {
          const row = await api.games.submitScore(session.id, score);
          qc.invalidateQueries({ queryKey: qk.leaderboard(gameId) });
          return row;
        }
      : undefined;

  const handleExit = () => {
    setSession(null);
    setSummary({ spins: 0, wonCoins: 0 });
    invalidateMoney();
  };

  // Stay-in-game "spin again": re-enter with the same input; a fresh session
  // remounts the Play surface (keyed by session id) while the tally persists.
  const handleReplay = () => enter.mutate(lastInput);

  const startPlay = () => {
    if (authStatus !== 'authed') {
      router.push(`/login?next=/games/${gameId}`);
      return;
    }
    setConfirmOpen(true);
  };

  const freeReady = gameState.data?.freeSpinAvailable === true;
  const insufficient = !freeReady && wallet.data !== undefined && wallet.data.balance < def.meta.entryCost;
  const paused = game.data?.status === 'paused';

  /* -------- setup phase (e.g. lotto pick slip) before the entry is debited -------- */
  if (setupOpen && !session && def.Setup) {
    const Setup = def.Setup;
    return (
      <div>
        <button onClick={() => setSetupOpen(false)} className="text-sm text-[var(--rx-text-dim)] mb-2 min-h-[var(--rx-touch)] inline-flex items-center">
          ← Back to {def.meta.name}
        </button>
        <GameTable>
          <Setup
            onSubmit={(input) => {
              setLastInput(input);
              enter.mutate(input);
            }}
            submitting={enter.isPending}
            onExit={() => setSetupOpen(false)}
          />
        </GameTable>
      </div>
    );
  }

  /* -------- playing: full-bleed plugin surface -------- */
  if (session) {
    const Play = def.Play;
    return (
      <div>
        <button onClick={handleExit} className="text-sm text-[var(--rx-text-dim)] mb-2 min-h-[var(--rx-touch)] inline-flex items-center">
          ← Exit game
        </button>
        <GameTable>
          <Play
            key={session.id}
            session={session}
            outcome={session.outcome!}
            onSettled={handleSettled}
            submitScore={submitScore}
            onExit={handleExit}
            onReplay={def.decideOutcome ? handleReplay : undefined}
            replayPending={enter.isPending}
            context={gameState.data}
            sessionSummary={summary}
          />
        </GameTable>
      </div>
    );
  }

  const Showcase = def.Showcase;

  /* -------- detail / storefront -------- */
  return (
    <div className="flex flex-col gap-4">
      <Link href="/games" className="text-sm text-[var(--rx-text-dim)] min-h-[var(--rx-touch)] inline-flex items-center">
        ← All games
      </Link>

      {/* Games with a rich Showcase lead with it; others get the glyph hero. */}
      {!Showcase && (
        <div
          className="rx-grain rx-stitch relative flex items-center justify-center h-40 rounded-[var(--rx-radius-lg)] text-7xl shadow-[var(--rx-bevel-out)] [text-shadow:0_6px_12px_rgba(0,0,0,0.45)]"
          style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${def.meta.themeColor} 26%, var(--rx-surface)) 0%, color-mix(in srgb, ${def.meta.themeColor} 10%, var(--rx-surface)) 100%)` }}
          aria-hidden
        >
          {def.meta.glyph}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            {def.meta.name}
          </h1>
          <p className="text-sm text-[var(--rx-text-dim)]">{def.meta.tagline}</p>
        </div>
        <Badge tone={def.meta.kind === 'skill' ? 'violet' : 'cyan'}>{def.meta.kind}</Badge>
      </div>

      {game.data && (
        <p className="text-xs text-[var(--rx-text-faint)]">
          {game.data.playsToday.toLocaleString()} plays today · status: {game.data.status}
        </p>
      )}

      {def.meta.kind === 'skill' && (
        <Tabs items={[{ value: 'play', label: 'Play' }, { value: 'leaderboard', label: 'Leaderboard' }]} value={tab} onChange={setTab} />
      )}

      {tab === 'leaderboard' && def.meta.kind === 'skill' ? (
        <Leaderboard gameId={gameId} />
      ) : Showcase ? (
        <Showcase meta={game.data ?? { ...def.meta, status: 'live', featured: false, playsToday: 0 }} context={gameState.data} balance={wallet.data?.balance} canPlay={!paused} onPlay={startPlay} />
      ) : (
        <>
          <Card className="p-4">
            <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">How it works</p>
            <ul className="flex flex-col gap-1.5">
              {def.rules.map((r, i) => (
                <li key={i} className="text-sm text-[var(--rx-text-dim)] flex gap-2">
                  <span className="text-[var(--rx-gold)]">•</span>
                  {r}
                </li>
              ))}
            </ul>
          </Card>

          {authStatus === 'guest' ? (
            <Button size="lg" full onClick={() => router.push(`/login?next=/games/${gameId}`)}>
              Sign in to play
            </Button>
          ) : (
            <Button size="lg" full onClick={startPlay} disabled={paused}>
              {paused ? (
                'Temporarily paused'
              ) : (
                <>
                  Play for <CoinAmount value={def.meta.entryCost} className="text-inherit" size={15} />
                </>
              )}
            </Button>
          )}
        </>
      )}

      {/* Rules recap for showcase games (the showcase itself is the storefront) */}
      {Showcase && (
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">How it works</p>
          <ul className="flex flex-col gap-1.5">
            {def.rules.map((r, i) => (
              <li key={i} className="text-sm text-[var(--rx-text-dim)] flex gap-2">
                <span className="text-[var(--rx-gold)]">•</span>
                {r}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Confirm entry */}
      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title={`Enter ${def.meta.name}`}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] px-4 py-3">
            <span className="text-sm text-[var(--rx-text-dim)]">Entry cost</span>
            {freeReady ? <Badge tone="green">Free daily spin 🎁</Badge> : <CoinAmount value={def.meta.entryCost} />}
          </div>
          <div className="flex items-center justify-between rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] px-4 py-3">
            <span className="text-sm text-[var(--rx-text-dim)]">Your balance</span>
            <CoinAmount value={wallet.data?.balance ?? 0} className={cx(insufficient && 'text-[var(--rx-danger)]')} />
          </div>
          {insufficient ? (
            <>
              <p className="text-sm text-[var(--rx-danger)]">Not enough coins for this game.</p>
              <Link href="/wallet?buy=1">
                <Button full>Buy coins</Button>
              </Link>
            </>
          ) : (
            <Button
              full
              size="lg"
              loading={enter.isPending}
              onClick={() => {
                if (def.Setup) {
                  setConfirmOpen(false);
                  setSetupOpen(true);
                } else {
                  setLastInput(undefined);
                  enter.mutate(undefined);
                }
              }}
            >
              {def.Setup ? 'Continue' : freeReady ? 'Take free spin' : 'Confirm & play'}
            </Button>
          )}
          <p className="text-[11px] text-[var(--rx-text-faint)] text-center">Outcome committed via provably-fair hash before you play.</p>
        </div>
      </Sheet>
    </div>
  );
}

/** The felt game table every play surface sits on — stitched edge, top-lit, grained. */
function GameTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="rx-grain rx-stitch relative rounded-[var(--rx-radius-lg)] bg-[image:var(--rx-grad-felt)] shadow-[var(--rx-bevel-out)] p-4 sm:p-6">
      {children}
    </div>
  );
}

function Leaderboard({ gameId }: { gameId: string }) {
  const { data, isLoading } = useQuery({ queryKey: qk.leaderboard(gameId), queryFn: () => api.games.leaderboard(gameId) });
  if (isLoading)
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  if (!data?.length) return <EmptyState icon="🏅" title="No scores yet" body="Be the first on this week's board." />;
  return (
    <Card className="divide-y divide-[var(--rx-border)]">
      {data.slice(0, 10).map((row) => (
        <div key={row.userId} className={cx('flex items-center gap-3 px-4 py-3', row.isYou && 'bg-[var(--rx-gold-glow)]/20')}>
          <span className="w-8 text-center font-bold text-[var(--rx-text-dim)]">{row.rank <= 3 ? ['🥇', '🥈', '🥉'][row.rank - 1] : row.rank}</span>
          <span className="flex-1 text-sm font-semibold truncate">
            {row.name}
            {row.isYou && <span className="text-[var(--rx-gold)]"> (you)</span>}
          </span>
          <span className="text-sm tabular-nums font-bold">{row.score.toLocaleString()}</span>
          {row.prizeCoins && <CoinAmount value={row.prizeCoins} size={13} className="text-xs text-[var(--rx-gold)]" />}
        </div>
      ))}
    </Card>
  );
}
