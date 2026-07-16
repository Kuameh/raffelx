import { defineGame } from '@rafflex/game-sdk';
import { ENTRY_COST, POOL_MAX, PICK_COUNT, PAYOUTS, decideOutcome } from './logic';
import { PickSlip, Draw } from './play';

export const luckyNumbersGame = defineGame({
  meta: {
    id: 'lucky-numbers',
    name: 'Lucky Numbers',
    tagline: `Pick ${PICK_COUNT} of ${POOL_MAX} — match the draw for up to ×${PAYOUTS[3]}`,
    kind: 'instant',
    category: 'Lotto',
    themeColor: 'var(--rx-green)',
    glyph: '🎱',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each slip costs ${ENTRY_COST} coins.`,
    `Pick ${PICK_COUNT} numbers from 1–${POOL_MAX}, or use Lucky dip.`,
    `The ${PICK_COUNT} winning numbers are drawn from a provably-fair seed committed before your picks are locked in.`,
    `Payouts: match 3 → ×${PAYOUTS[3]}, match 2 → ×${PAYOUTS[2]}, match 1 → ×${PAYOUTS[1]}.`,
  ],
  Setup: PickSlip,
  decideOutcome,
  Play: Draw,
});
