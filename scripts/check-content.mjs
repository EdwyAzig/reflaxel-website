import { contentIt } from './src/data/content/it.ts';
import { partnerPrograms } from './src/data/partners.ts';
import { integrations } from './src/data/integrations.ts';
import { socialProofLogos } from './src/data/socialProof.ts';

console.log('OK content keys', {
  socialProof: !!contentIt.socialProof,
  ecosystem: !!contentIt.ecosystem,
  integrationsSection: !!contentIt.integrationsSection,
  stickyCta: !!contentIt.stickyCta,
  partnersPage: !!contentIt.partnersPage,
  productGroup: contentIt.nav.productGroup,
  trustLen: contentIt.trust.items.length,
});
console.log('partners', partnerPrograms.length, partnerPrograms[0].id);
console.log('integrations', integrations.length);
console.log('logos', socialProofLogos.length);
