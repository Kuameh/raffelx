import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@rafflex/ui',
    '@rafflex/game-sdk',
    '@rafflex/api-client',
    '@rafflex/games-catalog',
    '@rafflex/game-spin-win',
    '@rafflex/game-scratch-card',
    '@rafflex/game-tap-race',
    '@rafflex/game-lucky-numbers',
  ],
};

export default nextConfig;
