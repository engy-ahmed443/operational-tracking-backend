import { Injectable } from '@nestjs/common';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vector-store.service';
import { LlmService } from './llm.service';
import { ChatContextService, ChatMessage } from './chat-context.service';

export interface RagResponse {
  answer: string;
  sources: {
    content: string;
    similarity: number;
    metadata: any;
  }[];
}

@Injectable()
export class RagService {
  constructor(
    private embeddingService: EmbeddingService,
    private vectorStore: VectorStoreService,
    private llmService: LlmService,
    private chatContext: ChatContextService,
  ) {}

  async query(
    question: string,
    userRole: string = 'technician',
    topK: number = 5,
    conversationHistory: ChatMessage[] = [],
  ): Promise<RagResponse> {

    // STEP 1: Convert question to vector
    console.log('🔍 Embedding question...');
    const questionEmbedding = await this.embeddingService.embedText(question);

    // STEP 2: Find most similar chunks
    console.log('📚 Searching vector store...');
    const relevantChunks = await this.vectorStore.similaritySearch(
      questionEmbedding,
      topK,
      userRole,
    );

    if (relevantChunks.length === 0) {
      return {
        answer: 'No relevant data found in the operational database.',
        sources: [],
      };
    }

    // STEP 3: Extract text content
    const contextTexts = relevantChunks.map(chunk => chunk.content);

    // STEP 4: Get role-based system prompt
    const systemPrompt = this.chatContext.buildSystemPrompt(userRole);

    // STEP 5: Generate answer with history
    console.log('🤖 Generating answer with Gemini...');
    const answer = await this.llmService.generateAnswer(
      question,
      contextTexts,
      userRole,
      conversationHistory,
      systemPrompt,
    );

    return {
      answer,
      sources: relevantChunks.map(chunk => ({
        content: chunk.content,
        similarity: chunk.similarity,
        metadata: chunk.metadata,
      })),
    };
  }
}