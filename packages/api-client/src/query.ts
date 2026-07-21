import { QueryClient } from '@tanstack/react-query';

/** Project-standard React Query client: no refetch-on-focus, sensible staleTime. */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        staleTime: 60_000,
        retry: 1,
      },
    },
  });
}

export const qk = {
  me: ['auth', 'me'] as const,
  wallet: ['wallet'] as const,
  rate: ['wallet', 'rate'] as const,
  rateHistory: ['wallet', 'rateHistory'] as const,
  ledger: ['wallet', 'ledger'] as const,
  withdrawals: ['wallet', 'withdrawals'] as const,
  games: ['games'] as const,
  game: (id: string) => ['games', id] as const,
  gameState: (id: string) => ['games', id, 'state'] as const,
  claims: ['games', 'claims'] as const,
  leaderboard: (id: string) => ['games', id, 'leaderboard'] as const,
  fairness: (sessionId: string) => ['fairness', sessionId] as const,
  referrals: ['referrals'] as const,
  referralSummary: ['referrals', 'summary'] as const,
  notifications: ['notifications'] as const,
  prefs: ['notifications', 'prefs'] as const,
  responsible: ['account', 'responsible'] as const,
  winners: ['winners'] as const,
  adminStats: ['admin', 'stats'] as const,
};
