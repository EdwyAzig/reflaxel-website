import type { Config } from '@netlify/functions';
import { readVatNumber, type BusinessDetails } from '../../src/services/businessDetails';

const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const json = (body: object, status = 200) => Response.json(body, {status, headers});

function registryText(value: unknown, length: number) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\s+/g, ' ').trim();
  return /^[-*]+$/.test(text) ? '' : text.slice(0, length);
}

export default async function lookupCompany(request: Request) {
  if (request.method !== 'POST') return json({status: 'method'}, 405);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({status: 'invalid'}, 415);
  if (request.headers.get('sec-fetch-site') === 'cross-site') return json({status: 'invalid'}, 403);
  const body: unknown = await request.json().catch(() => null);
  const input = (body as {vatNumber?: unknown} | null)?.vatNumber;
  const vat = typeof input === 'string' && input.length <= 40 ? readVatNumber(input) : null;
  if (!vat) return json({status: 'invalid'}, 400);

  try {
    const response = await fetch('https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({countryCode: vat.countryCode, vatNumber: vat.vatNumber}),
      signal: AbortSignal.timeout(5500),
    });
    if (!response.ok) return json({status: 'unavailable'}, 503);
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object') return json({status: 'unavailable'}, 503);
    const result = data as Record<string, unknown>;
    if ((Array.isArray(result.errorWrappers) && result.errorWrappers.length) || result.actionSucceed === false || typeof result.valid !== 'boolean') {
      return json({status: 'unavailable'}, 503);
    }
    if (!result.valid) return json({status: 'not_found'});
    const business: BusinessDetails = {
      vatNumber: vat.normalized,
      legalName: registryText(result.name, 200),
      registeredOffice: registryText(result.address, 300),
    };
    return json({status: 'verified', business});
  } catch {
    return json({status: 'unavailable'}, 503);
  }
}

export const config: Config = {
  path: '/api/company-lookup',
  rateLimit: {windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain']},
};
