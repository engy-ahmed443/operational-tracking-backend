import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface VisionAnalysisResult {
  problemIdentified: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  rootCause: string;
  correctiveActions: string[];
  estimatedDowntime: string;
  safetyRisk: string;
  additionalObservations: string;
}

@Injectable()
export class VisionService {
  private apiKey: string;
  private apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('GEMINI_API_KEY')!;
  }

  async analyzeImage(
    imageBase64: string,
    mimeType: string = 'image/jpeg',
    context: string = '',
  ): Promise<VisionAnalysisResult> {

    const prompt = `You are a senior industrial equipment maintenance expert with 20 years of experience.

Analyze this image of industrial equipment carefully.
${context ? `Additional context from operator: ${context}` : ''}

Return ONLY a valid JSON object with exactly these fields:
{
  "problemIdentified": "clear description of the main problem visible",
  "severity": "one of: LOW, MEDIUM, HIGH, CRITICAL",
  "rootCause": "the most likely underlying cause of this problem",
  "correctiveActions": ["action 1", "action 2", "action 3"],
  "estimatedDowntime": "estimated repair time e.g. 2-4 hours",
  "safetyRisk": "description of any safety risks",
  "additionalObservations": "any other important observations"
}

IMPORTANT: Return ONLY the JSON object. No explanation, no markdown, no code blocks.`;

    const response = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Vision API error: ${err}`);
    }

    const data = await response.json();
    const rawText = data.candidates[0].content.parts[0].text;

    try {
      let cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const jsonStart = cleaned.indexOf('{');
      const jsonEnd = cleaned.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1) {
        cleaned = cleaned.substring(jsonStart, jsonEnd + 1);
      }
      const parsed = JSON.parse(cleaned);
      if (typeof parsed === 'string') {
        return JSON.parse(parsed) as VisionAnalysisResult;
      }
      return parsed as VisionAnalysisResult;
    } catch {
      return {
        problemIdentified: rawText.substring(0, 200),
        severity: 'HIGH' as const,
        rootCause: 'Unable to parse structured response',
        correctiveActions: ['Manual inspection required'],
        estimatedDowntime: 'Unknown',
        safetyRisk: 'Unknown',
        additionalObservations: rawText,
      };
    }
  }
}