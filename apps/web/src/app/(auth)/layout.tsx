import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="text-2xl font-extrabold mb-8" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Raffle<span className="text-[var(--rx-gold)]">X</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
