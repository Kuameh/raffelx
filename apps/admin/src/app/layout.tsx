import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { AppSidebar } from '@/components/sidebar/app-sidebar';
import { Breadcrumb } from '@/components/sidebar/breadcrumb';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/sidebar/sidebar';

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
          {/* sidebar-07 shell: SidebarProvider > AppSidebar + SidebarInset(header + content) */}
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-[var(--rx-border)] bg-[var(--rx-bg)]/85 backdrop-blur-md px-4">
                <SidebarTrigger />
                <span className="mx-1 h-5 w-px bg-[var(--rx-border)]" aria-hidden />
                <Breadcrumb />
              </header>
              <main className="flex-1 min-w-0 p-4 sm:p-8">
                <div className="mx-auto max-w-[1100px]">{children}</div>
              </main>
            </SidebarInset>
          </SidebarProvider>
        </Providers>
      </body>
    </html>
  );
}
