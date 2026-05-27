import { Injectable } from '@nestjs/common';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import * as mammoth from 'mammoth';
import { ProcessedChunk } from '../interfaces/document.interface';

@Injectable()
export class DocumentProcessorService {
  private splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
    separators: ['\n\n', '\n', ' ', ''],
  });

  async parsePdf(buffer: Buffer): Promise<string> {
    // Dynamic import to avoid module issues
    const pdfParse = await import('pdf-parse');
    const data = await (pdfParse as any)(buffer);
    return data.text.replace(/\s+/g, ' ').trim();
  }

  async parseDocx(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.replace(/\s+/g, ' ').trim();
  }

  async extractText(
    buffer: Buffer,
    sourceType: 'pdf' | 'docx' | 'url' | 'image',
    title: string,
  ): Promise<ProcessedChunk[]> {
    let rawText = '';

    if (sourceType === 'pdf') {
      rawText = await this.parsePdf(buffer);
    } else if (sourceType === 'docx') {
      rawText = await this.parseDocx(buffer);
    } else {
      // For plain text / test data
      rawText = buffer.toString('utf-8');
    }

    const chunks = await this.splitter.splitText(rawText);

    return chunks.map((content, index) => ({
      content,
      chunkIndex: index,
      metadata: {
        source: sourceType,
        documentTitle: title,
      },
    }));
  }
}