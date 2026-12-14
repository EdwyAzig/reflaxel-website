export const contactFormName = 'reflaxel-projects';

export const contactKinds = {
  general: {form: contactFormName, label: 'Progetti e contatti'},
  sites: {form: 'reflaxel-siti-web', label: 'Siti web'},
  marketing: {form: 'reflaxel-marketing', label: 'Marketing'},
  software: {form: 'reflaxel-software', label: 'Software e gestionale'},
  factory: {form: 'reflaxel-fabbriche', label: 'Fabbriche'},
  growth: {form: 'reflaxel-growth-hub', label: 'Growth Hub'},
  rebites: {form: 'reflaxel-rebites', label: 'REBITES'},
} as const;

export function contactKind(data: {service?: unknown; source?: unknown; program?: unknown}): keyof typeof contactKinds {
  if (data.source === 'rebites-trial' || data.program === 'REBITES') return 'rebites';
  const service = data.service;
  if (service === 'sites' || service === 'marketing' || service === 'software' || service === 'factory' || service === 'growth') return service;
  return 'general';
}

export function contactSubject(kind: keyof typeof contactKinds) {
  return '[RE: Flaxel] ' + contactKinds[kind].label;
}

export const contactFields=['locale','preferredChannel','name','company','legalName','registeredOffice','vatNumber','email','phone','operators','service','program','websitePlan','websiteGoal','websiteStyle','websiteSetup','websiteMonthly','websiteMinimumMonths','websiteSummary','marketingBundle','marketingGoal','marketingSector','marketingSpending','marketingPlan','marketingDuration','adDuration','adChannel','adBudget','marketingSummary','message','package','privacy','source','pathname','referrer','utm_source','utm_medium','utm_campaign','utm_term','utm_content','website'] as const;
