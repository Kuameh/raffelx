import type { ReactNode } from 'react';
import { GAME_REGISTRY } from '@rafflex/games-catalog';

/** Static export needs every value of [gameId] known at build time. */
export function generateStaticParams() {
  return GAME_REGISTRY.map((g) => ({ gameId: g.meta.id }));
}

export default function GameIdLayout({ children }: { children: ReactNode }) {
  return children;
}
