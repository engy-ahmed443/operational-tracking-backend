import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  userRole: string;
  messages: ChatMessage[];
}

@Injectable()
export class ChatContextService {
  private pool: Pool;

  constructor(private config: ConfigService) {
    this.pool = new Pool({
      connectionString: this.config.get<string>('SUPABASE_DB_URL'),
      ssl: { rejectUnauthorized: false },
    });
  }

  // Create a new chat session
  async createSession(userId: string, userRole: string): Promise<string> {
    const result = await this.pool.query(
      `INSERT INTO chat_sessions (user_id, user_role, messages)
       VALUES ($1, $2, $3) RETURNING id`,
      [userId, userRole, JSON.stringify([])]
    );
    return result.rows[0].id;
  }

  // Get existing session
  async getSession(sessionId: string): Promise<ChatSession | null> {
    const result = await this.pool.query(
      'SELECT * FROM chat_sessions WHERE id = $1',
      [sessionId]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      userRole: row.user_role,
      messages: row.messages,
    };
  }

  // Add a message to session
  async addMessage(
    sessionId: string,
    role: 'user' | 'assistant',
    content: string,
  ): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    const newMessage: ChatMessage = {
      role,
      content,
      timestamp: new Date().toISOString(),
    };

    const updatedMessages = [...session.messages, newMessage];

    await this.pool.query(
      `UPDATE chat_sessions 
       SET messages = $1, updated_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(updatedMessages), sessionId]
    );
  }

  // Get last N messages for context window
  getRecentMessages(messages: ChatMessage[], limit: number = 10): ChatMessage[] {
    return messages.slice(-limit);
  }

  // Build role-based system prompt
  buildSystemPrompt(userRole: string): string {
    const rolePrompts: Record<string, string> = {
      technician: `You are an expert industrial maintenance assistant helping a TECHNICIAN.
Focus on:
- Practical hands-on repair steps
- Specific tools and torque values needed  
- Safety procedures before starting work
- Step-by-step technical instructions
- Spare parts and component specifications
Use technical language appropriate for a maintenance professional.`,

      auditor: `You are an expert industrial compliance assistant helping an AUDITOR.
Focus on:
- Regulatory compliance requirements (ISO 9001, ISO 45001)
- Documentation and record-keeping requirements
- Root cause analysis for audit reports
- Corrective action tracking and verification
- Risk assessment and mitigation strategies
Use formal language appropriate for compliance documentation.`,

      manager: `You are an expert operational assistant helping a OPERATIONS MANAGER.
Focus on:
- Business impact and downtime costs
- Resource allocation and scheduling
- KPI metrics and performance indicators
- Budget implications of maintenance decisions
- Team coordination and communication
Use strategic language appropriate for management decisions.`,
    };

    return rolePrompts[userRole] || rolePrompts['technician'];
  }
}