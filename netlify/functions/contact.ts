import type { Handler } from '@netlify/functions';

type ContactPayload = {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  operators?: string;
  message?: string;
  package?: string;
  privacy?: boolean;
  source?: string;
  pathname?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  website?: string; // honeypot
};

function json(statusCode: number, body: unknown) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

const requiredEnv = (key: string) => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing env var: ${key}`);
  return value;
};

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  let payload: ContactPayload | null = null;
  try {
    payload = event.body ? (JSON.parse(event.body) as ContactPayload) : null;
  } catch {
    return json(400, { error: 'Invalid JSON body' });
  }

  if (!payload) return json(400, { error: 'Missing body' });

  // Honeypot: if filled, silently accept.
  if (payload.website && String(payload.website).trim().length > 0) {
    return json(200, { ok: true });
  }

  const name = String(payload.name ?? '').trim();
  const email = String(payload.email ?? '').trim();
  const privacy = Boolean(payload.privacy);
  if (!name || !email || !privacy) {
    return json(400, { error: 'Missing required fields' });
  }

  // Delivery: Resend API (simple & reliable on Netlify)
  // Env required:
  // - RESEND_API_KEY
  // - CONTACT_TO_EMAIL
  // - CONTACT_FROM_EMAIL
  const apiKey = requiredEnv('RESEND_API_KEY');
  const toEmail = requiredEnv('CONTACT_TO_EMAIL');
  const fromEmail = requiredEnv('CONTACT_FROM_EMAIL');

  const plan = String(payload.package ?? 'undecided');

  const leadLines = [
    `Nome: ${name}`,
    `Email: ${email}`,
    payload.company ? `Azienda: ${payload.company}` : null,
    payload.phone ? `Telefono: ${payload.phone}` : null,
    payload.operators ? `Operatori: ${payload.operators}` : null,
    `Piano: ${plan}`,
    payload.message ? `Messaggio:\n${payload.message}` : null,
    '',
    '--- Tracking ---',
    payload.source ? `Source: ${payload.source}` : null,
    payload.pathname ? `Path: ${payload.pathname}` : null,
    payload.referrer ? `Referrer: ${payload.referrer}` : null,
    payload.utm_source ? `utm_source: ${payload.utm_source}` : null,
    payload.utm_medium ? `utm_medium: ${payload.utm_medium}` : null,
    payload.utm_campaign ? `utm_campaign: ${payload.utm_campaign}` : null,
    payload.utm_term ? `utm_term: ${payload.utm_term}` : null,
    payload.utm_content ? `utm_content: ${payload.utm_content}` : null,
  ].filter(Boolean);

  const subject = `Nuova richiesta demo — ${name} (${plan})`;

  const notify = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: email,
      subject,
      text: leadLines.join('\n'),
    }),
  });

  if (!notify.ok) {
    const details = await notify.text().catch(() => '');
    return json(502, { error: 'Email delivery failed', details: details.slice(0, 500) });
  }

  // Confirmation to lead (optional but recommended)
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [email],
      subject: 'Richiesta ricevuta',
      text:
        `Ciao ${name},\n\n` +
        `abbiamo ricevuto la tua richiesta. Ti ricontatteremo a breve.\n\n` +
        `Piano selezionato: ${plan}\n\n` +
        `— Flexius Industries`,
    }),
  }).catch(() => {});

  // Sync lead to gestionale (best-effort; email is primary delivery)
  const webhookUrl = process.env.LEAD_WEBHOOK_URL;
  const webhookKey = process.env.LEAD_WEBHOOK_KEY;
  if (webhookUrl && webhookKey) {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Lead-Webhook-Key': webhookKey,
      },
      body: JSON.stringify({
        name,
        company: payload.company,
        email,
        phone: payload.phone,
        message: payload.message,
        package: plan,
        source: payload.source ?? 'website',
        operators: payload.operators,
        utm_source: payload.utm_source,
        utm_medium: payload.utm_medium,
        utm_campaign: payload.utm_campaign,
      }),
    }).catch((err) => {
      console.error('Lead webhook failed:', err);
    });
  }

  return json(200, { ok: true });
};

