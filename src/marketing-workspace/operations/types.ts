import type { Level, ServiceId } from '../types';
export type OperationPhase = 'brief' | 'research' | 'positioning' | 'accounts' | 'strategy' | 'production' | 'launch' | 'optimization' | 'sales' | 'business';
export interface OperationInput { key: string; label: string; type: 'text' | 'textarea' | 'number' | 'url'; required: boolean; help: string }
export interface OperationStrategy { id: string; name: string; when: string; steps: string[] }
export interface Operation {
  id: string; title: string; phase: OperationPhase; summary: string; when: string; services: ServiceId[];
  scope: 'client' | 'agency'; kind: 'task' | 'strategy'; inputs: OperationInput[];
  levels: Record<Level, string[]>; checks: string[]; strategies: OperationStrategy[];
  links: { label: string; url: string }[]; sourceRefs: { lessonId: string; sectionId: string }[];
  recommendedFor?: ServiceId[];
}
export interface Coverage { lessonId: string; sections: { sectionId: string; disposition: string; operationIds: string[]; note: string }[] }
