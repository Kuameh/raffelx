import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import Link from 'next/link';
import './globals.css';
import { Providers } from '@/components/providers';
import { SideNav } from '@/components/side-nav';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', weight: ['400', '600', '700', '800'] });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: 'RaffleX Admin',
  description: 'RaffleX back office — games, coin rate, payouts.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers>
          <div className="min-h-dvh flex flex-col sm:flex-row">
            <aside className="sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--rx-border)] p-4 flex sm:flex-col gap-2 items-center sm:items-stretch">
              <Link href="/" className="text-lg font-extrabold sm:mb-4" style={{ fontFamily: 'var(--rx-font-display)' }}>
                Raffle<span className="text-[var(--rx-gold)]">X</span> <span className="text-xs font-normal text-[var(--rx-text-faint)]">Admin</span>
              </Link>
              <SideNav />
            </aside>
            <main className="flex-1 p-4 sm:p-8 max-w-[1100px]">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
