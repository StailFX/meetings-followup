import type { Question } from '../domain/types';
import type { FollowupContext } from './types';

export function canEditQuestions(context?: FollowupContext): boolean {
  if (!context?.auth) return true;
  if (Array.isArray(context.auth.permissions)) {
    return context.auth.permissions.includes('question:answer');
  }
  return context.auth.role !== 'viewer';
}

export function canManagePlan(context?: FollowupContext): boolean {
  return !context?.auth || context.auth.role === 'owner';
}

export function canAddToAgenda(context?: FollowupContext): boolean {
  if (context?.flags?.agenda === false) return false;
  return !context?.auth || context.auth.role === 'owner' || context.auth.role === 'lead';
}

export function canReassignRejected(context?: FollowupContext): boolean {
  return context?.auth?.role === 'owner' || context?.auth?.role === 'lead';
}

export function canToggleQuestion(
  question: Question,
  editable: boolean,
  isStand: boolean,
  hasStandWriter: boolean,
): boolean {
  if (!editable) return false;
  if (!isStand) return true;
  return hasStandWriter && typeof question.revision === 'number';
}
