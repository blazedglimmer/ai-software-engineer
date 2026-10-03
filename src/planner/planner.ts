import { GoogleGenAI } from '@google/genai';
import type { PlanStep } from '../agent/state.js';
import { PlanSchema } from './schema.js';
import { withRetry } from '../utils/retry.js';

export class Planner {
  private readonly ai: GoogleGenAI;
  private readonly model: string;

  constructor({ apiKey, model }: { apiKey: string; model: string }) {
    this.ai = new GoogleGenAI({
      apiKey,
    });

    this.model = model;
  }

  async createPlan(task: string): Promise<PlanStep[]> {
    const response = await withRetry(() =>
      this.ai.models.generateContent({
        model: this.model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `
Create a step-by-step execution plan for this task.

Task:
${task}

Return only JSON in this format:

{
  "steps": [
    {
      "id": "step_1",
      "description": "...",
      "status": "pending"
    }
  ]
}
`,
              },
            ],
          },
        ],
      })
    );

    const text = response.text;

    if (!text) {
      throw new Error('Planner returned an empty response.');
    }

    return this.parsePlan(text);
  }

  private parsePlan(text: string): PlanStep[] {
    const cleanedText = this.extractJson(text);

    let parsed: unknown;

    try {
      parsed = JSON.parse(cleanedText);
    } catch (error) {
      throw new Error(
        `Planner returned invalid JSON.\n\nModel output:\n${text}\n\nError:\n${
          error instanceof Error ? error.message : 'Unknown parsing error'
        }`
      );
    }

    const result = PlanSchema.safeParse(parsed);

    if (!result.success) {
      throw new Error(
        `Planner returned an invalid plan: ${result.error.message}`
      );
    }

    return result.data.steps;
  }

  private extractJson(text: string): string {
    const trimmed = text.trim();

    if (trimmed.startsWith('```')) {
      const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);

      if (!match || !match[1]) {
        throw new Error('Planner returned a malformed JSON code block.');
      }

      return match[1].trim();
    }

    return trimmed;
  }
}
