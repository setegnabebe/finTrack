import { apiFetch } from './client';
import type { Transaction } from '../types';

export const transactionsApi = {
  list: () => apiFetch<Transaction[]>('/transactions'),

  create: (data: {
    amount: number;
    type: 'income' | 'expense' | 'transfer';
    accountId: number;
    categoryId?: number;
    description?: string;
  }) =>
    apiFetch<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};