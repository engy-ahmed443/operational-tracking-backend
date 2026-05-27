 import { Controller, Post, Body } from '@nestjs/common';
import { RagService } from '../services/rag.service';

@Controller('ai/rag')
export class RagController {
  constructor(private ragService: RagService) {}

  @Post('query')
  async query(
    @Body() body: {
      question: string;
      userRole?: string;
    },
  ) {
    const { question, userRole = 'technician' } = body;

    if (!question) {
      return { error: 'Question is required' };
    }

    console.log('Question:', question);
    console.log('User Role:', userRole);

    const result = await this.ragService.query(question, userRole);

    return {
      success: true,
      question,
      answer: result.answer,
      sourcesCount: result.sources.length,
      topSimilarity: result.sources[0]?.similarity,
      sources: result.sources,
    };
  }
}
