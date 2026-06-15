import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { BudgetWarningJob, MonthlyReportJob } from './notifications.service';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  async process(job: Job, token?: string): Promise<void> {
    switch (job.name) {
      case 'budget-warning':
        this.handleBudgetWarning(job.data as BudgetWarningJob);
        break;
      case 'monthly-report':
        this.handleMonthlyReport(job.data as MonthlyReportJob);
        break;
      default:
        this.logger.warn(`Unknown job type: ${job.name}`);
    }
  }

  private handleBudgetWarning(data: BudgetWarningJob) {
    // Simulated notification — replace with real email/push later
    this.logger.warn(
      `[BUDGET WARNING] User ${data.userId}: spent $${data.spent} on "${data.categoryName ?? data.categoryId}" ` +
        `(limit $${data.monthlyLimit})`,
    );
  }

  private handleMonthlyReport(data: MonthlyReportJob): void {
    this.logger.log(
      `[MONTHLY REPORT] Generating report for user ${data.userId} — ${data.year}-${data.month}`,
    );
    // In Phase 7+ this could render a PDF/email summary using ReportsService
  }
}
