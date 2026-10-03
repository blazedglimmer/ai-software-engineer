import { z } from 'zod';

export const PlanStepSchema = z.object({
  id: z.string(),
  description: z.string(),
  status: z.enum(['pending', 'in_progress', 'completed', 'failed']),
});

export const PlanSchema = z.object({
  steps: z.array(PlanStepSchema),
});

export type Plan = z.infer<typeof PlanSchema>;
