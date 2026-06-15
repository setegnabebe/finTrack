import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBudgetDto } from './dto/create-budget.dto';
import { TransactionType } from '@prisma/client';

@Injectable()
export class BudgetsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBudgetDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) throw new NotFoundException('Category not found');
    if (category.userId !== userId) throw new ForbiddenException();

    const existingBudget = await this.prisma.budget.findFirst({
      where: {
        userId,
        categoryId: dto.categoryId,
      },
    });
    if (existingBudget) throw new ConflictException('Budget already exists');

    return this.prisma.budget.create({
      data: {
        userId,
        categoryId: dto.categoryId,
        monthlyLimit: dto.monthlyLimit,
      },
    });
  }

  findAll(userId: number) {
    return this.prisma.budget.findMany({
      where: { userId },
      include: { category: true },
    });
  }

  async checkBudget(userId: number, categoryId: number) {
    const budget = await this.prisma.budget.findFirst({
      where: { userId, categoryId },
      include: { category: true },
    });

    if (!budget) return null;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const expenseSummary = await this.prisma.transaction.aggregate({
      where: {
        userId,
        categoryId,
        type: TransactionType.expense,
        transactionDate: {
          gte: monthStart,
          lt: monthEnd,
        },
      },
      _sum: { amount: true },
    });

    const spent = Number(expenseSummary._sum.amount ?? 0);
    const limit = Number(budget.monthlyLimit);

    if (spent <= limit) return null;

    return {
      warning: 'Budget limit reached',
      categoryId,
      categoryName: budget.category?.name,
      budgetLimit: limit,
      spent,
    };
  }
}
