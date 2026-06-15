import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReportsService } from './reports.service';
import { ReportQueryDto } from './dto/report-query.dto';

@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('monthly-spending')
  monthlySpending(
    @CurrentUser() user: { userId: number },
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.monthlySpending(user.userId, query);
  }

  @Get('category-breakdown')
  categoryBreakdown(
    @CurrentUser() user: { userId: number },
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.categoryBreakdown(user.userId, query);
  }

  @Get('savings-rate')
  savingsRate(
    @CurrentUser() user: { userId: number },
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.savingsRate(user.userId, query);
  }

  @Get('summary')
  summary(
    @CurrentUser() user: { userId: number },
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.summary(user.userId, query);
  }
}
