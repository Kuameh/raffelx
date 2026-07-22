/**
 * The audio engine — synthesizes each cue live via the Web Audio API on one
 * shared, lazily created AudioContext. No audio files, no dependencies.
 *
 * Everything routes through a single persistent master GainNode so mute and
 * volume are one smooth ramp (no clicks) rather than a hard cut. Playback is a
 * no-op during SSR, before the first user gesture, and when Web Audio is
 * unavailable — safe to call from anywhere.
 *
 * Adapted from the cuelume engine (github.com/Danilaa1/cuelume), extended for
 * a game context with a master bus and per-call `transpose` / `gain` so
 * choreography can ride pitch and level to build anticipation.
 */

import { RECIPES, isSoundName, type NoiseLayer, type Shimmer, type SoundName, type SoundRecipe, type ToneLayer } from './recipes';

export type { SoundName } from './recipes';
export { SOUND_NAMES, isSoundName } from './recipes';

const SOURCE_STOP_PADDING = 0.05;
const CLEANUP_MARGIN = 0.05;
const INAUDIBLE_GAIN = 0.001;
const RAMP = 0.04; // seconds — mute/volume glide

/** Per-call shaping. */
export interface PlayOptions {
  /** Pitch shift in semitones (multiplies every tone frequency by 2^(n/12)). */
  transpose?: number;
  /** Level multiplier applied on top of the recipe's masterGain (0..~1.5). */
  gain?: number;
}

function semitoneRatio(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

function renderTone(context: AudioContext, destination: AudioNode, layer: ToneLayer, startTime: number, pitch: number): void {
  const oscillator = context.createOscillator();
  oscillator.type = layer.waveform;
  oscillator.frequency.setValueAtTime(layer.frequency * pitch, startTime);
  if (layer.detune) oscillator.detune.value = layer.detune;

  if (layer.glideTo !== undefined) {
    const glideTime = layer.glideTime ?? layer.attack + layer.decay;
    oscillator.frequency.exponentialRampToValueAtTime(layer.glideTo * pitch, startTime + glideTime);
  }

  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(layer.peak, startTime + layer.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + layer.attack + layer.decay);

  oscillator.connect(gain).connect(destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + layer.attack + layer.decay + SOURCE_STOP_PADDING);
}

function renderNoise(context: AudioContext, destination: AudioNode, layer: NoiseLayer, startTime: number): void {
  const duration = layer.attack + layer.decay + SOURCE_STOP_PADDING;
  const length = Math.max(1, Math.floor(duration * context.sampleRate));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = 2 * Math.random() - 1;

  const source = context.createBufferSource();
  source.buffer = buffer;

  const filter = context.createBiquadFilter();
  filter.type = layer.filterType;
  filter.frequency.value = layer.filterFrequency;
  if (layer.filterQ !== undefined) filter.Q.value = layer.filterQ;

  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(layer.peak, startTime + layer.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + layer.attack + layer.decay);

  source.connect(filter).connect(gain).connect(destination);
  source.start(startTime);
  source.stop(startTime + duration);
}

/** Wires a soft echo/shimmer send off `source`, feeding back into `destination`. */
function attachShimmer(context: AudioContext, source: AudioNode, destination: AudioNode, shimmer: Shimmer): AudioNode[] {
  const delay = context.createDelay(1);
  delay.delayTime.value = shimmer.delay;

  const feedbackFilter = context.createBiquadFilter();
  feedbackFilter.type = 'lowpass';
  feedbackFilter.frequency.value = shimmer.lowpass;

  const feedbackGain = context.createGain();
  feedbackGain.gain.value = shimmer.feedback;

  const wetGain = context.createGain();
  wetGain.gain.value = shimmer.wet;

  source.connect(delay);
  delay.connect(feedbackFilter);
  feedbackFilter.connect(feedbackGain);
  feedbackGain.connect(delay);
  feedbackFilter.connect(wetGain);
  wetGain.connect(destination);

  return [delay, feedbackFilter, feedbackGain, wetGain];
}

function sourceEnd(recipe: SoundRecipe): number {
  return Math.max(...recipe.layers.map((layer) => (layer.offset ?? 0) + layer.attack + layer.decay + SOURCE_STOP_PADDING));
}

function shimmerTail(shimmer?: Shimmer): number {
  if (!shimmer || shimmer.feedback <= 0) return 0;
  if (shimmer.feedback >= 1) return shimmer.delay;
  return shimmer.delay * (1 + Math.ceil(Math.log(INAUDIBLE_GAIN) / Math.log(shimmer.feedback)));
}

function renderRecipe(context: AudioContext, bus: AudioNode, recipe: SoundRecipe, options: PlayOptions): void {
  const now = context.currentTime;
  const pitch = options.transpose ? semitoneRatio(options.transpose) : 1;

  const voice = context.createGain();
  voice.gain.value = recipe.masterGain * (options.gain ?? 1);
  voice.connect(bus);

  const shimmerNodes = recipe.shimmer ? attachShimmer(context, voice, bus, recipe.shimmer) : [];

  for (const layer of recipe.layers) {
    const startTime = now + (layer.offset ?? 0);
    if (layer.kind === 'tone') renderTone(context, voice, layer, startTime, pitch);
    else renderNoise(context, voice, layer, startTime);
  }

  const cleanupAfterMs = (sourceEnd(recipe) + shimmerTail(recipe.shimmer) + CLEANUP_MARGIN) * 1000;
  setTimeout(() => {
    voice.disconnect();
    for (const node of shimmerNodes) node.disconnect();
  }, cleanupAfterMs);
}

/* ------------------------------------------------------------------ *
 * Shared context + master bus + preference state.
 * ------------------------------------------------------------------ */

let sharedContext: AudioContext | null = null;
let masterBus: GainNode | null = null;
let enabled = true;
let volume = 0.9; // 0..1, applied to the master bus when enabled

function getAudioContext(): AudioContext | null {
  if (sharedContext) return sharedContext;
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedContext = new Ctor();
    masterBus = sharedContext.createGain();
    masterBus.gain.value = enabled ? volume : 0;
    masterBus.connect(sharedContext.destination);
  } catch {
    return null;
  }
  return sharedContext;
}

function applyBusLevel(): void {
  if (!sharedContext || !masterBus) return;
  const target = enabled ? volume : 0;
  const t = sharedContext.currentTime;
  masterBus.gain.cancelScheduledValues(t);
  masterBus.gain.setValueAtTime(masterBus.gain.value, t);
  masterBus.gain.linearRampToValueAtTime(target, t + RAMP);
}

/** Enables or disables playback (smooth ramp). Preference storage stays with the app. */
export function setEnabled(value: boolean): void {
  if (typeof value !== 'boolean') return;
  enabled = value;
  applyBusLevel();
}

export function isEnabled(): boolean {
  return enabled;
}

/** Sets master volume, 0..1 (smooth ramp). */
export function setVolume(value: number): void {
  if (typeof value !== 'number' || Number.isNaN(value)) return;
  volume = Math.max(0, Math.min(1, value));
  applyBusLevel();
}

export function getVolume(): number {
  return volume;
}

/**
 * Plays a cue immediately. Lazily creates the shared AudioContext on first
 * use, resumes it if the browser started it suspended (before a user gesture),
 * and is a no-op when audio is unavailable or muted.
 */
export function play(sound: SoundName, options: PlayOptions = {}): void {
  if (!enabled || !isSoundName(sound)) return;
  if (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === false) return;

  const context = getAudioContext();
  if (!context || !masterBus) return;

  const recipe = RECIPES[sound];
  const bus = masterBus;
  if (context.state === 'running') {
    renderRecipe(context, bus, recipe, options);
  } else {
    try {
      void context.resume().then(
        () => {
          if (enabled && context.state === 'running' && masterBus) renderRecipe(context, masterBus, recipe, options);
        },
        () => {},
      );
    } catch {
      // Some browsers throw synchronously when audio is blocked.
    }
  }
}

/**
 * Warms up / unlocks the audio context inside a user gesture handler. Call
 * once on first interaction so later programmatic cues (a win jingle fired
 * from a timer) are not blocked by autoplay policy.
 */
export function unlock(): void {
  const context = getAudioContext();
  if (context && context.state === 'suspended') void context.resume().catch(() => {});
}
