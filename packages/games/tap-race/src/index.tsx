import { defineGame } from '@rafflex/game-sdk';
import { ENTRY_COST, BASE_POINTS, MAX_COMBO } from './logic';
import { TapRace } from './play';

export const tapRaceGame = defineGame({
  meta: {
    id: 'tap-race',
    name: 'Tap Race',
    tagline: '20 seconds of pure reflexes — top the weekly board',
    kind: 'skill',
    category: 'Skill',
    themeColor: 'var(--rx-violet)',
    glyph: '⚡',
    entryCost: ENTRY_COST,
  },
  rules: [
    `Each run costs ${ENTRY_COST} coins.`,
    `Tap targets before they vanish — ${BASE_POINTS} points each, streaks multiply up to ×${MAX_COMBO}.`,
    'Your best run counts on the weekly leaderboard.',
    'Top 3 at the end of the week share the prize pool.',
  ],
  Play: TapRace,
});
