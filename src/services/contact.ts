export interface ContactFormData {
  name: string;
  company: string;
  email: string;
  phone: string;
  operators: string;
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

const API_URL = import.meta.env.VITE_CONTACT_API_URL as string | undefined;

/** Submit contact form — demo mode logs to console; wire VITE_CONTACT_API_URL for production */
export async function submitContact(data: ContactFormData): Promise<void> {
  if (API_URL) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const details = await safeReadText(res);
      throw new Error(`Submit failed (${res.status})${details ? `: ${details}` : ''}`);
    }
    return;
  }

  // Dev-only demo mode: never pretend success in production.
  if (import.meta.env.DEV) {
    console.info('[ContactForm Demo]', data);
    await new Promise((r) => setTimeout(r, 800));
    return;
  }

  throw new Error('Contact endpoint is not configured (VITE_CONTACT_API_URL missing).');
}

async function safeReadText(res: Response): Promise<string> {
  try {
    const text = await res.text();
    return text.trim().slice(0, 400);
  } catch {
    return '';
  }
}
