import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', weight: ['400', '600', '700', '800'] });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'RaffleX — Play. Win. Cash out.',
  description: 'Ghana’s games and raffles platform. Play instant games, climb leaderboards, win coins with real value.',
};

export const viewport: Viewport = {
  themeColor: '#0B0E1A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
