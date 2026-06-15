import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { User } from '../types';

function createAuthStore() {
  const { subscribe, set, update } = writable<{
    user: User | null;
    token: string | null;
  }>({
    user: null,
    token: browser ? localStorage.getItem('token') : null,
  });

  return {
    subscribe,
    setToken(token: string) {
      if (browser) localStorage.setItem('token', token);
      update((s) => ({ ...s, token }));
    },
    setUser(user: User) {
      update((s) => ({ ...s, user }));
    },
    logout() {
      if (browser) localStorage.removeItem('token');
      set({ user: null, token: null });
    },
  };
}

export const auth = createAuthStore();