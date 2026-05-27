import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatMessage } from './chat-context.service';

@Injectable()
export class LlmService {
  private apiKey: string;
  private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('GEMINI_API_KEY')!;
  }

  async generateAnswer(
    question: string,
    contextChunks: string[],
    userRole: string = 'technician',
    conversationHistory: ChatMessage[] = [],
    systemPrompt: string = '',
  ): Promise<string> {

    const context = contextChunks
      .map((chunk, i) => `[Source ${i + 1}]:\n${chunk}`)
      .join('\n\n');

    // Build conversation history string
    const historyText = conversationHistory.length > 0
      ? '\nCONVERSATION HISTORY:\n' + conversationHistory
          .map(m => `${m.role.toUpperCase()}: ${m.content}`)
          .join('\n')
      : '';

    const fullPrompt = `${systemPrompt}

OPERATIONAL DATABASE CONTEXT:
${context}
${historyText}

INSTRUCTIONS:
- Answer based on the context and conversation history above
- If the answer is not in the context, say so clearly
- Be specific — mention machine IDs, dates, failure types when available
- Keep answers focused for a ${userRole}

CURRENT QUESTION: ${question}

ANSWER:`;

    const response = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`LLM error: ${err}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }
}