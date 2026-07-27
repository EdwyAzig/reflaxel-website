import { apiUrl } from './api';

async function geminiRequest<T>(path: string, body: Record<string, unknown>): Promise<T | null> {
  try {
    const token = typeof localStorage !== 'undefined'
      ? localStorage.getItem('wmsToken') || localStorage.getItem('aldem_jwt')
      : null;

    const res = await fetch(apiUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`Gemini API error ${res.status}:`, text.slice(0, 200));
      return null;
    }

    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (error) {
    console.error('Gemini API request failed:', error);
    return null;
  }
}

export const suggestFormatFromDescription = async (description: string): Promise<string | null> => {
  const result = await geminiRequest<{ format: string | null }>('/api/gemini/suggest-format', { description });
  return result?.format ?? null;
};

export const getGeoDetails = async (
  address: string,
  city: string
): Promise<{ zip: string; province: string } | null> => {
  return geminiRequest<{ zip: string; province: string }>('/api/gemini/geo-details', { address, city });
};

export interface ParsedDdtDocument {
  supplier?: string;
  documentNumber?: string;
  date?: string;
  highlights?: string[];
  items?: Array<{
    code?: string;
    description?: string;
    format?: string;
    unitType?: 'SQM' | 'PIECES';
    category?: string;
    boxes?: number;
    totalSqm?: number;
    pieces?: number;
  }>;
}

export const parseDdtDocument = async (base64Data: string, mimeType: string): Promise<ParsedDdtDocument | null> => {
  return geminiRequest<ParsedDdtDocument>('/api/gemini/parse-ddt', { base64Data, mimeType });
};

// Server-side only — kept for type compatibility if imported elsewhere.
export const parseCatalogDocument = async (_base64Data: string, _mimeType: string) => {
  console.warn('parseCatalogDocument should be called via the backend API.');
  return null;
};

export const parseCatalogExcelData = async (_excelJsonData: unknown[]) => {
  console.warn('parseCatalogExcelData should be called via the /api/parse-catalog endpoint.');
  return null;
};
