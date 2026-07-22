import { GAME_REGISTRY, getGameDef } from '@rafflex/games-catalog';
import type { GameContext, GameOutcome, GameRuntimeMeta, GameSession, LeaderboardRow } from '@rafflex/game-sdk';
import { ApiError } from './errors';
import { randomSeed, seedCommitInput, seededRand, sha256Hex } from './fair';
import type {
  AdminStats,
  AppNotification,
  CoinRate,
  LedgerEntry,
  NotificationKind,
  NotificationPrefs,
  PrizeClaim,
  Referral,
  ResponsiblePlay,
  User,
  Wallet,
  WinnerFeedItem,
  WithdrawalRequest,
} from './types';

const STORAGE_KEY = 'rafflex-mock-v2';
const MIN_WITHDRAWAL_COINS = 50;
const WITHDRAWAL_FEE_PCT = 0.02;

/* --- Spin & Win engagement systems (only game wired for these today) --- */
const SPIN_GAME_ID = 'spin-win';
const FREE_SPIN_INTERVAL_MS = 24 * 3_600_000;
const JACKPOT_SEED = 2_500; // starting pool
const JACKPOT_CONTRIB = 4; // coins added to the pot per paid spin
const JACKPOT_RESET = 1_000; // pot after someone wins it
const STREAK_BONUS_MIN_DAYS = 3; // streak length that starts paying a win bonus

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

interface GameRuntimeState {
  status: 'live' | 'paused' | 'coming-soon';
  featured: boolean;
  playsToday: number;
}

interface EngineState {
  user: User | null;
  wallet: Wallet;
  rateHistory: CoinRate[];
  ledger: LedgerEntry[];
  sessions: GameSession[];
  leaderboards: Record<string, LeaderboardRow[]>;
  referrals: Referral[];
  notifications: AppNotification[];
  prefs: NotificationPrefs;
  withdrawals: WithdrawalRequest[];
  winners: WinnerFeedItem[];
  gamesRuntime: Record<string, GameRuntimeState>;
  responsible: ResponsiblePlay;
  claims: PrizeClaim[];
  /* Spin & Win engagement state */
  jackpotCoins: number;
  spinStreak: number;
  lastSpinDay: string | null;
  lastFreeSpinAt: string | null;
  nextId: number;
}

const GH_NAMES = ['Ama K.', 'Kojo B.', 'Efua D.', 'Yaw O.', 'Abena S.', 'Kwesi M.', 'Adwoa T.', 'Fiifi A.', 'Esi N.', 'Nana Y.'];

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

function seedState(): EngineState {
  const userId = 'u_demo';
  // 30-day random walk around 0.85 GHS/coin
  const rateHistory: CoinRate[] = [];
  let rate = 0.78;
  for (let i = 30; i >= 0; i--) {
    rate = Math.max(0.5, rate + (Math.random() - 0.46) * 0.03);
    rateHistory.push({ rate: Number(rate.toFixed(3)), at: daysAgo(i) });
  }

  const gamesRuntime: Record<string, GameRuntimeState> = {};
  GAME_REGISTRY.forEach((g, i) => {
    gamesRuntime[g.meta.id] = { status: 'live', featured: i < 2, playsToday: 40 + Math.floor(Math.random() * 400) };
  });

  const ledger: LedgerEntry[] = [
    { id: 'l1', userId, type: 'promo', coins: 50, ref: 'WELCOME', note: 'Welcome bonus', createdAt: daysAgo(9) },
    { id: 'l2', userId, type: 'purchase', coins: 120, ghsAmount: 100, ref: 'PS-84D2K1', note: 'Coin purchase via Paystack', createdAt: daysAgo(8) },
    { id: 'l3', userId, type: 'entry', coins: -10, gameId: 'spin-win', ref: 's_seed1', note: 'Spin & Win entry', createdAt: daysAgo(7) },
    { id: 'l4', userId, type: 'win', coins: 20, gameId: 'spin-win', ref: 's_seed1', note: 'Spin & Win — ×2', createdAt: daysAgo(7) },
    { id: 'l5', userId, type: 'referral', coins: 25, ref: 'ref_ama', note: 'Referral reward — Ama K.', createdAt: daysAgo(5) },
    { id: 'l6', userId, type: 'entry', coins: -5, gameId: 'scratch-card', ref: 's_seed2', note: 'Scratch Card entry', createdAt: daysAgo(4) },
    { id: 'l7', userId, type: 'purchase', coins: 55, ghsAmount: 45, ref: 'PS-11QZ8M', note: 'Coin purchase via Paystack', createdAt: daysAgo(2) },
    { id: 'l8', userId, type: 'entry', coins: -8, gameId: 'tap-race', ref: 's_seed3', note: 'Tap Race entry', createdAt: daysAgo(1) },
  ];
  const balance = ledger.reduce((s, l) => s + l.coins, 0) + 3; // small drift for realism

  const leaderboards: Record<string, LeaderboardRow[]> = {
    'tap-race': GH_NAMES.slice(0, 8).map((name, i) => ({
      userId: `u_${i}`,
      name,
      score: 480 - i * 42 + Math.floor(Math.random() * 20),
      rank: i + 1,
      prizeCoins: i < 3 ? [200, 100, 50][i] : undefined,
    })),
  };

  const winners: WinnerFeedItem[] = Array.from({ length: 10 }, (_, i) => {
    const game = GAME_REGISTRY[i % GAME_REGISTRY.length]!;
    return {
      id: `w${i}`,
      name: GH_NAMES[i % GH_NAMES.length]!,
      gameId: game.meta.id,
      gameName: game.meta.name,
      prizeCoins: [15, 25, 50, 10, 80, 40, 20, 100, 30, 60][i]!,
      at: new Date(Date.now() - i * 4_700_000).toISOString(),
    };
  });

  return {
    user: {
      id: userId,
      name: 'Kwame A.',
      email: 'kwame@demo.rafflex.gh',
      phone: '+233 24 000 0000',
      avatarSeed: 'kwame',
      referralCode: 'KWAME-X24',
      kycStatus: 'verified',
      createdAt: daysAgo(10),
    },
    wallet: { userId, balance, lockedBalance: 0 },
    rateHistory,
    ledger,
    sessions: [],
    leaderboards,
    referrals: [
      { id: 'r1', code: 'KWAME-X24', referredName: 'Ama K.', status: 'rewarded', rewardCoins: 25, createdAt: daysAgo(5) },
      { id: 'r2', code: 'KWAME-X24', referredName: 'Kojo B.', status: 'qualified', rewardCoins: 25, createdAt: daysAgo(3) },
      { id: 'r3', code: 'KWAME-X24', referredName: 'Efua D.', status: 'pending', rewardCoins: 25, createdAt: daysAgo(1) },
    ],
    notifications: [
      { id: 'n1', kind: 'promo', title: 'Welcome to RaffleX 🎉', body: 'Your 50-coin welcome bonus has been credited.', read: true, createdAt: daysAgo(9) },
      { id: 'n2', kind: 'result', title: 'You won on Spin & Win!', body: '×2 multiplier — 20 coins credited.', read: true, createdAt: daysAgo(7) },
      { id: 'n3', kind: 'referral', title: 'Referral reward', body: 'Ama K. qualified — 25 coins credited.', read: false, createdAt: daysAgo(5) },
      { id: 'n4', kind: 'rate', title: 'Coin rate update', body: 'RaffleX coin is now worth more against GHS.', read: false, createdAt: daysAgo(1) },
    ],
    prefs: { sms: true, email: true, inApp: true, marketing: false },
    withdrawals: [],
    winners,
    gamesRuntime,
    responsible: { weeklyDepositLimitGhs: null, selfExcludedUntil: null },
    claims: [],
    jackpotCoins: JACKPOT_SEED + Math.floor(Math.random() * 800),
    spinStreak: 0,
    lastSpinDay: null,
    lastFreeSpinAt: null,
    nextId: 100,
  };
}

export class MockEngine {
  private state: EngineState;

  constructor() {
    this.state = this.load() ?? seedState();
    this.syncRegistry();
    this.save();
  }

  /**
   * Reconcile persisted state with the game registry: games added to the
   * catalog after the mock state was first seeded get a runtime entry, and
   * runtimes for unregistered games are dropped.
   */
  private syncRegistry() {
    for (const def of GAME_REGISTRY) {
      if (!this.state.gamesRuntime[def.meta.id]) {
        this.state.gamesRuntime[def.meta.id] = {
          status: 'live',
          featured: false,
          playsToday: 20 + Math.floor(Math.random() * 200),
        };
      }
    }
    for (const id of Object.keys(this.state.gamesRuntime)) {
      if (!getGameDef(id)) delete this.state.gamesRuntime[id];
    }
  }

  /* ---------- infra ---------- */

  private load(): EngineState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as EngineState) : null;
    } catch {
      return null;
    }
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      /* storage full/unavailable — mock keeps working in memory */
    }
  }

  private id(prefix: string): string {
    return `${prefix}_${(this.state.nextId++).toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
  }

  private async latency() {
    await new Promise((r) => setTimeout(r, 150 + Math.random() * 300));
  }

  private requireUser(): User {
    if (!this.state.user) throw new ApiError('You are signed out', { details: 'Sign in to continue.', code: 'UNAUTHENTICATED' });
    return this.state.user;
  }

  private credit(entry: Omit<LedgerEntry, 'id' | 'userId' | 'createdAt'>) {
    const user = this.requireUser();
    this.state.ledger.unshift({ ...entry, id: this.id('l'), userId: user.id, createdAt: new Date().toISOString() });
    this.state.wallet.balance = Number((this.state.wallet.balance + entry.coins).toFixed(2));
  }

  private notify(kind: NotificationKind, title: string, body: string) {
    this.state.notifications.unshift({ id: this.id('n'), kind, title, body, read: false, createdAt: new Date().toISOString() });
  }

  private currentRate(): number {
    return this.state.rateHistory[this.state.rateHistory.length - 1]!.rate;
  }

  /** Dev helper: wipe and reseed the mock world. */
  reset() {
    this.state = seedState();
    this.save();
  }

  /* ---------- auth ---------- */

  async me(): Promise<User | null> {
    await this.latency();
    return this.state.user;
  }

  async login(email: string, _password: string): Promise<User> {
    await this.latency();
    if (!email.includes('@')) throw new ApiError('Invalid credentials', { details: 'Enter a valid email address.', code: 'VALIDATION' });
    if (!this.state.user) this.state.user = { ...seedState().user!, email };
    this.state.user.email = email;
    this.save();
    return this.state.user;
  }

  async register(name: string, email: string, _password: string): Promise<{ otpRequired: true }> {
    await this.latency();
    if (!name.trim()) throw new ApiError('Name is required', { code: 'VALIDATION' });
    if (!email.includes('@')) throw new ApiError('Invalid email', { details: 'Enter a valid email address.', code: 'VALIDATION' });
    const fresh = seedState();
    this.state = { ...fresh, user: { ...fresh.user!, name: name.trim(), email } };
    this.save();
    return { otpRequired: true };
  }

  async verifyOtp(code: string): Promise<User> {
    await this.latency();
    if (code !== '123456') {
      throw new ApiError('Incorrect verification code', { details: 'The 6-digit code did not match. In dev mode the code is 123456.', code: 'OTP_MISMATCH' });
    }
    return this.requireUser();
  }

  async logout(): Promise<void> {
    await this.latency();
    this.state.user = null;
    this.save();
  }

  /* ---------- wallet ---------- */

  async getWallet(): Promise<Wallet & { rate: number; ghsEstimate: number }> {
    await this.latency();
    this.requireUser();
    const rate = this.currentRate();
    return { ...this.state.wallet, rate, ghsEstimate: Number((this.state.wallet.balance * rate).toFixed(2)) };
  }

  async getRate(): Promise<CoinRate> {
    await this.latency();
    return this.state.rateHistory[this.state.rateHistory.length - 1]!;
  }

  async getRateHistory(): Promise<CoinRate[]> {
    await this.latency();
    return this.state.rateHistory;
  }

  async buyCoins(ghs: number): Promise<{ coins: number; reference: string }> {
    await this.latency();
    this.requireUser();
    if (ghs < 5) throw new ApiError('Amount too low', { details: 'Minimum purchase is GHS 5.', code: 'MIN_DEPOSIT' });
    const limit = this.state.responsible.weeklyDepositLimitGhs;
    if (limit !== null && ghs > limit) {
      throw new ApiError('Deposit limit reached', { details: `Your responsible-play weekly limit is GHS ${limit}.`, code: 'DEPOSIT_LIMIT' });
    }
    const rate = this.currentRate();
    const coins = Number((ghs / rate).toFixed(2));
    const reference = `PS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    this.credit({ type: 'purchase', coins, ghsAmount: ghs, ref: reference, note: 'Coin purchase via Paystack' });
    this.notify('wallet', 'Coins credited', `GHS ${ghs.toFixed(2)} → ${coins} coins (ref ${reference}).`);
    this.save();
    return { coins, reference };
  }

  async requestWithdrawal(coins: number, channel: 'momo' | 'bank', destination: string): Promise<WithdrawalRequest> {
    await this.latency();
    this.requireUser();
    if (coins < MIN_WITHDRAWAL_COINS) {
      throw new ApiError('Below minimum withdrawal', { details: `Minimum cash-out is ${MIN_WITHDRAWAL_COINS} coins.`, code: 'MIN_WITHDRAWAL' });
    }
    if (coins > this.state.wallet.balance) {
      throw new ApiError('Insufficient balance', { details: `You have ${this.state.wallet.balance} coins available.`, code: 'INSUFFICIENT_FUNDS' });
    }
    if (!destination.trim()) throw new ApiError('Destination required', { details: 'Enter a mobile money number or bank account.', code: 'VALIDATION' });
    const rate = this.currentRate();
    const ghsAmount = Number((coins * rate * (1 - WITHDRAWAL_FEE_PCT)).toFixed(2));
    const wd: WithdrawalRequest = {
      id: this.id('wd'),
      userId: this.state.wallet.userId,
      coins,
      ghsAmount,
      channel,
      destination,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.state.withdrawals.unshift(wd);
    this.credit({ type: 'withdrawal', coins: -coins, ghsAmount, ref: wd.id, note: `Cash-out to ${channel} (pending approval)` });
    this.notify('wallet', 'Withdrawal requested', `${coins} coins → GHS ${ghsAmount.toFixed(2)} to ${destination}. Awaiting approval.`);
    this.save();
    return wd;
  }

  async listWithdrawals(): Promise<WithdrawalRequest[]> {
    await this.latency();
    return this.state.withdrawals;
  }

  async listLedger(): Promise<LedgerEntry[]> {
    await this.latency();
    this.requireUser();
    return this.state.ledger;
  }

  /* ---------- games ---------- */

  async listGames(): Promise<GameRuntimeMeta[]> {
    await this.latency();
    return GAME_REGISTRY.map((g) => ({ ...g.meta, ...this.state.gamesRuntime[g.meta.id]! }));
  }

  async getGame(id: string): Promise<GameRuntimeMeta> {
    await this.latency();
    const def = getGameDef(id);
    const runtime = this.state.gamesRuntime[id];
    if (!def || !runtime) throw new ApiError('Game not found', { details: `No game with id "${id}" is registered.`, code: 'NOT_FOUND' });
    return { ...def.meta, ...runtime };
  }

  /** Is the daily free spin available right now? */
  private freeSpinReady(): boolean {
    const last = this.state.lastFreeSpinAt;
    return !last || Date.now() - new Date(last).getTime() >= FREE_SPIN_INTERVAL_MS;
  }

  /** Engagement state a game's Showcase/Play consumes (jackpot, streak, free spin). */
  async getGameState(gameId: string): Promise<GameContext> {
    await this.latency();
    if (gameId !== SPIN_GAME_ID) return {};
    const ready = this.freeSpinReady();
    const nextFreeSpinAt = ready || !this.state.lastFreeSpinAt ? null : new Date(new Date(this.state.lastFreeSpinAt).getTime() + FREE_SPIN_INTERVAL_MS).toISOString();
    return {
      jackpotCoins: this.state.jackpotCoins,
      streak: this.state.spinStreak,
      freeSpinAvailable: ready,
      nextFreeSpinAt,
    };
  }

  /** Advance the daily streak: consecutive calendar days spin the counter up; a gap resets it. */
  private bumpStreak() {
    const t = today();
    if (this.state.lastSpinDay === t) return;
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    this.state.spinStreak = this.state.lastSpinDay === yesterday ? this.state.spinStreak + 1 : 1;
    this.state.lastSpinDay = t;
  }

  async listClaims(): Promise<PrizeClaim[]> {
    await this.latency();
    this.requireUser();
    return this.state.claims;
  }

  async enterGame(gameId: string, input?: Record<string, unknown>): Promise<GameSession> {
    await this.latency();
    const user = this.requireUser();
    const def = getGameDef(gameId);
    const runtime = this.state.gamesRuntime[gameId];
    if (!def || !runtime) throw new ApiError('Game not found', { code: 'NOT_FOUND' });
    if (runtime.status !== 'live') {
      throw new ApiError('Game unavailable', { details: `${def.meta.name} is currently ${runtime.status}.`, code: 'GAME_UNAVAILABLE' });
    }
    if (this.state.responsible.selfExcludedUntil && new Date(this.state.responsible.selfExcludedUntil) > new Date()) {
      throw new ApiError('Self-exclusion active', {
        details: `You chose to pause play until ${new Date(this.state.responsible.selfExcludedUntil).toLocaleDateString()}.`,
        code: 'SELF_EXCLUDED',
      });
    }
    // Daily free spin (Spin & Win): first play in each 24h window is on the house.
    const freeSpin = gameId === SPIN_GAME_ID && this.freeSpinReady();
    const cost = freeSpin ? 0 : def.meta.entryCost;
    if (!freeSpin && this.state.wallet.balance < cost) {
      throw new ApiError('Insufficient coins', {
        details: `${def.meta.name} costs ${cost} coins; you have ${this.state.wallet.balance}. Top up your wallet to play.`,
        code: 'INSUFFICIENT_FUNDS',
      });
    }

    const serverSeed = randomSeed();
    const clientSeed = randomSeed().slice(0, 8);
    const nonce = this.state.nextId;
    const seedHash = await sha256Hex(seedCommitInput(serverSeed, clientSeed, nonce));

    let outcome: GameOutcome;
    if (def.decideOutcome) {
      let decided;
      try {
        decided = def.decideOutcome(seededRand(serverSeed, clientSeed, nonce), input);
      } catch (e) {
        throw new ApiError('Invalid entry', {
          details: e instanceof Error ? e.message : 'The game rejected this entry.',
          code: 'VALIDATION',
        });
      }
      outcome = { ...decided, serverSeed, clientSeed, nonce };
      // Jackpot slice: the prize is the live pool, snapshotted now so the reveal shows the real figure.
      if (outcome.detail?.kind === 'jackpot') outcome.prizeCoins = this.state.jackpotCoins;
    } else {
      outcome = { won: false, prizeCoins: 0, label: 'Skill game — score decides', serverSeed, clientSeed, nonce };
    }

    const session: GameSession = {
      id: this.id('s'),
      gameId,
      userId: user.id,
      entryCost: cost,
      seedHash,
      status: 'open',
      outcome,
      createdAt: new Date().toISOString(),
    };
    this.state.sessions.unshift(session);
    runtime.playsToday += 1;

    if (freeSpin) {
      this.state.lastFreeSpinAt = new Date().toISOString();
      // Logged as a zero-value entry so the ledger still shows the play.
      this.credit({ type: 'entry', coins: 0, gameId, ref: session.id, note: `${def.meta.name} — free daily spin` });
    } else {
      this.credit({ type: 'entry', coins: -cost, gameId, ref: session.id, note: `${def.meta.name} entry` });
      if (gameId === SPIN_GAME_ID) this.state.jackpotCoins += JACKPOT_CONTRIB; // pot grows on paid spins
    }
    if (gameId === SPIN_GAME_ID) this.bumpStreak();
    this.save();
    return session;
  }

  async settleSession(sessionId: string): Promise<GameSession> {
    await this.latency();
    this.requireUser();
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session) throw new ApiError('Session not found', { code: 'NOT_FOUND' });
    if (session.status === 'settled') return session; // idempotent
    session.status = 'settled';
    const def = getGameDef(session.gameId);
    const gameName = def?.meta.name ?? session.gameId;
    const outcome = session.outcome!;
    const kind = outcome.detail?.kind as string | undefined;
    const user = this.state.user;

    const pushWinner = (prizeCoins: number) => {
      if (!user) return;
      this.state.winners.unshift({
        id: this.id('w'),
        name: user.name,
        gameId: session.gameId,
        gameName,
        prizeCoins,
        at: new Date().toISOString(),
      });
    };

    if (kind === 'physical' || kind === 'cash') {
      // Non-coin prize → a fulfillment claim, not a wallet credit (integrates with Payouts/ops).
      const claim: PrizeClaim = {
        id: this.id('claim'),
        userId: user?.id ?? 'u_demo',
        gameId: session.gameId,
        prizeId: (outcome.detail?.prizeId as string) ?? 'prize',
        label: outcome.label,
        kind,
        valueGhs: outcome.detail?.valueGhs as number | undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      this.state.claims.unshift(claim);
      this.notify(
        'result',
        `You won ${outcome.label}! 🎉`,
        kind === 'physical'
          ? 'A prize claim was created — our team will reach out to arrange delivery.'
          : 'A cash payout claim was created — track it under Payouts.',
      );
      pushWinner(0);
    } else if (outcome.prizeCoins > 0) {
      this.credit({ type: 'win', coins: outcome.prizeCoins, gameId: session.gameId, ref: session.id, note: `${gameName} — ${outcome.label}` });
      // Streak reward: 2 coins per consecutive day (capped), once the streak is meaningful.
      if (kind !== 'jackpot' && session.gameId === SPIN_GAME_ID && this.state.spinStreak >= STREAK_BONUS_MIN_DAYS) {
        const bonus = Math.min(50, this.state.spinStreak * 2);
        this.credit({ type: 'promo', coins: bonus, gameId: session.gameId, ref: session.id, note: `Day-${this.state.spinStreak} streak bonus` });
        this.notify('promo', `🔥 ${this.state.spinStreak}-day streak`, `+${bonus} bonus coins for keeping your streak alive.`);
      }
      if (kind === 'jackpot') {
        this.notify('result', `🎰 JACKPOT! ${outcome.prizeCoins} coins`, 'You hit the progressive jackpot — the pool has reset.');
        this.state.jackpotCoins = JACKPOT_RESET;
      } else {
        this.notify('result', `You won on ${gameName}! 🎉`, `${outcome.label} — ${outcome.prizeCoins} coins credited.`);
      }
      pushWinner(outcome.prizeCoins);
    }
    this.save();
    return session;
  }

  async submitScore(sessionId: string, score: number): Promise<LeaderboardRow> {
    await this.latency();
    const user = this.requireUser();
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session) throw new ApiError('Session not found', { code: 'NOT_FOUND' });
    if (session.status === 'settled' && session.score !== undefined) {
      throw new ApiError('Score already submitted', { details: 'This run has already been recorded.', code: 'ALREADY_SETTLED' });
    }
    if (!Number.isFinite(score) || score < 0 || score > 10_000) {
      throw new ApiError('Score rejected', { details: 'Score failed plausibility validation.', code: 'SCORE_INVALID' });
    }
    session.score = score;
    const board = (this.state.leaderboards[session.gameId] ??= []);
    const existing = board.find((r) => r.userId === user.id);
    if (existing) existing.score = Math.max(existing.score, score);
    else board.push({ userId: user.id, name: user.name, score, rank: 0 });
    board.sort((a, b) => b.score - a.score);
    board.forEach((r, i) => {
      r.rank = i + 1;
      r.isYou = r.userId === user.id;
      r.prizeCoins = i < 3 ? [200, 100, 50][i] : undefined;
    });
    this.save();
    return board.find((r) => r.userId === user.id)!;
  }

  async getLeaderboard(gameId: string): Promise<LeaderboardRow[]> {
    await this.latency();
    const userId = this.state.user?.id;
    return (this.state.leaderboards[gameId] ?? []).map((r) => ({ ...r, isYou: r.userId === userId }));
  }

  async getSession(sessionId: string): Promise<GameSession> {
    await this.latency();
    const session = this.state.sessions.find((s) => s.id === sessionId);
    if (!session) throw new ApiError('Session not found', { code: 'NOT_FOUND' });
    return session;
  }

  async verifyFairness(sessionId: string): Promise<{ session: GameSession; recomputedHash: string; valid: boolean }> {
    await this.latency();
    const session = await this.getSession(sessionId);
    const o = session.outcome!;
    const recomputedHash = await sha256Hex(seedCommitInput(o.serverSeed, o.clientSeed, o.nonce));
    return { session, recomputedHash, valid: recomputedHash === session.seedHash };
  }

  /* ---------- referrals / notifications / winners / account ---------- */

  async referralSummary() {
    await this.latency();
    const user = this.requireUser();
    const rewarded = this.state.referrals.filter((r) => r.status === 'rewarded');
    return {
      code: user.referralCode,
      link: `https://rafflex.gh/r/${user.referralCode}`,
      invited: this.state.referrals.length,
      qualified: this.state.referrals.filter((r) => r.status !== 'pending').length,
      earnedCoins: rewarded.reduce((s, r) => s + r.rewardCoins, 0),
    };
  }

  async listReferrals(): Promise<Referral[]> {
    await this.latency();
    return this.state.referrals;
  }

  async listNotifications(): Promise<AppNotification[]> {
    await this.latency();
    return this.state.notifications;
  }

  async markNotificationsRead(): Promise<void> {
    await this.latency();
    this.state.notifications.forEach((n) => (n.read = true));
    this.save();
  }

  async getPrefs(): Promise<NotificationPrefs> {
    await this.latency();
    return this.state.prefs;
  }

  async setPrefs(prefs: NotificationPrefs): Promise<NotificationPrefs> {
    await this.latency();
    this.state.prefs = prefs;
    this.save();
    return prefs;
  }

  async getResponsiblePlay(): Promise<ResponsiblePlay> {
    await this.latency();
    return this.state.responsible;
  }

  async setResponsiblePlay(rp: ResponsiblePlay): Promise<ResponsiblePlay> {
    await this.latency();
    this.state.responsible = rp;
    this.save();
    return rp;
  }

  async winnerFeed(): Promise<WinnerFeedItem[]> {
    await this.latency();
    return this.state.winners.slice(0, 20);
  }

  /* ---------- admin ---------- */

  async adminStats(): Promise<AdminStats> {
    await this.latency();
    return {
      totalUsers: 4_218,
      coinsInCirculation: Math.round(182_000 + this.state.wallet.balance),
      revenueGhs: 96_480,
      pendingWithdrawals: this.state.withdrawals.filter((w) => w.status === 'pending').length,
      activeGames: Object.values(this.state.gamesRuntime).filter((g) => g.status === 'live').length,
    };
  }

  async adminSetRate(rate: number): Promise<CoinRate> {
    await this.latency();
    if (!Number.isFinite(rate) || rate <= 0) throw new ApiError('Invalid rate', { details: 'Rate must be a positive GHS amount per coin.', code: 'VALIDATION' });
    const entry: CoinRate = { rate: Number(rate.toFixed(3)), at: new Date().toISOString() };
    this.state.rateHistory.push(entry);
    this.notify('rate', 'Coin rate updated', `1 RaffleX coin is now GHS ${entry.rate.toFixed(3)}.`);
    this.save();
    return entry;
  }

  async adminUpdateGame(id: string, patch: Partial<Pick<GameRuntimeState, 'status' | 'featured'>>): Promise<GameRuntimeMeta> {
    await this.latency();
    const runtime = this.state.gamesRuntime[id];
    const def = getGameDef(id);
    if (!runtime || !def) throw new ApiError('Game not found', { code: 'NOT_FOUND' });
    Object.assign(runtime, patch);
    this.save();
    return { ...def.meta, ...runtime };
  }

  async adminApproveWithdrawal(id: string, approve: boolean): Promise<WithdrawalRequest> {
    await this.latency();
    const wd = this.state.withdrawals.find((w) => w.id === id);
    if (!wd) throw new ApiError('Withdrawal not found', { code: 'NOT_FOUND' });
    if (wd.status !== 'pending') throw new ApiError('Already processed', { details: `This withdrawal is ${wd.status}.`, code: 'ALREADY_PROCESSED' });
    if (approve) {
      wd.status = 'paid';
      this.notify('wallet', 'Withdrawal paid', `GHS ${wd.ghsAmount.toFixed(2)} sent to ${wd.destination}.`);
    } else {
      wd.status = 'failed';
      this.credit({ type: 'refund', coins: wd.coins, ref: wd.id, note: 'Withdrawal rejected — coins returned' });
      this.notify('wallet', 'Withdrawal rejected', `${wd.coins} coins returned to your wallet.`);
    }
    this.save();
    return wd;
  }
}

let engine: MockEngine | null = null;
export function getEngine(): MockEngine {
  if (!engine) engine = new MockEngine();
  return engine;
}
