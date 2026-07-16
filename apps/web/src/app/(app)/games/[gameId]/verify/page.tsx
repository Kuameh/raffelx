'use client';
import { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api, getApiErrorText, qk } from '@rafflex/api-client';
import { Badge, Card, EmptyState, Skeleton } from '@rafflex/ui';

export default function VerifyFairnessPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <VerifyFairnessContent />
    </Suspense>
  );
}

function VerifyFairnessContent() {
  const { gameId } = useParams<{ gameId: string }>();
  const sessionId = useSearchParams().get('session');
  const { data, isLoading, error } = useQuery({
    queryKey: qk.fairness(sessionId ?? ''),
    queryFn: () => api.games.verifyFairness(sessionId!),
    enabled: !!sessionId,
  });

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/games/${gameId}`} className="text-sm text-[var(--rx-text-dim)] min-h-[var(--rx-touch)] inline-flex items-center">
        ← Back to game
      </Link>
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Fairness check 🔍
      </h1>
      <p className="text-sm text-[var(--rx-text-dim)]">
        Before you played, RaffleX committed to this outcome by publishing a hash of the secret seeds. After the game, the seeds are
        revealed — recomputing the hash proves the result was never changed.
      </p>

      {!sessionId ? (
        <EmptyState icon="🔍" title="No session specified" body="Open this page from a game result to verify its fairness." />
      ) : isLoading ? (
        <Skeleton className="h-64" />
      ) : error ? (
        <Card className="p-4 text-sm text-[var(--rx-danger)]">{getApiErrorText(error)}</Card>
      ) : data ? (
        <Card className="p-4 flex flex-col gap-3 text-sm">
          <Row label="Session" value={data.session.id} />
          <Row label="Committed hash (before play)" value={data.session.seedHash} mono />
          <Row label="Server seed (revealed)" value={data.session.outcome!.serverSeed} mono />
          <Row label="Client seed" value={data.session.outcome!.clientSeed} mono />
          <Row label="Nonce" value={String(data.session.outcome!.nonce)} />
          <Row label="Recomputed hash" value={data.recomputedHash} mono />
          <Row label="Outcome" value={data.session.outcome!.label} />
          <div className="pt-2 border-t border-[var(--rx-border)]">
            {data.valid ? <Badge tone="green">✓ Hashes match — verified fair</Badge> : <Badge tone="red">✗ Hash mismatch — report this</Badge>}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold">{label}</p>
      <p className={mono ? 'font-mono text-xs break-all text-[var(--rx-text-dim)]' : 'text-[var(--rx-text)]'}>{value}</p>
    </div>
  );
}
