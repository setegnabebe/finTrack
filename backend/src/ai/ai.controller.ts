import {
  Controller,
  Post,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AiService } from './ai.service';
import { CategorizeDto } from './dto/categorize.dto';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('categorize')
  categorize(@Body() dto: CategorizeDto) {
    return this.aiService.categorizeTransaction(dto.description);
  }

  @Post('parse-sms')
  parseSms(@Body() body: { sms: string }) {
    if (!body.sms?.trim()) throw new BadRequestException('SMS text required');
    return this.aiService.parseSmsPayment(body.sms);
  }

  @Post('receipt')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  async parseReceipt(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('File must be JPEG, PNG, or WEBP');
    }

    const base64 = file.buffer.toString('base64');
    return this.aiService.extractReceiptData(base64, file.mimetype);
  }
}
