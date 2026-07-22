'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getApiErrorText, qk, type NotificationPrefs } from '@rafflex/api-client';
import { Badge, Button, Card, Skeleton, toast, cx } from '@rafflex/ui';
import { SoundControl } from '@rafflex/sound';
import { useAuthStore } from '@/lib/auth-store';

export default function AccountPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, status, setUser } = useAuthStore();

  const prefs = useQuery({ queryKey: qk.prefs, queryFn: api.notifications.getPrefs, enabled: status === 'authed' });
  const responsible = useQuery({ queryKey: qk.responsible, queryFn: api.account.responsiblePlay, enabled: status === 'authed' });

  const setPrefs = useMutation({
    mutationFn: api.notifications.setPrefs,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.prefs }),
    onError: (e) => toast('Could not save', { body: getApiErrorText(e), tone: 'danger' }),
  });
  const setResponsible = useMutation({
    mutationFn: api.account.setResponsiblePlay,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.responsible });
      toast('Saved', { tone: 'success' });
    },
    onError: (e) => toast('Could not save', { body: getApiErrorText(e), tone: 'danger' }),
  });
  const logout = useMutation({
    mutationFn: api.auth.logout,
    onSuccess: () => {
      setUser(null);
      qc.clear();
      router.push('/');
    },
  });

  if (status === 'guest') {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-4xl">👤</p>
        <p className="font-bold text-lg" style={{ fontFamily: 'var(--rx-font-display)' }}>
          You're browsing as a guest
        </p>
        <div className="flex gap-2">
          <Link href="/login">
            <Button variant="secondary">Sign in</Button>
          </Link>
          <Link href="/register">
            <Button>Create account</Button>
          </Link>
        </div>
      </div>
    );
  }

  const toggle = (key: keyof NotificationPrefs) => {
    if (!prefs.data) return;
    setPrefs.mutate({ ...prefs.data, [key]: !prefs.data[key] });
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--rx-font-display)' }}>
        Account
      </h1>

      {/* Profile */}
      <Card className="p-4 flex items-center gap-4">
        <div className="size-14 rounded-full bg-[var(--rx-gold)] flex items-center justify-center text-xl font-extrabold text-[var(--rx-text-on-gold)]">
          {user?.name.charAt(0)}
        </div>
        <div className="flex-1">
          <p className="font-bold">{user?.name}</p>
          <p className="text-xs text-[var(--rx-text-dim)]">{user?.email}</p>
          <p className="text-xs text-[var(--rx-text-faint)]">{user?.phone}</p>
        </div>
        <Badge tone={user?.kycStatus === 'verified' ? 'green' : 'neutral'}>KYC {user?.kycStatus}</Badge>
      </Card>

      <Link href="/referrals">
        <Card className="p-4 flex items-center gap-3">
          <span aria-hidden>🤝</span>
          <span className="flex-1 text-sm font-semibold">Invite & earn — referral dashboard</span>
          <span className="text-[var(--rx-gold)]">→</span>
        </Card>
      </Link>

      {/* Notification prefs */}
      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-3">Notifications</p>
        {prefs.isLoading ? (
          <Skeleton className="h-32" />
        ) : prefs.data ? (
          <div className="flex flex-col gap-1">
            {(
              [
                ['sms', 'SMS alerts (Arkesel)', 'OTP, results, large withdrawals'],
                ['email', 'Email (Brevo)', 'Receipts, announcements'],
                ['inApp', 'In-app', 'Entry confirmations, draw results'],
                ['marketing', 'Marketing', 'Promos and newsletters'],
              ] as const
            ).map(([key, label, sub]) => (
              <button key={key} onClick={() => toggle(key)} className="flex items-center justify-between py-2.5 min-h-[var(--rx-touch)] text-left">
                <span>
                  <span className="text-sm font-semibold block">{label}</span>
                  <span className="text-xs text-[var(--rx-text-faint)]">{sub}</span>
                </span>
                <span
                  className={cx(
                    'w-11 h-6 rounded-full relative transition-colors duration-[var(--rx-dur-fast)]',
                    prefs.data![key] ? 'bg-[var(--rx-gold)]' : 'bg-[var(--rx-surface-3)]',
                  )}
                  aria-checked={prefs.data![key]}
                  role="switch"
                >
                  <span
                    className={cx(
                      'absolute top-0.5 size-5 rounded-full bg-white transition-transform duration-[var(--rx-dur-fast)]',
                      prefs.data![key] ? 'translate-x-[22px]' : 'translate-x-0.5',
                    )}
                  />
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      {/* Sound */}
      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Sound</p>
        <p className="text-sm text-[var(--rx-text-dim)] mb-3">Interaction and game sounds. Mute or set the level — your choice is remembered on this device.</p>
        <SoundControl />
        {process.env.NODE_ENV === 'development' && (
          <Link href="/sound-lab" className="mt-3 inline-block text-xs text-[var(--rx-gold)] underline underline-offset-2">
            Open Sound Lab (dev)
          </Link>
        )}
      </Card>

      {/* Responsible play */}
      <Card className="p-4">
        <p className="text-xs uppercase tracking-wide text-[var(--rx-text-faint)] font-semibold mb-2">Responsible play</p>
        {responsible.data && (
          <div className="flex flex-col gap-3">
            <label className="text-sm">
              <span className="text-[var(--rx-text-dim)] block mb-1">Weekly deposit limit (GHS, blank = none)</span>
              <input
                type="number"
                defaultValue={responsible.data.weeklyDepositLimitGhs ?? ''}
                onBlur={(e) =>
                  setResponsible.mutate({
                    ...responsible.data!,
                    weeklyDepositLimitGhs: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className="w-full rounded-[var(--rx-radius-md)] bg-[var(--rx-surface-2)] border border-[var(--rx-border-strong)] px-4 min-h-[var(--rx-touch)] focus:outline-none focus:border-[var(--rx-gold)]"
              />
            </label>
            <Button
              variant="danger"
              onClick={() =>
                setResponsible.mutate({
                  ...responsible.data!,
                  selfExcludedUntil: new Date(Date.now() + 7 * 86_400_000).toISOString(),
                })
              }
            >
              Pause my play for 7 days
            </Button>
            {responsible.data.selfExcludedUntil && new Date(responsible.data.selfExcludedUntil) > new Date() && (
              <p className="text-xs text-[var(--rx-warning)]">
                Self-exclusion active until {new Date(responsible.data.selfExcludedUntil).toLocaleDateString()}.
              </p>
            )}
          </div>
        )}
      </Card>

      <Button variant="ghost" loading={logout.isPending} onClick={() => logout.mutate()}>
        Sign out
      </Button>
    </div>
  );
}
