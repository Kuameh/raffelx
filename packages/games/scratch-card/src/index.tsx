import { defineGame } from '@rafflex/game-sdk';
import { ENTRY_COST, decideOutcome } from './logic';
import { ScratchSurface } from './play';

export const scratchCardGame = defineGame({
  meta: {
    id: 'scratch-card',
    name: 'Scratch Card',
    tagline: 'Match 3 symbols under the foil to win up to ×10',
    kind: 'instant',
    category: 'Instant',
    themeColor: 'var(--rx-cyan)',
    glyph: '🎟️',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each card costs ${ENTRY_COST} coins.`,
    'Scratch the foil with your finger; three matching symbols wins.',
    'The card contents are decided by a provably-fair seed before you scratch.',
    'Prizes range from ×1 to ×10 your entry, credited instantly.',
  ],
  decideOutcome,
  Play: ScratchSurface,
});
