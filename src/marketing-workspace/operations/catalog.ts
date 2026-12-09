import raw from './catalog.json';
import index from '../knowledge-index.json';
import type { Operation } from './types';
import type { ServiceId, StepDefinition, Lesson } from '../types';
const lessons = index as Lesson[];
export const operations = raw.operations as Operation[];
export const phases = {
  brief: 'Brief & raccolta', research: 'Ricerca & pubblico', positioning: 'Posizionamento & offerta', accounts: 'Account & accessi',
  strategy: 'Strategia & investimenti', production: 'Contenuti & produzione', launch: 'Lancio & distribuzione', optimization: 'Misura & miglioramento', sales: 'Contatti & vendite', business: 'Sviluppo dello studio',
};
const executionPhases = { ...phases, brief: 'Fondamenta', positioning: 'Strategia & investimenti', launch: 'Preparazione al lancio', optimization: 'Risultati & miglioramento' };
export function operationStep(o: Operation): StepDefinition {
  return {
    id: o.id, operationId: o.id, phase: executionPhases[o.phase], title: o.title, goal: o.summary, instructions: o.levels.beginner,
    levelInstructions: o.levels, checks: o.checks, fields: o.inputs.map(f => ({ ...f, placeholder: f.help })),
    sources: o.sourceRefs.map(r => ({ ...r, version: lessons.find(l => l.id === r.lessonId)!.version })),
    strategies: o.strategies, links: o.links, when: o.when, creative: o.phase === 'production', optional: true,
    dependencies: ['optimization', 'sales'].includes(o.phase) ? ['publish'] : o.phase === 'production' ? ['brief', 'brand'] : ['brief'],
  };
}
export function recommendedOperations(service: ServiceId) { return operations.filter(o => o.scope === 'client' && o.recommendedFor?.includes(service)); }
