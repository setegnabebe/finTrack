import { apiFetch } from './client';
import type { Account } from '../types';

export const accountsApi = {
  list: () => apiFetch<Account[]>('/accounts'),

  create: (name: string, balance: number) =>
    apiFetch<Account>('/accounts', {
      method: 'POST',
      body: JSON.stringify({ name, balance }),
    }),
};