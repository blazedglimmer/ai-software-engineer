import type { PlanStep } from '../agent/state.js';
import { getCurrentStep } from './plan-utils.js';

export function buildPlanContext(
  plan: PlanStep[],
  currentStepId?: string
): string {
  const steps = plan
    .map((step, index) => `${index + 1}. ${step.description} [${step.status}]`)
    .join('\n');

  const currentStep = getCurrentStep(plan, currentStepId);

  return `
Current execution plan:

${steps}

Current step:
${currentStep ? currentStep.description : 'No step currently in progress.'}
`;
}
