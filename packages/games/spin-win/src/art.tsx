import type { ComponentType, CSSProperties } from 'react';

import cashSrc from './assets/cash.png';
import coinsLgSrc from './assets/coins-lg.png';
import coinsMdSrc from './assets/coins-md.png';
import coinsSmSrc from './assets/coins-sm.png';
import earbudsSrc from './assets/earbuds.png';
import freeSpinSrc from './assets/freespin.png';
import jackpotSrc from './assets/jackpot.png';
import missSrc from './assets/miss.png';
import phoneSrc from './assets/phone.png';

type ArtProps = { size?: number };
type ImageSource = string | { src: string };

const imageStyle: CSSProperties = { objectFit: 'contain' };

function createPrizeArt(src: ImageSource): ComponentType<ArtProps> {
  return function PrizeImage({ size = 64 }) {
    return (
      <img
        src={typeof src === 'string' ? src : src.src}
        width={size}
        height={size}
        style={imageStyle}
        alt=""
      />
    );
  };
}

const Phone = createPrizeArt(phoneSrc);
const Earbuds = createPrizeArt(earbudsSrc);
const Cash = createPrizeArt(cashSrc);
const CoinsSm = createPrizeArt(coinsSmSrc);
const CoinsMd = createPrizeArt(coinsMdSrc);
const CoinsLg = createPrizeArt(coinsLgSrc);
const Jackpot = createPrizeArt(jackpotSrc);
const FreeSpin = createPrizeArt(freeSpinSrc);
const Miss = createPrizeArt(missSrc);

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
