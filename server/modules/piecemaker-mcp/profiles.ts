import { catalogue, findOperation } from './catalogue.js';
import type { Operation, OperationClassification } from './catalogue.js';

export type ExecutionProfile = 'dossier' | 'fil' | 'coordinateur';
export type OperationAccess =
  | { allowed: true; operation: Operation; classification: OperationClassification }
  | { allowed: false; reason: 'unknown_operation' | 'unclassified_operation' | 'profile_forbidden' };

const profileParents: Record<ExecutionProfile, readonly ExecutionProfile[]> = {
  dossier: ['dossier'],
  fil: ['dossier', 'fil'],
  coordinateur: ['coordinateur'],
};

export function getProfileOperations(profile: ExecutionProfile): readonly Operation[] {
  const allowedProfiles = new Set(profileParents[profile]);
  return catalogue.filter((operation) => operation.profiles.some((candidate) => allowedProfiles.has(candidate)));
}

export function resolveOperation(profile: ExecutionProfile, id: string): OperationAccess {
  const operation = findOperation(id);
  if (!operation) return { allowed: false, reason: 'unknown_operation' };
  if (operation.classification !== 'read' && operation.classification !== 'action') {
    return { allowed: false, reason: 'unclassified_operation' };
  }
  if (!profileParents[profile] || !profileParents[profile].some((candidate) => operation.profiles.includes(candidate))) {
    return { allowed: false, reason: 'profile_forbidden' };
  }
  return { allowed: true, operation, classification: operation.classification };
}
