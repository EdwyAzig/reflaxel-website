import type { EmailSuggestion } from '../types';

/** Rimuove suggerimenti ridondanti rispetto allo stato già noto dell'email. */
export function filterEmailSuggestions(
  suggestions: EmailSuggestion[],
  email: { supplierId?: string | null; clientId?: string | null; category?: string | null } | null,
): EmailSuggestion[] {
  if (!email) return suggestions;

  return suggestions.filter((s) => {
    if (s.type === 'LINK_SUPPLIER') {
      if (email.supplierId) return false;
      if (s.targetId && email.supplierId === s.targetId) return false;
    }
    if (s.type === 'LINK_CLIENT') {
      if (email.clientId) return false;
      if (s.targetId && email.clientId === s.targetId) return false;
    }
    if (s.type === 'CLASSIFY') {
      if (email.category && email.category !== 'Da classificare') return false;
    }
    return true;
  });
}
