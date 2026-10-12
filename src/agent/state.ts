import type { Content } from '@google/genai';

export type ToolExecution = {
  toolName: string;
  args: Record<string, unknown>;
  result: unknown;
};

export type PlanStep = {
  id: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
};

export type AgentState = {
  userMessage: string;

  contents: Content[];

  iteration: number;

  toolExecutions: ToolExecution[];

  plan: PlanStep[];

  currentStepId?: string;

  status: 'running' | 'completed' | 'failed';

  finalAnswer?: string;

  error?: string;
};
