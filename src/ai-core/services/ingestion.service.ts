import { Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { ConfigService } from '@nestjs/config';
import { DocumentProcessorService } from './document-processor.service';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vector-store.service';
import { IngestDocumentDto } from '../interfaces/document.interface';

@Injectable()
export class IngestionService {
  private pool: Pool;

  constructor(
    private documentProcessor: DocumentProcessorService,
    private embeddingService: EmbeddingService,
    private vectorStore: VectorStoreService,
    private config: ConfigService,
  ) {
    this.pool = new Pool({
      connectionString: this.config.get<string>('SUPABASE_DB_URL'),
      ssl: { rejectUnauthorized: false },
    });
  }

  async ingestDocument(dto: IngestDocumentDto): Promise<{ documentId: string; chunksCount: number }> {
    // STEP 1: احفظ الـ document metadata في الـ documents table
    const docResult = await this.pool.query(
      `INSERT INTO documents (title, source_type, uploaded_by, role_scope)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [dto.title, dto.sourceType, dto.uploadedBy, dto.roleScope],
    );
    const documentId = docResult.rows[0].id;

    // STEP 2: استخرج النص وقطعه لـ chunks
    const chunks = await this.documentProcessor.extractText(
      dto.fileBuffer,
      dto.sourceType,
      dto.title,
    );

    console.log(`📄 Document: ${dto.title} → ${chunks.length} chunks`);

    // STEP 3: embed وstore كل chunk
    for (const chunk of chunks) {
      const embedding = await this.embeddingService.embedText(chunk.content);
      await this.vectorStore.upsertChunk(
        documentId,
        chunk.content,
        embedding,
        chunk.chunkIndex,
        chunk.metadata,
      );
    }

    console.log(`✅ Ingestion complete: ${chunks.length} chunks stored`);
    return { documentId, chunksCount: chunks.length };
  }
}