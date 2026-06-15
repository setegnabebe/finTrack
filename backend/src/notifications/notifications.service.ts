import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export interface BudgetWarningJob {
  userId: number;
  categoryId: number;
  categoryName?: string;
  spent: number;
  monthlyLimit: number;
}

export interface MonthlyReportJob {
  userId: number;
  year: number;
  month: number;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue('notifications') private notificationsQueue: Queue,
  ) {}

  async sendBudgetWarning(data: BudgetWarningJob) {
    await this.notificationsQueue.add('budget-warning', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });
  }

  async sendMonthlyReport(data: MonthlyReportJob) {
    await this.notificationsQueue.add('monthly-report', data, {
      attempts: 3,
    });
  }
}
