'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api, getApiErrorText } from '@rafflex/api-client';
import { Button, Card } from '@rafflex/ui';
import { useAuthStore } from '@/lib/auth-store';

const inputCls =
  'w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] placeholder:text-[var(--rx-text-faint)] focus:outline-none focus:border-[var(--rx-gold)]';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') ?? '/';
  const setUser = useAuthStore((s) => s.setUser);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: async () => {
      setError(null);
      if (mode === 'login') {
        const user = await api.auth.login(email, password);
        setUser(user);
        router.push(next);
      } else {
        await api.auth.register(name, email, password);
        setStep('otp');
      }
    },
    onError: (e) => setError(getApiErrorText(e)),
  });

  const verify = useMutation({
    mutationFn: async () => {
      setError(null);
      const user = await api.auth.verifyOtp(otp);
      setUser(user);
      router.push(next);
    },
    onError: (e) => setError(getApiErrorText(e)),
  });

  if (step === 'otp') {
    return (
      <Card className="p-6 flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
            Check your email 📬
          </h1>
          <p className="text-sm text-[var(--rx-text-dim)] mt-1">
            We sent a 6-digit code to <b>{email}</b>. <span className="text-[var(--rx-gold)]">(Dev mode: 123456)</span>
          </p>
        </div>
        <input
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          className={`${inputCls} text-center text-2xl tracking-[0.5em] font-bold`}
          aria-label="Verification code"
        />
        {error && <p className="text-sm text-[var(--rx-danger)]">{error}</p>}
        <Button full size="lg" loading={verify.isPending} disabled={otp.length !== 6} onClick={() => verify.mutate()}>
          Verify & start playing
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold" style={{ fontFamily: 'var(--rx-font-display)' }}>
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="text-sm text-[var(--rx-text-dim)] mt-1">
          {mode === 'login' ? 'Sign in to play and manage your wallet.' : 'Free to join — get a welcome coin bonus.'}
        </p>
      </div>

      <Button
        variant="secondary"
        full
        onClick={() => {
          setEmail('kwame@demo.rafflex.gh');
          setPassword('demo-google');
          submit.mutate();
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.2-2 3.7-5 3.7-8.6Z" />
          <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5.1H1.3v3C3.3 21.3 7.3 24 12 24Z" />
          <path fill="#FBBC05" d="M5.2 14.3a7.3 7.3 0 0 1 0-4.6v-3H1.3a12 12 0 0 0 0 10.7l3.9-3.1Z" />
          <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l2.7-2.7C16.9 1.2 14.7 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3.1c.9-3 3.6-5 6.8-5Z" />
        </svg>
        Continue with Google
      </Button>

      <div className="flex items-center gap-3 text-[var(--rx-text-faint)] text-xs">
        <span className="flex-1 h-px bg-[var(--rx-border)]" />
        or with email
        <span className="flex-1 h-px bg-[var(--rx-border)]" />
      </div>

      {mode === 'register' && (
        <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} autoComplete="name" />
      )}
      <input
        type="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={inputCls}
        autoComplete="email"
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputCls}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />
      {error && <p className="text-sm text-[var(--rx-danger)]">{error}</p>}
      <Button full size="lg" loading={submit.isPending} onClick={() => submit.mutate()}>
        {mode === 'login' ? 'Sign in' : 'Create account'}
      </Button>

      <p className="text-xs text-center text-[var(--rx-text-dim)]">
        {mode === 'login' ? (
          <>
            New here?{' '}
            <Link href="/register" className="text-[var(--rx-gold)] font-semibold">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already playing?{' '}
            <Link href="/login" className="text-[var(--rx-gold)] font-semibold">
              Sign in
            </Link>
          </>
        )}
      </p>
    </Card>
  );
}
