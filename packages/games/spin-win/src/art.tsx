/**
 * Prize art — hand-crafted, shaded SVG illustrations (self-contained, basePath-safe,
 * on-brand). Each is keyed by the `art` field in logic.ts.
 *
 * SWAP POINT: to move to photoreal raster images later, replace a component here
 * with `<img src={...} />` (co-locate the asset in ./assets and import it so the
 * bundler resolves the correct URL under GitHub Pages' basePath). Nothing else
 * in the game needs to change — the wheel and showcase reference art only by key.
 */
import type { ComponentType } from 'react';

type ArtProps = { size?: number };

const GOLD = { light: '#ffd873', mid: '#f5b841', deep: '#d99a1b', shadow: '#8f6208' };

function Coin({ cx, cy, r, id }: { cx: number; cy: number; r: number; id: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + r * 0.28} rx={r} ry={r * 0.42} fill="rgba(0,0,0,0.25)" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} stroke={GOLD.shadow} strokeWidth={r * 0.08} />
      <circle cx={cx} cy={cy} r={r * 0.66} fill="none" stroke={GOLD.deep} strokeWidth={r * 0.1} strokeDasharray={`${r * 0.18} ${r * 0.12}`} />
      <path d={`M${cx - r * 0.55},${cy - r * 0.5} A${r},${r} 0 0 1 ${cx + r * 0.55},${cy - r * 0.55}`} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={r * 0.12} strokeLinecap="round" />
      <text x={cx} y={cy + r * 0.34} textAnchor="middle" fontSize={r * 0.95} fontWeight="800" fill={GOLD.shadow}>
        ₵
      </text>
    </g>
  );
}

function GoldDefs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={id} cx="0.4" cy="0.32" r="0.75">
        <stop offset="0" stopColor={GOLD.light} />
        <stop offset="0.55" stopColor={GOLD.mid} />
        <stop offset="1" stopColor={GOLD.deep} />
      </radialGradient>
    </defs>
  );
}

const Phone: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <defs>
      <linearGradient id="rx-phone-body" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3a4166" />
        <stop offset="1" stopColor="#1c2138" />
      </linearGradient>
      <linearGradient id="rx-phone-screen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3fc8e4" />
        <stop offset="0.5" stopColor="#2a7fd0" />
        <stop offset="1" stopColor="#8f7bff" />
      </linearGradient>
    </defs>
    <rect x="20" y="6" width="24" height="52" rx="6" fill="url(#rx-phone-body)" stroke="#0b0e1a" strokeWidth="1.5" />
    <rect x="23" y="10" width="18" height="44" rx="3" fill="url(#rx-phone-screen)" />
    <rect x="28" y="8.5" width="8" height="2.4" rx="1.2" fill="#0b0e1a" />
    <circle cx="46" cy="14" r="1.6" fill="#3a4166" />
    <path d="M25 46 L30 38 L34 43 L38 33 L41 46 Z" fill="rgba(255,255,255,0.55)" />
    <rect x="24" y="12" width="6" height="20" rx="3" fill="rgba(255,255,255,0.18)" />
  </svg>
);

const Earbuds: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <defs>
      <linearGradient id="rx-buds-case" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#eef0f7" />
        <stop offset="1" stopColor="#b8bcd0" />
      </linearGradient>
    </defs>
    <rect x="22" y="30" width="20" height="26" rx="7" fill="url(#rx-buds-case)" stroke="#8f93a8" strokeWidth="1.5" />
    <rect x="22" y="41" width="20" height="2" fill="#8f93a8" opacity="0.6" />
    <circle cx="32" cy="49" r="2.2" fill="#8f7bff" />
    <g>
      <circle cx="24" cy="16" r="7" fill="#f4f5f9" stroke="#8f93a8" strokeWidth="1.2" />
      <circle cx="24" cy="16" r="3" fill="#8f7bff" />
      <path d="M22 21 Q21 30 25 30" fill="none" stroke="#f4f5f9" strokeWidth="4" strokeLinecap="round" />
    </g>
    <g>
      <circle cx="42" cy="14" r="7" fill="#f4f5f9" stroke="#8f93a8" strokeWidth="1.2" />
      <circle cx="42" cy="14" r="3" fill="#8f7bff" />
      <path d="M44 19 Q45 28 41 30" fill="none" stroke="#f4f5f9" strokeWidth="4" strokeLinecap="round" />
    </g>
  </svg>
);

const Cash: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <defs>
      <linearGradient id="rx-cash-note" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3fd77e" />
        <stop offset="1" stopColor="#1d8a4c" />
      </linearGradient>
    </defs>
    <rect x="10" y="34" width="44" height="20" rx="3" fill="#155f36" transform="rotate(-8 32 44)" />
    <rect x="10" y="28" width="44" height="20" rx="3" fill="#1d8a4c" transform="rotate(-4 32 38)" />
    <g transform="rotate(-2 32 32)">
      <rect x="10" y="22" width="44" height="20" rx="3" fill="url(#rx-cash-note)" stroke="#0f5a30" strokeWidth="1" />
      <circle cx="32" cy="32" r="7" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.3" />
      <text x="32" y="36" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">
        ₵
      </text>
      <circle cx="16" cy="27" r="1.6" fill="rgba(255,255,255,0.6)" />
      <circle cx="48" cy="37" r="1.6" fill="rgba(255,255,255,0.6)" />
    </g>
  </svg>
);

function CoinPile({ size = 64, count }: ArtProps & { count: 1 | 2 | 3 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <GoldDefs id="rx-coinpile-g" />
      {count >= 3 && <Coin cx={32} cy={40} r={13} id="rx-coinpile-g" />}
      {count >= 2 && <Coin cx={22} cy={34} r={12} id="rx-coinpile-g" />}
      <Coin cx={count === 1 ? 32 : 40} cy={count === 1 ? 32 : 30} r={count === 1 ? 16 : 12} id="rx-coinpile-g" />
      {count >= 3 && <Coin cx={32} cy={22} r={11} id="rx-coinpile-g" />}
    </svg>
  );
}
const CoinsSm: ComponentType<ArtProps> = (p) => <CoinPile {...p} count={1} />;
const CoinsMd: ComponentType<ArtProps> = (p) => <CoinPile {...p} count={2} />;
const CoinsLg: ComponentType<ArtProps> = (p) => <CoinPile {...p} count={3} />;

const Jackpot: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <GoldDefs id="rx-jackpot-g" />
    <g stroke={GOLD.light} strokeWidth="2" strokeLinecap="round" opacity="0.9">
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={32 + Math.cos(a) * 22} y1={32 + Math.sin(a) * 22} x2={32 + Math.cos(a) * 29} y2={32 + Math.sin(a) * 29} />;
      })}
    </g>
    <circle cx="32" cy="32" r="20" fill="url(#rx-jackpot-g)" stroke={GOLD.shadow} strokeWidth="2" />
    <circle cx="32" cy="32" r="15" fill="none" stroke={GOLD.deep} strokeWidth="1.4" />
    <text x="32" y="38" textAnchor="middle" fontSize="16" fontWeight="900" fill={GOLD.shadow} fontFamily="Bricolage Grotesque, sans-serif">
      777
    </text>
  </svg>
);

const FreeSpin: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <circle cx="32" cy="32" r="20" fill="none" stroke="#2ebd6b" strokeWidth="5" strokeLinecap="round" strokeDasharray="88 40" transform="rotate(-45 32 32)" />
    <path d="M48 18 l3 8 l-9 -1 Z" fill="#2ebd6b" />
    <path d="M16 46 l-3 -8 l9 1 Z" fill="#2ebd6b" />
    <text x="32" y="37" textAnchor="middle" fontSize="13" fontWeight="800" fill="#2ebd6b">
      ↻
    </text>
  </svg>
);

const Miss: ComponentType<ArtProps> = ({ size = 64 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
    <circle cx="32" cy="32" r="18" fill="none" stroke="#626a8a" strokeWidth="2.5" strokeDasharray="4 5" opacity="0.7" />
    <path d="M26 30 q6 -6 12 0" fill="none" stroke="#626a8a" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    <circle cx="26" cy="26" r="1.8" fill="#626a8a" />
    <circle cx="38" cy="26" r="1.8" fill="#626a8a" />
  </svg>
);

export const PRIZE_ART: Record<string, ComponentType<ArtProps>> = {
  phone: Phone,
  earbuds: Earbuds,
  cash: Cash,
  coinsSm: CoinsSm,
  coinsMd: CoinsMd,
  coinsLg: CoinsLg,
  jackpot: Jackpot,
  freespin: FreeSpin,
  miss: Miss,
};

export function PrizeArt({ art, size }: { art: string; size?: number }) {
  const Cmp = PRIZE_ART[art] ?? Miss;
  return <Cmp size={size} />;
}
