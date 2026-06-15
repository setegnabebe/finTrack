import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionType } from '@prisma/client';
import { ReportQueryDto } from './dto/report-query.dto';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  private getDateRange(query: ReportQueryDto) {
    const now = new Date();
    const year = query.year ?? now.getFullYear();
    const month = query.month ? query.month - 1 : now.getMonth(); // JS months are 0-indexed

    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 1);

    return { start, end };
  }

  /**
   * Total income and expense for the given month.
   */
  async monthlySpending(userId: number, query: ReportQueryDto) {
    const { start, end } = this.getDateRange(query);

    const [income, expense] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: TransactionType.income,
          transactionDate: { gte: start, lt: end },
        },
        _sum: { amount: true },
      }),
      this.prisma.transaction.aggregate({
        where: {
          userId,
          type: TransactionType.expense,
          transactionDate: { gte: start, lt: end },
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      period: { year: start.getFullYear(), month: start.getMonth() + 1 },
      totalIncome: Number(income._sum.amount ?? 0),
      totalExpense: Number(expense._sum.amount ?? 0),
    };
  }

  /**
   * Spending grouped by category for the given month.
   */
  async categoryBreakdown(userId: number, query: ReportQueryDto) {
    const { start, end } = this.getDateRange(query);

    const grouped = await this.prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: TransactionType.expense,
        transactionDate: { gte: start, lt: end },
        categoryId: { not: null },
      },
      _sum: { amount: true },
    });

    // Fetch category names
    const categoryIds = grouped.map((g) => g.categoryId!).filter(Boolean);
    const categories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

    return grouped
      .map((g) => ({
        categoryId: g.categoryId,
        categoryName: categoryMap.get(g.categoryId!) ?? 'Unknown',
        total: Number(g._sum.amount ?? 0),
      }))
      .sort((a, b) => b.total - a.total); // largest first
  }

  /**
   * Income - Expenses, and savings rate as a percentage.
   */
  async savingsRate(userId: number, query: ReportQueryDto) {
    const { totalIncome, totalExpense, period } = await this.monthlySpending(
      userId,
      query,
    );

    const saved = totalIncome - totalExpense;
    const rate = totalIncome > 0 ? (saved / totalIncome) * 100 : 0;

    return {
      period,
      totalIncome,
      totalExpense,
      saved,
      savingsRatePercent: Math.round(rate * 100) / 100,
    };
  }

  /**
   * Combined dashboard summary.
   */
  async summary(userId: number, query: ReportQueryDto) {
    const { start, end } = this.getDateRange(query);

    const [spending, breakdown, largestExpense] = await Promise.all([
      this.monthlySpending(userId, query),
      this.categoryBreakdown(userId, query),
      this.prisma.transaction.findFirst({
        where: {
          userId,
          type: TransactionType.expense,
          transactionDate: { gte: start, lt: end },
        },
        orderBy: { amount: 'desc' },
        include: { category: true },
      }),
    ]);

    const saved = spending.totalIncome - spending.totalExpense;
    const savingsRatePercent =
      spending.totalIncome > 0
        ? Math.round((saved / spending.totalIncome) * 10000) / 100
        : 0;

    return {
      period: spending.period,
      totalIncome: spending.totalIncome,
      totalExpense: spending.totalExpense,
      saved,
      savingsRatePercent,
      categoryBreakdown: breakdown,
      largestExpense: largestExpense
        ? {
            amount: Number(largestExpense.amount),
            description: largestExpense.description,
            category: largestExpense.category?.name ?? null,
            date: largestExpense.transactionDate,
          }
        : null,
    };
  }
}
