/**
 * The RaffleX sound palette — layer/recipe types plus the built-in recipes.
 *
 * Every sound is synthesized live via the Web Audio API (see engine.ts): no
 * audio files, no dependencies, one shared AudioContext. Each cue has its own
 * distinct shape — a peg tick, an ascending coin ping, a warm win jingle, a
 * jackpot riser — instead of being an EQ tweak on the same click. Add a new
 * one here without touching the audio graph.
 *
 * Design intent: cues are short, soft-edged (gentle envelopes, never a hard
 * transient) and tuned for a game economy — arrivals of coins and wins feel
 * rewarding, misses feel neutral-and-recoverable rather than punishing, and
 * the wheel/countdown cues are pitch-shiftable so choreography can build
 * anticipation by riding the pitch up and down (see engine's `transpose`).
 */

type BaseLayer = {
  /** Seconds after the trigger that this layer starts. */
  offset?: number;
  /** Fade-in time, in seconds. */
  attack: number;
  /** Fade-out time, in seconds, starting right after the attack. */
  decay: number;
  /** Peak volume reached at the end of the attack. */
  peak: number;
};

/** A single note — the building block for pings, jingles, and pads. */
export type ToneLayer = BaseLayer & {
  kind: 'tone';
  waveform: OscillatorType;
  frequency: number;
  /** Detune in cents, for a gentle chorus/beating effect between layers. */
  detune?: number;
  /** If set, the pitch glides smoothly from `frequency` to this value. */
  glideTo?: number;
  /** How long the glide takes, in seconds. Defaults to attack + decay. */
  glideTime?: number;
};

/** A soft filtered-noise bed — used for knocks, scrapes, and breathy texture. */
export type NoiseLayer = BaseLayer & {
  kind: 'noise';
  filterType: BiquadFilterType;
  filterFrequency: number;
  filterQ?: number;
};

export type SoundLayer = ToneLayer | NoiseLayer;

/** A soft, spacious echo tail applied to the whole sound — the "magic dust". */
export type Shimmer = {
  delay: number;
  feedback: number;
  wet: number;
  lowpass: number;
};

export type SoundRecipe = {
  masterGain: number;
  layers: SoundLayer[];
  shimmer?: Shimmer;
};

export const RECIPES = {
  /* ------------------------------------------------------------------ *
   * UI — small, frequent interaction cues. Kept quiet on purpose.
   * ------------------------------------------------------------------ */

  /** A crisp focused tick — default press/tap on primary controls. */
  tap: {
    masterGain: 0.4,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 4200, filterQ: 1.8, attack: 0.001, decay: 0.016, peak: 0.13 },
      { kind: 'tone', waveform: 'sine', frequency: 2600, attack: 0.001, decay: 0.02, peak: 0.02 },
    ],
  },
  /** A dull muted knock — the "down" of a press/release pair. */
  press: {
    masterGain: 0.38,
    layers: [{ kind: 'noise', filterType: 'bandpass', filterFrequency: 1700, filterQ: 1.4, attack: 0.001, decay: 0.02, peak: 0.13 }],
  },
  /** A brighter springy tick — the "up" of a press/release pair. */
  release: {
    masterGain: 0.38,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 4600, filterQ: 1.8, attack: 0.001, decay: 0.016, peak: 0.12 },
      { kind: 'tone', waveform: 'sine', frequency: 3200, offset: 0.006, attack: 0.001, decay: 0.05, peak: 0.02 },
    ],
  },
  /** A two-part click-clack — a switch flipping between states. */
  toggle: {
    masterGain: 0.38,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 2200, filterQ: 1.6, attack: 0.001, decay: 0.016, peak: 0.12 },
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 3800, filterQ: 1.6, offset: 0.024, attack: 0.001, decay: 0.02, peak: 0.1 },
    ],
  },
  /** The quietest option — a soft hover whisper for pointer-fine devices. */
  hover: {
    masterGain: 0.3,
    layers: [{ kind: 'noise', filterType: 'bandpass', filterFrequency: 5200, filterQ: 1.4, attack: 0.002, decay: 0.03, peak: 0.05 }],
  },
  /** A papery filtered flick with a glass tick — page / tab / route changes. */
  nav: {
    masterGain: 0.34,
    layers: [
      { kind: 'noise', filterType: 'lowpass', filterFrequency: 1800, filterQ: 0.7, attack: 0.006, decay: 0.08, peak: 0.1 },
      { kind: 'tone', waveform: 'sine', frequency: 2400, offset: 0.05, attack: 0.002, decay: 0.045, peak: 0.02 },
    ],
  },

  /* ------------------------------------------------------------------ *
   * Selection — picking / clearing tokens (lotto picks, choices).
   * ------------------------------------------------------------------ */

  /** A bright ascending pick — "added". Pitch-shift for stacking picks. */
  select: {
    masterGain: 0.4,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 3400, filterQ: 1.8, attack: 0.001, decay: 0.014, peak: 0.08 },
      { kind: 'tone', waveform: 'triangle', frequency: 660, glideTo: 990, glideTime: 0.06, attack: 0.003, decay: 0.12, peak: 0.06 },
    ],
    shimmer: { delay: 0.08, feedback: 0.15, wet: 0.1, lowpass: 4000 },
  },
  /** A soft descending pick — "removed". */
  deselect: {
    masterGain: 0.36,
    layers: [{ kind: 'tone', waveform: 'triangle', frequency: 620, glideTo: 420, glideTime: 0.08, attack: 0.003, decay: 0.11, peak: 0.055 }],
  },

  /* ------------------------------------------------------------------ *
   * Money & system feedback.
   * ------------------------------------------------------------------ */

  /** A single bright coin ping — pitch-shift up across a payout burst. */
  coin: {
    masterGain: 0.42,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 1244.5, attack: 0.002, decay: 0.12, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 1864.7, offset: 0.012, attack: 0.002, decay: 0.14, peak: 0.045 },
    ],
    shimmer: { delay: 0.06, feedback: 0.24, wet: 0.16, lowpass: 6500 },
  },
  /** A soft two-note chime — notifications / gentle confirmation. */
  notify: {
    masterGain: 0.44,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 1046.5, attack: 0.006, decay: 0.22, peak: 0.08 },
      { kind: 'tone', waveform: 'sine', frequency: 1568, offset: 0.09, attack: 0.006, decay: 0.26, peak: 0.07 },
    ],
    shimmer: { delay: 0.12, feedback: 0.25, wet: 0.18, lowpass: 4000 },
  },
  /** A short warm three-note ascending confirmation — "done", not a fanfare. */
  success: {
    masterGain: 0.46,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 880, attack: 0.004, decay: 0.09, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 1108.73, offset: 0.06, attack: 0.004, decay: 0.1, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 1318.51, offset: 0.12, attack: 0.004, decay: 0.18, peak: 0.07 },
    ],
    shimmer: { delay: 0.1, feedback: 0.22, wet: 0.16, lowpass: 4500 },
  },
  /** A muted knock + two descending tones — a calm, recoverable refusal. */
  error: {
    masterGain: 0.42,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 850, filterQ: 1.1, attack: 0.001, decay: 0.035, peak: 0.13 },
      { kind: 'tone', waveform: 'triangle', frequency: 440, offset: 0.025, attack: 0.004, decay: 0.09, peak: 0.045 },
      { kind: 'tone', waveform: 'triangle', frequency: 349.23, offset: 0.1, attack: 0.004, decay: 0.14, peak: 0.04 },
    ],
  },

  /* ------------------------------------------------------------------ *
   * Game motion — anticipation & reveals.
   * ------------------------------------------------------------------ */

  /** A short air whoosh — a spin launching, a ball travelling, a sheet in. */
  whoosh: {
    masterGain: 0.4,
    layers: [{ kind: 'noise', filterType: 'bandpass', filterFrequency: 900, filterQ: 0.9, attack: 0.06, decay: 0.22, peak: 0.09 }],
    shimmer: { delay: 0.1, feedback: 0.16, wet: 0.1, lowpass: 2200 },
  },
  /** The wheel peg tick — the workhorse of the spin. Rides pitch with velocity. */
  tick: {
    masterGain: 0.34,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 5400, filterQ: 2.2, attack: 0.0005, decay: 0.012, peak: 0.12 },
      { kind: 'tone', waveform: 'sine', frequency: 2400, attack: 0.0005, decay: 0.01, peak: 0.02 },
    ],
  },
  /** A tense countdown pip — pitch-shift up per beat toward "go". */
  countdown: {
    masterGain: 0.42,
    layers: [{ kind: 'tone', waveform: 'triangle', frequency: 520, attack: 0.003, decay: 0.14, peak: 0.075 }],
  },
  /** The bright "GO!" that ends a countdown. */
  go: {
    masterGain: 0.5,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 784, glideTo: 1046.5, glideTime: 0.1, attack: 0.004, decay: 0.22, peak: 0.09 },
      { kind: 'tone', waveform: 'triangle', frequency: 1568, offset: 0.02, attack: 0.004, decay: 0.16, peak: 0.04 },
    ],
    shimmer: { delay: 0.09, feedback: 0.24, wet: 0.16, lowpass: 5000 },
  },
  /** A focus tick opening into a soft harmonic bloom — a hidden thing revealed. */
  reveal: {
    masterGain: 0.46,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 3200, filterQ: 1.7, attack: 0.001, decay: 0.018, peak: 0.1 },
      { kind: 'tone', waveform: 'sine', frequency: 659.25, offset: 0.025, attack: 0.012, decay: 0.24, peak: 0.05 },
      { kind: 'tone', waveform: 'sine', frequency: 987.77, offset: 0.025, attack: 0.012, decay: 0.26, peak: 0.035 },
    ],
    shimmer: { delay: 0.13, feedback: 0.22, wet: 0.14, lowpass: 3600 },
  },
  /** A dry granular scrape — foil scratching. Very short; throttled by the caller. */
  scratch: {
    masterGain: 0.3,
    layers: [{ kind: 'noise', filterType: 'bandpass', filterFrequency: 2600, filterQ: 0.8, attack: 0.004, decay: 0.05, peak: 0.06 }],
  },

  /* ------------------------------------------------------------------ *
   * Outcomes — the emotional payoff, tiered by size.
   * ------------------------------------------------------------------ */

  /** A neutral, unresolved suspension — a big prize passing just by. Tension, not sadness. */
  nearMiss: {
    masterGain: 0.4,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 740, attack: 0.01, decay: 0.28, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 784, detune: -8, attack: 0.01, decay: 0.3, peak: 0.05 },
    ],
    shimmer: { delay: 0.16, feedback: 0.24, wet: 0.15, lowpass: 2600 },
  },
  /** A soft, warm downward settle — a loss that invites another go. */
  lose: {
    masterGain: 0.38,
    layers: [
      { kind: 'tone', waveform: 'triangle', frequency: 523.25, attack: 0.006, decay: 0.16, peak: 0.055 },
      { kind: 'tone', waveform: 'triangle', frequency: 392, offset: 0.11, attack: 0.006, decay: 0.24, peak: 0.05 },
    ],
    shimmer: { delay: 0.14, feedback: 0.16, wet: 0.1, lowpass: 2200 },
  },
  /** A bright four-note ascending win jingle — small wins. */
  winSmall: {
    masterGain: 0.5,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 659.25, attack: 0.004, decay: 0.12, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 783.99, offset: 0.08, attack: 0.004, decay: 0.12, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 987.77, offset: 0.16, attack: 0.004, decay: 0.14, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 1318.51, offset: 0.24, attack: 0.005, decay: 0.28, peak: 0.08 },
    ],
    shimmer: { delay: 0.11, feedback: 0.3, wet: 0.2, lowpass: 6000 },
  },
  /** A fuller rising major arpeggio with a shimmering tail — big wins. */
  winBig: {
    masterGain: 0.55,
    layers: [
      { kind: 'tone', waveform: 'triangle', frequency: 523.25, attack: 0.004, decay: 0.16, peak: 0.07 },
      { kind: 'tone', waveform: 'triangle', frequency: 659.25, offset: 0.09, attack: 0.004, decay: 0.16, peak: 0.07 },
      { kind: 'tone', waveform: 'triangle', frequency: 783.99, offset: 0.18, attack: 0.004, decay: 0.18, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 1046.5, offset: 0.27, attack: 0.005, decay: 0.22, peak: 0.08 },
      { kind: 'tone', waveform: 'sine', frequency: 1318.51, offset: 0.34, attack: 0.005, decay: 0.34, peak: 0.08 },
      { kind: 'tone', waveform: 'sine', frequency: 1567.98, offset: 0.34, detune: 6, attack: 0.006, decay: 0.4, peak: 0.05 },
    ],
    shimmer: { delay: 0.13, feedback: 0.34, wet: 0.24, lowpass: 7000 },
  },
  /** A long triumphant riser + bell cascade — the jackpot. The rarest cue. */
  jackpot: {
    masterGain: 0.6,
    layers: [
      // rising swell bed
      { kind: 'tone', waveform: 'sawtooth', frequency: 196, glideTo: 784, glideTime: 0.5, attack: 0.08, decay: 0.5, peak: 0.05 },
      // major triad stack, arriving
      { kind: 'tone', waveform: 'sine', frequency: 523.25, offset: 0.5, attack: 0.006, decay: 0.5, peak: 0.08 },
      { kind: 'tone', waveform: 'sine', frequency: 659.25, offset: 0.5, attack: 0.006, decay: 0.5, peak: 0.07 },
      { kind: 'tone', waveform: 'sine', frequency: 783.99, offset: 0.5, attack: 0.006, decay: 0.55, peak: 0.07 },
      // bell cascade on top
      { kind: 'tone', waveform: 'sine', frequency: 1046.5, offset: 0.56, attack: 0.004, decay: 0.3, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 1318.51, offset: 0.64, attack: 0.004, decay: 0.32, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 1567.98, offset: 0.72, attack: 0.004, decay: 0.36, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 2093, offset: 0.8, attack: 0.004, decay: 0.5, peak: 0.05 },
    ],
    shimmer: { delay: 0.15, feedback: 0.4, wet: 0.28, lowpass: 8000 },
  },

  /* ------------------------------------------------------------------ *
   * Game-specific texture.
   * ------------------------------------------------------------------ */

  /** A lotto ball landing — a soft low thunk with a glassy ring. Pitch-shift ascending per ball. */
  ballDrop: {
    masterGain: 0.44,
    layers: [
      { kind: 'noise', filterType: 'lowpass', filterFrequency: 500, filterQ: 0.9, attack: 0.002, decay: 0.06, peak: 0.11 },
      { kind: 'tone', waveform: 'sine', frequency: 330, attack: 0.002, decay: 0.14, peak: 0.06 },
      { kind: 'tone', waveform: 'sine', frequency: 660, offset: 0.01, attack: 0.002, decay: 0.1, peak: 0.03 },
    ],
    shimmer: { delay: 0.09, feedback: 0.18, wet: 0.1, lowpass: 3000 },
  },
  /** A bright confirming ping when a drawn number matches a pick. */
  ballMatch: {
    masterGain: 0.5,
    layers: [
      { kind: 'tone', waveform: 'sine', frequency: 1318.51, attack: 0.003, decay: 0.16, peak: 0.08 },
      { kind: 'tone', waveform: 'sine', frequency: 1975.53, offset: 0.02, attack: 0.003, decay: 0.2, peak: 0.05 },
    ],
    shimmer: { delay: 0.08, feedback: 0.3, wet: 0.2, lowpass: 7000 },
  },
  /** A juicy hit pop for the tap game — pitch-shift up as the combo builds. */
  hit: {
    masterGain: 0.44,
    layers: [
      { kind: 'noise', filterType: 'bandpass', filterFrequency: 2600, filterQ: 1.6, attack: 0.0008, decay: 0.02, peak: 0.09 },
      { kind: 'tone', waveform: 'sine', frequency: 880, glideTo: 1320, glideTime: 0.05, attack: 0.002, decay: 0.11, peak: 0.075 },
    ],
    shimmer: { delay: 0.06, feedback: 0.16, wet: 0.1, lowpass: 5000 },
  },
  /** A soft downward two-note — a combo breaking. Gentle, not a buzzer. */
  comboBreak: {
    masterGain: 0.36,
    layers: [
      { kind: 'tone', waveform: 'triangle', frequency: 587.33, attack: 0.004, decay: 0.09, peak: 0.05 },
      { kind: 'tone', waveform: 'triangle', frequency: 440, offset: 0.06, attack: 0.004, decay: 0.13, peak: 0.045 },
    ],
  },
} as const satisfies Record<string, SoundRecipe>;

export type SoundName = keyof typeof RECIPES;

export function isSoundName(value: unknown): value is SoundName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(RECIPES, value);
}

/** All available sound names, derived from the recipe palette. */
export const SOUND_NAMES = Object.keys(RECIPES) as readonly SoundName[];
