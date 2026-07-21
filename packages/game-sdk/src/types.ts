import type { ComponentType } from 'react';

export type GameKind = 'instant' | 'skill' | 'draw';

/** Static identity of a game — everything discovery UIs need. */
export interface GameMeta {
  id: string;
  name: string;
  tagline: string;
  kind: GameKind;
  category: string;
  /** One of the design-system accent tokens, e.g. 'var(--rx-cyan)'. */
  themeColor: string;
  /** Emoji used as thumbnail glyph until art exists. */
  glyph: string;
  entryCost: number;
}

/** Runtime state layered on top by the platform/admin. */
export interface GameRuntimeMeta extends GameMeta {
  status: 'live' | 'paused' | 'coming-soon';
  featured: boolean;
  playsToday: number;
}

export interface GameOutcome {
  won: boolean;
  prizeCoins: number;
  /** Human label for the result, e.g. '×3 multiplier' or 'No win'. */
  label: string;
  /** Game-specific payload (e.g. wheel segment index, scratch grid). */
  detail?: Record<string, unknown>;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
}

export interface GameSession {
  id: string;
  gameId: string;
  userId: string;
  entryCost: number;
  /** sha256(serverSeed:clientSeed:nonce) — committed before play, verifiable after. */
  seedHash: string;
  status: 'open' | 'settled';
  outcome?: GameOutcome;
  score?: number;
  createdAt: string;
}

export interface LeaderboardRow {
  userId: string;
  name: string;
  score: number;
  rank: number;
  prizeCoins?: number;
  isYou?: boolean;
}

/**
 * Optional per-game engagement state the platform computes and hands to a
 * game's Showcase/Play (jackpot pool, daily-free-spin eligibility, streak…).
 * Deliberately open-ended: each game reads the keys it cares about.
 */
export interface GameContext {
  jackpotCoins?: number;
  streak?: number;
  freeSpinAvailable?: boolean;
  nextFreeSpinAt?: string | null;
  [key: string]: unknown;
}

/** Running tally for a single play session (survives "play again" within a sitting). */
export interface SessionSummary {
  spins: number;
  wonCoins: number;
}

/**
 * Pre-entry panel rendered on the game detail page — the game's storefront
 * (prize gallery, odds, jackpot ticker, streak…). Optional; games without one
 * fall back to the platform's default rules card.
 */
export interface GameShowcaseProps {
  meta: GameRuntimeMeta;
  context?: GameContext;
  balance?: number;
  canPlay: boolean;
  /** Start a round (opens the platform's entry confirm/flow). */
  onPlay: () => void;
}

/** Pre-entry phase for games that need player input (e.g. lotto number picks). */
export interface GameSetupProps {
  /** Submit the player's input — the platform then debits the entry and starts the session. */
  onSubmit: (input: Record<string, unknown>) => void;
  submitting: boolean;
  onExit: () => void;
}

export interface GamePlayProps {
  session: GameSession;
  /**
   * Instant games: the pre-decided outcome. The component only choreographs
   * the reveal — it must NOT compute results. Skill games receive a zero
   * outcome and use submitScore instead.
   */
  outcome: GameOutcome;
  /** Call once the reveal animation completes; platform settles + credits. */
  onSettled: (outcome: GameOutcome) => void;
  /** Skill games only: submit the final score; resolves with your row. */
  submitScore?: (score: number) => Promise<LeaderboardRow>;
  /** Leave the play surface (back to the game detail page). */
  onExit: () => void;
  /** Per-game engagement state (jackpot, streak, free spin…), if the platform supplies it. */
  context?: GameContext;
  /**
   * Start another round without leaving the play surface (stay-in-game loop).
   * The platform debits/enters again and swaps in a fresh session+outcome.
   */
  onReplay?: () => void;
  /** True while onReplay's entry is in flight. */
  replayPending?: boolean;
  /** Running tally for this sitting, if the platform tracks it. */
  sessionSummary?: SessionSummary;
}

/**
 * The plugin contract. A game package exports exactly one GameDefinition;
 * plugging it into the platform is one line in @rafflex/games-catalog.
 */
export interface GameDefinition {
  meta: GameMeta;
  /** Shown on the detail page. */
  rules: string[];
  /** Playable surface. Never touches the wallet — money flows via api-client only. */
  Play: ComponentType<GamePlayProps>;
  /**
   * Optional pre-entry phase collecting player input (e.g. lotto picks).
   * The input is submitted WITH the entry, before the outcome is decided.
   */
  Setup?: ComponentType<GameSetupProps>;
  /**
   * Optional storefront panel for the detail page (prize gallery, odds,
   * jackpot, streak…). Falls back to the platform's rules card if absent.
   */
  Showcase?: ComponentType<GameShowcaseProps>;
  /**
   * Mock stand-in for the backend's outcome engine (instant games only).
   * `rand` is derived from the session seeds; `input` is the Setup submission.
   * The random result must never depend on `input` — only the payout may.
   */
  decideOutcome?: (
    rand: () => number,
    input?: Record<string, unknown>,
  ) => Pick<GameOutcome, 'won' | 'prizeCoins' | 'label' | 'detail'>;
}
