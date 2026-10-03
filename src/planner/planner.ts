import { GoogleGenAI } from '@google/genai';
import type { PlanStep } from '../agent/state.js';
import { PlanSchema } from './schema.js';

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
    const response = await this.ai.models.generateContent({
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
    });

    const text = response.text;

    if (!text) {
      throw new Error('Planner returned an empty response.');
    }

    return this.parsePlan(text);
  }

  private parsePlan(text: string): PlanStep[] {
    const parsed = JSON.parse(text);

    const result = PlanSchema.safeParse(parsed);

    if (!result.success) {
      throw new Error('Planner returned an invalid plan.');
    }
    return result.data.steps;
  }
}
