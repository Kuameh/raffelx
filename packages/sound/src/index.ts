/**
 * @rafflex/sound — RaffleX interaction & game sound engine.
 *
 * Curated cues synthesized live via the Web Audio API. No audio files, no
 * dependencies, one shared AudioContext behind a single master bus.
 *
 * Imperative (anywhere):   import { play } from '@rafflex/sound'; play('coin');
 * React:                   const { play } = useSound();
 * Preference UI:           <SoundProvider>, <SoundToggle />, <SoundControl />
 */
export {
  play,
  setEnabled,
  isEnabled,
  setVolume,
  getVolume,
  unlock,
  isSoundName,
  SOUND_NAMES,
  type SoundName,
  type PlayOptions,
} from './engine';

export { RECIPES } from './recipes';

export { SoundProvider, useSound, SoundToggle, SoundControl, scheduleSpinTicks } from './react';
