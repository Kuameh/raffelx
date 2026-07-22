'use client';
/**
 * Sound Lab — a dev-only soundboard to audition and tune the @rafflex/sound
 * palette. Every cue is grouped by role with play buttons, plus live
 * transpose / gain sliders so the palette can be tuned by ear. Gated to
 * development builds (see the NODE_ENV guard below); it never ships to prod.
 */
import { useState } from 'react';
import { notFound } from 'next/navigation';
import { Badge, Button, Card } from '@rafflex/ui';
import { play, SoundControl, useSound, type SoundName } from '@rafflex/sound';

const GROUPS: { title: string; hint: string; sounds: SoundName[] }[] = [
  { title: 'UI', hint: 'Frequent, quiet interaction cues', sounds: ['tap', 'press', 'release', 'toggle', 'hover', 'nav'] },
  { title: 'Selection', hint: 'Picking / clearing tokens', sounds: ['select', 'deselect'] },
  { title: 'Money & system', hint: 'Coins, notifications, confirmations', sounds: ['coin', 'notify', 'success', 'error'] },
  { title: 'Game motion', hint: 'Anticipation & reveals', sounds: ['whoosh', 'tick', 'countdown', 'go', 'reveal', 'scratch'] },
  { title: 'Outcomes', hint: 'The emotional payoff, tiered', sounds: ['nearMiss', 'lose', 'winSmall', 'winBig', 'jackpot'] },
  { title: 'Game texture', hint: 'Per-game flavour', sounds: ['ballDrop', 'ballMatch', 'hit', 'comboBreak'] },
];

export default function SoundLabPage() {
  if (process.env.NODE_ENV !== 'development') notFound();

  const { enabled } = useSound();
  const [transpose, setTranspose] = useState(0);
  const [gain, setGain] = useState(1);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            Sound Lab
          </h1>
          <p className="text-sm text-[var(--rx-text-dim)]">Audition & tune the RaffleX sound palette.</p>
        </div>
        <Badge tone="violet">Dev only</Badge>
      </div>

      {!enabled && (
        <Card className="p-3 text-sm text-[var(--rx-text-dim)]">Sound is muted — unmute with the speaker toggle in the header to hear cues.</Card>
      )}

      {/* master volume + a spin-tick simulation */}
      <Card className="p-4 flex flex-col gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Master</p>
          <SoundControl />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--rx-text-dim)]">Transpose: {transpose > 0 ? `+${transpose}` : transpose} st</span>
            <input type="range" min={-12} max={12} step={1} value={transpose} onChange={(e) => setTranspose(Number(e.target.value))} className="accent-[var(--rx-gold)]" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--rx-text-dim)]">Gain: {gain.toFixed(2)}×</span>
            <input type="range" min={0.2} max={1.5} step={0.05} value={gain} onChange={(e) => setGain(Number(e.target.value))} className="accent-[var(--rx-gold)]" />
          </label>
        </div>
        <p className="text-[11px] text-[var(--rx-text-faint)]">Sliders apply to every button below, so you can tune a cue by ear.</p>
      </Card>

      {GROUPS.map((group) => (
        <div key={group.title}>
          <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">
            {group.title} <span className="text-[var(--rx-text-faint)]/70 normal-case tracking-normal">· {group.hint}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {group.sounds.map((name) => (
              <Button key={name} variant="secondary" onClick={() => play(name, { transpose, gain })} className="font-mono text-[13px]">
                {name}
              </Button>
            ))}
          </div>
        </div>
      ))}

      {/* the choreographed spin-tick riser, in isolation */}
      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Choreography</p>
        <Button onClick={simulateSpinTicks}>▶ Simulate spin peg-ticks</Button>
        <p className="text-[11px] text-[var(--rx-text-faint)] mt-2">A quick accelerate-then-settle run of ticks, like the wheel spinning.</p>
      </Card>
    </div>
  );
}

/** Rough stand-in for the wheel's easing so the tick feel can be heard here. */
function simulateSpinTicks() {
  const N = 46;
  for (let k = 0; k < N; k++) {
    const p = k / N;
    // ease-out-ish: fast early, slow late
    const at = (1 - Math.pow(1 - p, 2.6)) * 4200;
    const speed = Math.max(0.15, 1 - p);
    setTimeout(() => play('tick', { transpose: Math.round(speed * 7), gain: 0.6 + speed * 0.5 }), at);
  }
}
