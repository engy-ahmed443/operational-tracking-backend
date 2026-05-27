 import { Controller, Post, Body } from '@nestjs/common';
import { RagService } from '../services/rag.service';
import { ChatContextService } from '../services/chat-context.service';

@Controller('ai/chat')
export class ChatController {
  constructor(
    private ragService: RagService,
    private chatContext: ChatContextService,
  ) {}

  // Start a new chat session
  @Post('session')
  async createSession(
    @Body() body: { userId: string; userRole: string },
  ) {
    const sessionId = await this.chatContext.createSession(
      body.userId,
      body.userRole,
    );
    return { success: true, sessionId };
  }

  // Send a message in a session
  @Post('message')
  async sendMessage(
    @Body() body: {
      sessionId: string;
      message: string;
    },
  ) {
    // Get the session
    const session = await this.chatContext.getSession(body.sessionId);
    if (!session) {
      return { error: 'Session not found' };
    }

    // Get last 10 messages for context
    const recentHistory = this.chatContext.getRecentMessages(
      session.messages, 10
    );

    // Save user message
    await this.chatContext.addMessage(
      body.sessionId, 'user', body.message
    );

    // Get RAG answer with conversation history
    const result = await this.ragService.query(
      body.message,
      session.userRole,
      5,
      recentHistory,
    );

    // Save assistant response
    await this.chatContext.addMessage(
      body.sessionId, 'assistant', result.answer
    );

    return {
      success: true,
      userRole: session.userRole,
      message: body.message,
      answer: result.answer,
      sourcesCount: result.sources.length,
      topSimilarity: result.sources[0]?.similarity,
    };
  }
}
