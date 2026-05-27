 export interface ProcessedChunk {
  content: string;
  chunkIndex: number;
  metadata: {
    page?: number;
    source: string;
    documentTitle: string;
  };
}

export interface IngestDocumentDto {
  title: string;
  sourceType: 'pdf' | 'docx' | 'url' | 'image';
  uploadedBy: string;
  roleScope: 'global' | 'technician' | 'auditor' | 'manager';
  fileBuffer: Buffer;
  originalName: string;
}
