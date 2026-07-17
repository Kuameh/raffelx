'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '@rafflex/api-client';
import { EmptyState, Skeleton, Tabs } from '@rafflex/ui';
import { GameCard } from '@/components/game-card';

const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'instant', label: 'Instant' },
  { value: 'skill', label: 'Skill' },
  { value: 'draw', label: 'Draws' },
];

export default function GamesHubPage() {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const games = useQuery({ queryKey: qk.games, queryFn: api.games.list });

  const filtered = useMemo(() => {
    let list = games.data ?? [];
    if (category !== 'all') list = list.filter((g) => g.kind === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((g) => g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q));
    }
    return list;
  }, [games.data, category, search]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Games
      </h1>
      <input
        type="search"
        placeholder="Search games…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] placeholder:text-[var(--rx-text-faint)] focus:outline-none focus:border-[var(--rx-gold)]"
      />
      <Tabs items={CATEGORIES} value={category} onChange={setCategory} />
      {games.isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : filtered.length === 0 ? (
        category === 'draw' ? (
          <EmptyState icon="🎰" title="Draws are coming soon" body="Scheduled raffles with cash and physical prizes — phones, gadgets and more." />
        ) : (
          <EmptyState icon="🔍" title="No games match" body="Try a different search or category." />
        )
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((g, i) => (
            <div key={g.id} className="animate-[rx-rise_240ms_var(--rx-ease-out)_both]" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <GameCard game={g} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
