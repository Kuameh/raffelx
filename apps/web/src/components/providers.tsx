'use client';
import { useState, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { makeQueryClient, api } from '@rafflex/api-client';
import { Toaster } from '@rafflex/ui';
import { SoundProvider } from '@rafflex/sound';
import { useAuthStore } from '@/lib/auth-store';

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    api.auth
      .me()
      .then((user) => hydrate(user))
      .catch(() => hydrate(null));
  }, [hydrate]);

  return (
    <QueryClientProvider client={client}>
      <SoundProvider>
        {children}
        <Toaster />
      </SoundProvider>
    </QueryClientProvider>
  );
}
