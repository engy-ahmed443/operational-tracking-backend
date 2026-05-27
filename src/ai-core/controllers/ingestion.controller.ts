import {
  Controller,
  Post,
  Get,
  UploadedFile,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IngestionService } from '../services/ingestion.service';
import { EmbeddingService } from '../services/embedding.service';
import { VectorStoreService } from '../services/vector-store.service';

@Controller('ai/ingest')
export class IngestionController {
  constructor(
    private ingestionService: IngestionService,
    private embeddingService: EmbeddingService,
    private vectorStore: VectorStoreService,
  ) {}

  @Post('document')
  @UseInterceptors(FileInterceptor('file'))
  async ingestDocument(
@UploadedFile() file: any,   
 @Body() body: {
      title: string;
      sourceType: 'url',
      uploadedBy: string;
      roleScope: 'global' | 'technician' | 'auditor' | 'manager';
    },
  ) {
    const result = await this.ingestionService.ingestDocument({
      title: body.title,
      sourceType: body.sourceType,
      uploadedBy: body.uploadedBy,
      roleScope: body.roleScope,
      fileBuffer: file.buffer,
      originalName: file.originalname,
    });
    return {
      success: true,
      documentId: result.documentId,
      chunksCount: result.chunksCount,
    };
  }

 @Get('test-pipeline')
async testPipeline() {
  const testText = `Operational Incident Report - Pump Station B.
    The main water pump at Station B failed due to overheating caused by blocked cooling vents.
    The failure resulted in 3 hours of downtime affecting sectors 4, 5, and 6.
    Root Cause: Cooling vents blocked by dust accumulation over 6 months.
    Corrective Actions: Replace pump impeller, clean cooling vents, retrain operators.
    Recommendations: Install automated temperature monitoring system with SMS alerts.`;

  // Step 1: Embed the text
  const embedding = await this.embeddingService.embedText(testText);

  // Step 2: Store in Supabase using the full ingestion pipeline
  const result = await this.ingestionService.ingestDocument({
    title: 'Test Incident Report',
    sourceType: 'url',
    uploadedBy: 'test-user',
    roleScope: 'global',
    fileBuffer: Buffer.from(testText),
    originalName: 'test.pdf',
  });

  // Step 3: Search for it
  const results = await this.vectorStore.similaritySearch(
    embedding, 3, 'global',
  );

  return {
    success: true,
    embeddingDimensions: embedding.length,
    documentId: result.documentId,
    chunksStored: result.chunksCount,
    searchResults: results.length,
    topSimilarity: results[0]?.similarity,
  };
}
}