import { saveWebsiteContact } from '@/management/storage';
import { deliverContact } from './contactDelivery';
import type { BusinessDetails } from './businessDetails';
export interface ContactFormData extends Partial<BusinessDetails> {
  preferredChannel?: 'email'|'whatsapp';
  locale?: 'it'|'en'|'ro';
  name: string;
  company: string;
  email: string;
  phone: string;
  operators: string;
  service?: string;
  program?: string;
  websitePlan?: string;
  websiteGoal?: string;
  websiteStyle?: string;
  websiteSetup?: number;
  websiteMonthly?: number;
  websiteMinimumMonths?: number;
  websiteSummary?: string;
  marketingBundle?: string;
  marketingGoal?: string;
  marketingSector?: string;
  marketingSpending?: string;
  marketingPlan?: string;
  marketingDuration?: number;
  adDuration?: number;
  adChannel?: string;
  adBudget?: number;
  marketingSummary?: string;
  message: string;
  package: string;
  privacy: boolean;
  // Tracking / attribution
  source?: string;
  pathname?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  // Antispam (honeypot). Should be empty.
  website?: string;
}

/** Local development uses IndexedDB; publication uses the configured remote transport. */
export async function submitContact(data: ContactFormData): Promise<{mode:'local'|'sent'}> {
 return deliverContact({...data},{
  production:import.meta.env.PROD,
  apiUrl:import.meta.env.VITE_CONTACT_API_URL?.trim(),
  delivery:import.meta.env.VITE_CONTACT_DELIVERY,
  fetcher:fetch,
  saveLocal:saveWebsiteContact,
 });
}
