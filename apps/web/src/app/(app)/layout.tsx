import { BottomTabs, TopNav } from '@/components/nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <TopNav />
      <main className="flex-1 w-full mx-auto max-w-screen-sm px-4 sm:px-6 py-5 pb-[calc(var(--rx-tabbar-h)+24px)] sm:pb-10">{children}</main>
      <BottomTabs />
    </div>
  );
}
