export type ServiceId = 'social' | 'meta' | 'google' | 'seo' | 'tiktok' | 'email';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type TaskStatus = 'todo' | 'progress' | 'review' | 'done';
export type Condition = 'missingBrand' | 'missingSocial' | 'socialReady';
export interface Profile {
  clientId: string; brandId: string; sector: string; audience: string; area: string; offer: string;
  competitors: string; voice: string; guidelines: string; goals: string; facebook: string; instagram: string;
  accountUrl: string; tracking: string; brandApproved: boolean;
}
export interface SourceRef { lessonId: string; sectionId: string; version: string }
export interface LocalizedLabel { it:string; en:string }
export interface FieldInputDefinition {
  mode:'single'|'multiple'|'short'|'url'|'number';
  options?:{id:string;label:LocalizedLabel}[]; other?:boolean;
  pending?:string[];
  capture?:{label:LocalizedLabel;type:'short'|'url'|'number';required:boolean};
  details?:{key:string;label:LocalizedLabel;type:'short'|'url'|'number';required?:boolean;showFor?:string[];profileKey?:'facebook'|'instagram'}[];
}
export interface FieldAnswer { selected:string[]; other:string; values:Record<string,string> }
export interface StepDefinition {
  id: string; phase: string; title: string; goal: string; instructions: string[]; checks: string[];
  fields: { key: string; label: string; placeholder?: string; type?: 'text' | 'textarea' | 'number' | 'url'; required?: boolean; help?: string }[]; sources: SourceRef[];
  condition?: Condition; creative?: boolean; approval?: boolean;
  dependencies?: string[]; operationId?: string; optional?: boolean; when?: string;
  levelInstructions?: Record<Level, string[]>;
  strategies?: { id: string; name: string; when: string; steps: string[] }[];
  links?: { label: string; url: string }[];
}
export interface Task {
  definition: StepDefinition; status: TaskStatus; responses: Record<string, string>; checks: string[];
  evidence: string; operator: string; updatedAt: string; reviewer: string; reviewNote: string;
  selectedStrategy?: string;
  answers?:Record<string,FieldAnswer>; inputDefinitions?:Record<string,FieldInputDefinition>;
}
export interface Campaign {
  number?: number; objectivePreset?: string; contractMonths?: 3 | 6;
  id: string; clientId: string; name: string; service: ServiceId; planId: string; objective: string;
  owner: string; level: Level; start: string; end: string; mediaCents: number; feeCents: number;
  templateVersion: string; tasks: Task[]; projectIds: string[]; createdAt: string;
  planner?: { cpcCents: number; rate: number; closeRate: number; marginCents: number };
  allocation?: { targetLeads: number; variants: number; reservePct: number };
}
export interface Metric {
  id: string; campaignId: string; from: string; to: string; spendCents: number; impressions: number;
  clicks: number; leads: number; customers: number; revenueCents: number; decision: string; createdAt: string;
}
export interface Audit { id: string; campaignId: string; at: string; actor: string; message: string }
export interface MarketingData { version: 1; revision: number; profiles: Profile[]; campaigns: Campaign[]; metrics: Metric[]; audit: Audit[] }
export interface Lesson {
  id: string; title: string; category: string; file: string; version: string;
  sections: { id: string; title: string; depth: number; line: number }[];
}
