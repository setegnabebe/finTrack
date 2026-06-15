import { IsInt, IsNumber, IsPositive } from 'class-validator';

export class CreateBudgetDto {
  @IsInt()
  categoryId: number;

  @IsNumber()
  @IsPositive()
  monthlyLimit: number;
}
