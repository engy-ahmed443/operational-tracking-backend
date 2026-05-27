 export interface VectorSearchResult {
  chunkId: string;
  documentId: string;
  content: string;
  similarity: number;
  metadata: Record<string, any>;
}

export interface IVectorStoreService {
  upsertChunk(
    documentId: string,
    content: string,
    embedding: number[],
    chunkIndex: number,
    metadata?: Record<string, any>
  ): Promise<string>;

  similaritySearch(
    queryEmbedding: number[],
    topK: number,
    roleScope: string
  ): Promise<VectorSearchResult[]>;

  deleteByDocumentId(documentId: string): Promise<void>;
}
