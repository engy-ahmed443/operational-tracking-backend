import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmbeddingService {
  private apiKey: string;
private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent';
  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('GEMINI_API_KEY')!;
  }

  async embedText(text: string): Promise<number[]> {
    const response = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
  model: 'models/gemini-embedding-2',
  content: { parts: [{ text }] },
}),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Embedding API error: ${error}`);
    }

    const data = await response.json();
    return data.embedding.values;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const embeddings = await Promise.all(
      texts.map((text) => this.embedText(text)),
    );
    return embeddings;
  }
}