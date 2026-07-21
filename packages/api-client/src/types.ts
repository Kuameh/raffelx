export type { GameMeta, GameRuntimeMeta, GameOutcome, GameSession, LeaderboardRow, GameKind, GameContext, SessionSummary } from '@rafflex/game-sdk';

/** A non-coin prize (physical good, cash payout, or jackpot) awaiting fulfillment. */
export interface PrizeClaim {
  id: string;
  userId: string;
  gameId: string;
  prizeId: string;
  label: string;
  kind: 'physical' | 'cash';
  /** Approx. retail/cash value in GHS, for display. */
  valueGhs?: number;
  status: 'pending' | 'processing' | 'fulfilled';
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarSeed: string;
  referralCode: string;
  kycStatus: 'none' | 'pending' | 'verified';
  createdAt: string;
}

export interface Wallet {
  userId: string;
  balance: number;
  lockedBalance: number;
}

export interface CoinRate {
  /** GHS per coin */
  rate: number;
  at: string;
}

export type LedgerType = 'purchase' | 'entry' | 'win' | 'referral' | 'withdrawal' | 'refund' | 'promo';

export interface LedgerEntry {
  id: string;
  userId: string;
  type: LedgerType;
  /** Signed coin amount (+credit / -debit). */
  coins: number;
  ghsAmount?: number;
  ref: string;
  gameId?: string;
  note: string;
  createdAt: string;
}

export interface Referral {
  id: string;
  code: string;
  referredName: string;
  status: 'pending' | 'qualified' | 'rewarded';
  rewardCoins: number;
  createdAt: string;
}

export type NotificationKind = 'result' | 'wallet' | 'referral' | 'rate' | 'promo' | 'system';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationPrefs {
  sms: boolean;
  email: boolean;
  inApp: boolean;
  marketing: boolean;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  coins: number;
  ghsAmount: number;
  channel: 'momo' | 'bank';
  destination: string;
  status: 'pending' | 'processing' | 'paid' | 'failed';
  createdAt: string;
}

export interface WinnerFeedItem {
  id: string;
  name: string;
  gameId: string;
  gameName: string;
  prizeCoins: number;
  at: string;
}

export interface ResponsiblePlay {
  weeklyDepositLimitGhs: number | null;
  selfExcludedUntil: string | null;
}

export interface AdminStats {
  totalUsers: number;
  coinsInCirculation: number;
  revenueGhs: number;
  pendingWithdrawals: number;
  activeGames: number;
}
