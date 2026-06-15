import { Module } from '@nestjs/common';
import { ReportsScheduler } from './reports.scheduler';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  providers: [ReportsScheduler],
})
export class SchedulerModule {}
