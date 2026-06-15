import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReportsScheduler {
  private readonly logger = new Logger(ReportsScheduler.name);

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  // Runs at 00:00 on day 1 of every month
  @Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
  async generateMonthlyReports() {
    this.logger.log('Running monthly report generation job...');

    const users = await this.prisma.user.findMany({ select: { id: true } });

    // Previous month (since this runs on the 1st)
    const now = new Date();
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    for (const user of users) {
      await this.notificationsService.sendMonthlyReport({
        userId: user.id,
        year: prevMonthDate.getFullYear(),
        month: prevMonthDate.getMonth() + 1,
      });
    }

    this.logger.log(`Queued monthly reports for ${users.length} user(s)`);
  }
}
