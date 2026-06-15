import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccountsService } from '../accounts/accounts.service';
import { BudgetsService } from '../budgets/budgets.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionType } from '@prisma/client';

@Injectable()
export class TransactionsService {
  constructor(
    private prisma: PrismaService,
    private accountsService: AccountsService,
    private budgetsService: BudgetsService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: number, dto: CreateTransactionDto) {
    const account = await this.accountsService.findOneOrFail(userId, dto.accountId);

    const signedAmount =
      dto.type === TransactionType.expense ? -dto.amount : dto.amount;

    const transaction = await this.prisma.$transaction(async (tx) => {
      const created = await tx.transaction.create({
        data: {
          userId,
          accountId: dto.accountId,
          categoryId: dto.categoryId,
          amount: dto.amount,
          type: dto.type,
          description: dto.description,
        },
      });

      await tx.account.update({
        where: { id: account.id },
        data: { balance: { increment: signedAmount } },
      });

      return created;
    });

    let budgetWarning: Awaited<
      ReturnType<typeof this.budgetsService.checkBudget>
    > = null;
    if (dto.type === TransactionType.expense && dto.categoryId) {
      budgetWarning = await this.budgetsService.checkBudget(
        userId,
        dto.categoryId,
      );

      if (budgetWarning) {
        await this.notificationsService.sendBudgetWarning({
          userId,
          categoryId: budgetWarning.categoryId,
          categoryName: budgetWarning.categoryName,
          spent: budgetWarning.spent,
          monthlyLimit: budgetWarning.budgetLimit,
        });
      }
    }

    return { ...transaction, budgetWarning };
  }

  findAll(userId: number) {
    return this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { transactionDate: 'desc' },
      include: { category: true, account: true },
    });
  }
}
