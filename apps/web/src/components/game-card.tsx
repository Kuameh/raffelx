'use client';
import Link from 'next/link';
import type { GameRuntimeMeta } from '@rafflex/api-client';
import { Badge, Card, CoinAmount } from '@rafflex/ui';

const KIND_TONE = { instant: 'cyan', skill: 'violet', draw: 'green' } as const;

export function GameCard({ game }: { game: GameRuntimeMeta }) {
  const comingSoon = game.status === 'coming-soon';
  return (
    <Link href={comingSoon ? '#' : `/games/${game.id}`} aria-disabled={comingSoon} className={comingSoon ? 'pointer-events-none' : ''}>
      {/* A physical game tile: lifts toward you on hover, presses down on tap */}
      <Card className="p-4 h-full flex flex-col gap-3 rx-pressable [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[var(--rx-bevel-in)]">
        <div
          className="flex items-center justify-center h-24 rounded-[var(--rx-radius-sm)] text-5xl shadow-[var(--rx-bevel-in)] [text-shadow:0_4px_8px_rgba(0,0,0,0.4)]"
          style={{
            background: `linear-gradient(180deg, color-mix(in srgb, ${game.themeColor} 8%, var(--rx-bg)) 0%, color-mix(in srgb, ${game.themeColor} 18%, var(--rx-surface-2)) 100%)`,
          }}
          aria-hidden
        >
          {game.glyph}
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-bold leading-tight" style={{ fontFamily: 'var(--rx-font-display)' }}>
              {game.name}
            </p>
            <p className="text-xs text-[var(--rx-text-dim)] mt-0.5 line-clamp-2">{game.tagline}</p>
          </div>
          <Badge tone={comingSoon ? 'neutral' : KIND_TONE[game.kind]}>{comingSoon ? 'Soon' : game.kind}</Badge>
        </div>
        <div className="mt-auto flex items-center justify-between text-xs text-[var(--rx-text-faint)]">
          {comingSoon ? <span>Coming soon</span> : <CoinAmount value={game.entryCost} size={13} className="text-sm" />}
          {!comingSoon && <span>{game.playsToday.toLocaleString()} plays today</span>}
        </div>
      </Card>
    </Link>
  );
}
