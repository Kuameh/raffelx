import { getEngine } from './engine';

/**
 * The app-facing API. Today every call routes to the MockEngine; swapping to a
 * real backend means reimplementing these namespaces over fetch() against
 * docs/BACKEND_API_SPEC.md — component code never changes.
 */
export const api = {
  auth: {
    me: () => getEngine().me(),
    login: (email: string, password: string) => getEngine().login(email, password),
    register: (name: string, email: string, password: string) => getEngine().register(name, email, password),
    verifyOtp: (code: string) => getEngine().verifyOtp(code),
    logout: () => getEngine().logout(),
  },
  wallet: {
    get: () => getEngine().getWallet(),
    rate: () => getEngine().getRate(),
    rateHistory: () => getEngine().getRateHistory(),
    buyCoins: (ghs: number) => getEngine().buyCoins(ghs),
    requestWithdrawal: (coins: number, channel: 'momo' | 'bank', destination: string) =>
      getEngine().requestWithdrawal(coins, channel, destination),
    withdrawals: () => getEngine().listWithdrawals(),
    ledger: () => getEngine().listLedger(),
  },
  games: {
    list: () => getEngine().listGames(),
    get: (id: string) => getEngine().getGame(id),
    enter: (id: string, input?: Record<string, unknown>) => getEngine().enterGame(id, input),
    settle: (sessionId: string) => getEngine().settleSession(sessionId),
    submitScore: (sessionId: string, score: number) => getEngine().submitScore(sessionId, score),
    leaderboard: (gameId: string) => getEngine().getLeaderboard(gameId),
    session: (sessionId: string) => getEngine().getSession(sessionId),
    verifyFairness: (sessionId: string) => getEngine().verifyFairness(sessionId),
    state: (gameId: string) => getEngine().getGameState(gameId),
    claims: () => getEngine().listClaims(),
  },
  referrals: {
    summary: () => getEngine().referralSummary(),
    list: () => getEngine().listReferrals(),
  },
  notifications: {
    list: () => getEngine().listNotifications(),
    markAllRead: () => getEngine().markNotificationsRead(),
    getPrefs: () => getEngine().getPrefs(),
    setPrefs: (p: Parameters<ReturnType<typeof getEngine>['setPrefs']>[0]) => getEngine().setPrefs(p),
  },
  account: {
    responsiblePlay: () => getEngine().getResponsiblePlay(),
    setResponsiblePlay: (rp: Parameters<ReturnType<typeof getEngine>['setResponsiblePlay']>[0]) =>
      getEngine().setResponsiblePlay(rp),
  },
  winners: {
    feed: () => getEngine().winnerFeed(),
  },
  admin: {
    stats: () => getEngine().adminStats(),
    setRate: (rate: number) => getEngine().adminSetRate(rate),
    updateGame: (id: string, patch: { status?: 'live' | 'paused' | 'coming-soon'; featured?: boolean }) =>
      getEngine().adminUpdateGame(id, patch),
    approveWithdrawal: (id: string, approve: boolean) => getEngine().adminApproveWithdrawal(id, approve),
  },
};
