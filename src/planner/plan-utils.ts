import type { PlanStep } from '../agent/state.js';

export function getCurrentStep(
  plan: PlanStep[],
  currentStepId?: string
): PlanStep | undefined {
  if (!currentStepId) {
    return undefined;
  }

  return plan.find(step => step.id === currentStepId);
}

export function getNextPendingStep(plan: PlanStep[]): PlanStep | undefined {
  return plan.find(step => step.status === 'pending');
}

export function getInProgressStep(plan: PlanStep[]): PlanStep | undefined {
  return plan.find(step => step.status === 'in_progress');
}

export function markStepCompleted(plan: PlanStep[], stepId: string): void {
  const step = plan.find(step => step.id === stepId);

  if (!step) {
    return;
  }

  step.status = 'completed';
}
