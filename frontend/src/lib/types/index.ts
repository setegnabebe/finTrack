// place files you want to import through the `$lib` alias in this folder.
export interface User {
  id: number;
  email: string;
  createdAt: string;
}

export interface Account {
  id: number;
  userId: number;
  name: string;
  balance: string;
  createdAt: string;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  type: 'income' | 'expense';
}

export interface Transaction {
  id: number;
  userId: number;
  accountId: number;
  categoryId: number | null;
  amount: string;
  description: string | null;
  type: 'income' | 'expense' | 'transfer';
  transactionDate: string;
  createdAt: string;
  category?: Category;
  account?: Account;
  budgetWarning?: {
    warning: string;
    categoryName: string;
    budgetLimit: number;
    spent: number;
  } | null;
}

export interface Budget {
  id: number;
  userId: number;
  categoryId: number;
  monthlyLimit: string;
  category?: Category;
}

export interface MonthlySummary {
  period: { year: number; month: number };
  totalIncome: number;
  totalExpense: number;
  saved: number;
  savingsRatePercent: number;
  categoryBreakdown: { categoryId: number; categoryName: string; total: number }[];
  largestExpense: {
    amount: number;
    description: string | null;
    category: string | null;
    date: string;
  } | null;
}