import { apiFetch } from './client';
import type { Budget } from '../types';

export const budgetsApi = {
  list: () => apiFetch<Budget[]>('/budgets'),

  create: (categoryId: number, monthlyLimit: number) =>
    apiFetch<Budget>('/budgets', {
      method: 'POST',
      body: JSON.stringify({ categoryId, monthlyLimit }),
    }),
};