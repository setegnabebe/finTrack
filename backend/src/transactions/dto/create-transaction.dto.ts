import {
  IsNumber,
  IsPositive,
  IsEnum,
  IsOptional,
  IsString,
  IsInt,
} from 'class-validator';
import { TransactionType } from '@prisma/client';

export class CreateTransactionDto {
  @IsNumber({}, { message: 'Amount must be a number.' })
  @IsPositive()
  amount: number;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsInt()
  accountId: number;

  @IsOptional()
  @IsInt()
  categoryId?: number;

  @IsOptional()
  @IsString()
  description?: string;
}
