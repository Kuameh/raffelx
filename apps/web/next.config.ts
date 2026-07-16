import type { NextConfig } from 'next';

// GitHub Pages serves project sites at https://<user>.github.io/<repo>/ —
// set NEXT_BASE_PATH="/raffelx" in the deploy workflow so assets/links resolve.
const basePath = process.env.NEXT_BASE_PATH ?? '';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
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
