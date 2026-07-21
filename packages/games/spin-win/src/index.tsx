import { defineGame } from '@rafflex/game-sdk';
import { ENTRY_COST, decideOutcome } from './logic';
import { Wheel } from './play';
import { SpinShowcase } from './showcase';

export const spinWinGame = defineGame({
  meta: {
    id: 'spin-win',
    name: 'Spin & Win',
    tagline: 'Real prizes, a growing jackpot, and a free spin every day',
    kind: 'instant',
    category: 'Instant',
    themeColor: 'var(--rx-gold)',
    glyph: '🎡',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each spin costs ${ENTRY_COST} coins — your first spin every day is free.`,
    'Land a segment to win coins, cash, physical prizes, or the progressive jackpot.',
    'The result is committed via a provably-fair seed before the wheel moves.',
    'Coin wins credit instantly; cash and physical prizes become claims we fulfil.',
  ],
  decideOutcome,
  Showcase: SpinShowcase,
  Play: Wheel,
});
