import { apiFetch } from './client';
import type { Category } from '../types';

export const categoriesApi = {
  list: () => apiFetch<Category[]>('/categories'),

  create: (name: string, type: 'income' | 'expense') =>
    apiFetch<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify({ name, type }),
    }),
};