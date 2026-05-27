import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import {
  IVectorStoreService,
  VectorSearchResult,
} from '../interfaces/vector-store.interface';

@Injectable()
export class VectorStoreService implements IVectorStoreService, OnModuleInit {
  private pool: Pool;

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    this.pool = new Pool({
      connectionString: this.config.get<string>('SUPABASE_DB_URL'),
      ssl: { rejectUnauthorized: false },
    });
    await this.pool.query('SELECT 1');
    console.log('✅ VectorStore connected to Supabase');
  }

  async upsertChunk(
    documentId: string,
    content: string,
    embedding: number[],
    chunkIndex: number,
    metadata: Record<string, any> = {},
  ): Promise<string> {
    const vectorString = `[${embedding.join(',')}]`;
    const result = await this.pool.query(
      `INSERT INTO document_chunks
         (document_id, content, embedding, chunk_index, metadata)
       VALUES ($1, $2, $3::vector, $4, $5)
       RETURNING id`,
      [documentId, content, vectorString, chunkIndex, metadata],
    );
    return result.rows[0].id;
  }

  async similaritySearch(
    queryEmbedding: number[],
    topK: number = 5,
    roleScope: string = 'global',
  ): Promise<VectorSearchResult[]> {
    const vectorString = `[${queryEmbedding.join(',')}]`;
    const result = await this.pool.query(
      `SELECT
         dc.id            AS "chunkId",
         dc.document_id   AS "documentId",
         dc.content,
         dc.metadata,
         1 - (dc.embedding <=> $1::vector) AS similarity
       FROM document_chunks dc
       JOIN documents d ON d.id = dc.document_id
       WHERE d.role_scope IN ('global', $2)
       ORDER BY dc.embedding <=> $1::vector
       LIMIT $3`,
      [vectorString, roleScope, topK],
    );
    return result.rows;
  }

  async deleteByDocumentId(documentId: string): Promise<void> {
    await this.pool.query(
      'DELETE FROM document_chunks WHERE document_id = $1',
      [documentId],
    );
  }
}