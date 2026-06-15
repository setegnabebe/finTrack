import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';

const execAsync = promisify(exec);

export interface CategorizationResult {
  category: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface ReceiptExtractionResult {
  amount: number | null;
  merchant: string | null;
  category: string | null;
  date: string | null;
}

@Injectable()
export class AiService {
  private readonly apiKey = process.env.GROQ_API_KEY;
  private readonly baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
  private readonly textModel = process.env.GROQ_TEXT_MODEL || 'llama-3.3-70b-versatile';
  private readonly visionModel =
    process.env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';

  private readonly knownCategories = [
    'Food', 'Rent', 'Transport', 'Entertainment',
    'Utilities', 'Shopping', 'Health', 'Salary', 'Other',
  ];

  private extractJson(text: string): any {
    const cleaned = text.replace(/```json|```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const jsonStr = match ? match[0] : cleaned;

    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      throw new InternalServerErrorException(
        `AI returned invalid JSON: ${jsonStr.slice(0, 200)}`,
      );
    }
  }

  private async callGroq(messages: any[], model: string, maxTokens = 200) {
    if (!this.apiKey) {
      throw new InternalServerErrorException('GROQ_API_KEY is not set');
    }

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.2,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Groq API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  async categorizeTransaction(description: string): Promise<CategorizationResult> {
    const prompt = `You are a personal finance categorization assistant.
Given a transaction description, classify it into ONE of these categories:
${this.knownCategories.join(', ')}.

Transaction description: "${description}"

Respond ONLY with a JSON object in this exact format:
{"category": "Transport", "confidence": "high"}`;

    try {
      const content = await this.callGroq(
        [{ role: 'user', content: prompt }],
        this.textModel,
        100,
      );
      return this.extractJson(content);
    } catch (err) {
      throw new InternalServerErrorException('AI categorization failed: ' + err.message);
    }
  }

  /**
   * Entry point from the controller. Handles images directly,
   * converts PDFs to an image (first page) before processing.
   */
  async extractReceiptFromFile(
    buffer: Buffer,
    mimeType: string,
  ): Promise<ReceiptExtractionResult> {
    if (mimeType === 'application/pdf') {
      const { imageBuffer, imageMimeType } = await this.convertPdfFirstPageToImage(buffer);
      return this.extractReceiptData(imageBuffer.toString('base64'), imageMimeType);
    }

    return this.extractReceiptData(buffer.toString('base64'), mimeType);
  }

  private async convertPdfFirstPageToImage(
    pdfBuffer: Buffer,
  ): Promise<{ imageBuffer: Buffer; imageMimeType: string }> {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'receipt-'));
    const pdfPath = path.join(tmpDir, 'input.pdf');
    const outputPrefix = path.join(tmpDir, 'page');

    try {
      await fs.writeFile(pdfPath, pdfBuffer);

      // Convert first page only, at 150 DPI, to PNG
      await execAsync(`pdftoppm -png -f 1 -l 1 -r 150 "${pdfPath}" "${outputPrefix}"`);

      const files = await fs.readdir(tmpDir);
      const pngFile = files.find((f) => f.startsWith('page') && f.endsWith('.png'));

      if (!pngFile) {
        throw new Error('PDF conversion produced no output file');
      }

      const imageBuffer = await fs.readFile(path.join(tmpDir, pngFile));
      return { imageBuffer, imageMimeType: 'image/png' };
    } catch (err) {
      throw new InternalServerErrorException(
        'Failed to convert PDF to image. Ensure poppler-utils is installed ' +
          '(sudo apt install poppler-utils). ' + err.message,
      );
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  }


  // src/ai/ai.service.ts — add this method
  async parseSmsPayment(smsText: string): Promise<ReceiptExtractionResult> {
    const prompt = `Extract payment info from this Ethiopian mobile payment SMS.
  Senders include Telebirr, CBE Birr, BOA, Amhara Bank, Dashen, Awash Bank.

  SMS: "${smsText}"

  Extract:
  - amount: number only (ETB amount, no currency symbol)
  - merchant: who was paid, or "Transfer" for person-to-person
  - category: one of Food, Transport, Rent, Entertainment, Utilities, Shopping, Health, Salary, Other
  - date: YYYY-MM-DD format or null

  Respond ONLY with JSON, no other text:
  {"amount": 150.00, "merchant": "Kaldi Coffee", "category": "Food", "date": "2026-06-14"}`;

    try {
      const content = await this.callGroq(
        [{ role: 'user', content: prompt }],
        this.textModel,
        150,
      );
      return this.extractJson(content);
    } catch (err) {
      throw new InternalServerErrorException(
        'SMS parsing failed: ' + err.message
      );
    }
  }
  async extractReceiptData(
    imageBase64: string,
    mediaType: string,
  ): Promise<ReceiptExtractionResult> {
    const prompt = `Extract the following information from this receipt image:
- Total amount (number only, no currency symbol)
- Merchant/store name
- A spending category — choose ONE from: ${this.knownCategories.join(', ')}
- Date of purchase (YYYY-MM-DD format, or null if not visible)

Respond ONLY with a JSON object in this exact format:
{"amount": 8.50, "merchant": "Starbucks", "category": "Food", "date": "2026-06-12"}`;

    try {
      const content = await this.callGroq(
        [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${mediaType};base64,${imageBase64}` },
              },
            ],
          },
        ],
        this.visionModel,
        300,
      );
      return this.extractJson(content);
    } catch (err) {
      throw new InternalServerErrorException('Receipt extraction failed: ' + err.message);
    }
  }
}
