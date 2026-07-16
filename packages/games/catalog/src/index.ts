import type { GameDefinition } from '@rafflex/game-sdk';
import { spinWinGame } from '@rafflex/game-spin-win';
import { scratchCardGame } from '@rafflex/game-scratch-card';
import { tapRaceGame } from '@rafflex/game-tap-race';
import { luckyNumbersGame } from '@rafflex/game-lucky-numbers';

/**
 * THE plug point. To ship a new game:
 *   1. Create packages/games/<your-game> exporting a defineGame(...)
 *   2. Add it to this array.
 * Discovery, entry, wallets, fairness and admin controls pick it up automatically.
 */
export const GAME_REGISTRY: GameDefinition[] = [spinWinGame, scratchCardGame, tapRaceGame, luckyNumbersGame];

export function getGameDef(id: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((g) => g.meta.id === id);
}
