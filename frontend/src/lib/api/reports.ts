import { apiFetch } from './client';
import type { MonthlySummary } from '../types';

export const reportsApi = {
  summary: (year?: number, month?: number) => {
    const params = new URLSearchParams();
    if (year) params.set('year', String(year));
    if (month) params.set('month', String(month));
    const query = params.toString() ? `?${params}` : '';
    return apiFetch<MonthlySummary>(`/reports/summary${query}`);
  },
};