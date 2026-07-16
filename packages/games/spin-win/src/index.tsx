import { defineGame } from '@rafflex/game-sdk';
import { ENTRY_COST, decideOutcome } from './logic';
import { Wheel } from './play';

export const spinWinGame = defineGame({
  meta: {
    id: 'spin-win',
    name: 'Spin & Win',
    tagline: 'Spin the wheel, multiply your coins up to ×5',
    kind: 'instant',
    category: 'Instant',
    themeColor: 'var(--rx-gold)',
    glyph: '🎡',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each spin costs ${ENTRY_COST} coins.`,
    'The wheel result is decided by a provably-fair seed committed before you spin.',
    'Multiplier segments pay your entry × the multiplier; FREE returns your entry.',
    'Winnings are credited to your wallet instantly.',
  ],
  decideOutcome,
  Play: Wheel,
});
