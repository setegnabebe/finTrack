import { Module } from '@nestjs/common';
import { BudgetsService } from './budgets.service';
import { BudgetsController } from './budgets.controller';

@Module({
  providers: [BudgetsService],
  controllers: [BudgetsController],
  exports: [BudgetsService], // Export the service for other modules to use it
})
export class BudgetsModule {}
