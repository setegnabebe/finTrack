import { apiFetch } from './client';

export const aiApi = {
  categorize: (description: string) =>
    apiFetch<{ category: string; confidence: string }>('/ai/categorize', {
      method: 'POST',
      body: JSON.stringify({ description }),
    }),

  parseReceipt: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<{
      amount: number | null;
      merchant: string | null;
      category: string | null;
      date: string | null;
    }>('/ai/receipt', { method: 'POST', body: formData });
  },
};