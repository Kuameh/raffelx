import { create } from 'zustand';
import type { User } from '@rafflex/api-client';

interface AuthState {
  user: User | null;
  status: 'loading' | 'authed' | 'guest';
  hydrate: (user: User | null) => void;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  hydrate: (user) => set({ user, status: user ? 'authed' : 'guest' }),
  setUser: (user) => set({ user, status: user ? 'authed' : 'guest' }),
}));
