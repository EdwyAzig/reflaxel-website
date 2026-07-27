import { apiUrl } from '@cms/services/api';
import { resolveItalianProvince, toItalianLocality } from '@cms/utils/italianProvinces';

export interface ItalianAddressFields {
  address: string;
  city: string;
  zip: string;
  province: string;
}

export interface AddressSuggestion {
  id: string;
  mainText: string;
  secondaryText: string;
  fields: ItalianAddressFields;
}

/** Applica un suggerimento senza cancellare città/CAP/provincia già compilati a mano. */
export function mergeAddressFields(
  prev: Partial<ItalianAddressFields>,
  selected: ItalianAddressFields
): ItalianAddressFields {
  const prevAddress = (prev.address || '').trim();
  return {
    address: prevAddress || selected.address,
    city: selected.city || prev.city || '',
    zip: selected.zip || prev.zip || '',
    province: selected.province || prev.province || '',
  };
}

/** Estrae il numero civico da un indirizzo digitato a mano. */
export function extractHouseNumber(text: string): string | null {
  const trimmed = text.trim();
  const patterns = [
    /,\s*(\d+[a-zA-Z]?)\s*$/,
    /\bn\.?\s*(\d+[a-zA-Z]?)\b/i,
    /\bciv(?:ico)?\.?\s*(\d+[a-zA-Z]?)\b/i,
    /\s(\d+[a-zA-Z]?)\s*$/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return match[1];
  }
  return null;
}

interface PhotonFeature {
  properties?: {
    osm_id?: number;
    osm_key?: string;
    street?: string;
    housenumber?: string;
    name?: string;
    type?: string;
    city?: string;
    locality?: string;
    district?: string;
    county?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
  };
}

const PHOTON_ALLOWED_TYPES = new Set(['house', 'street', 'housenumber', 'locality', 'district', 'city']);

function streetFromPhoton(props: NonNullable<PhotonFeature['properties']>): string {
  if (props.street) return props.street;
  // Photon usa "name" per le vie (type=street), non "street"
  if (props.type === 'street' && props.name) return props.name;
  return '';
}

function queryLooksLikeStreet(query: string): boolean {
  return (
    /\d/.test(query) ||
    /\b(via|viale|piazza|corso|strada|vicolo|largo|v\.|v\.le|p\.za|c\.so)\b/i.test(query)
  );
}

function suggestionRank(suggestion: AddressSuggestion, queryHouseNumber?: string | null): number {
  let score = 0;
  if (/\d/.test(suggestion.fields.address)) score += 3;
  if (queryHouseNumber && suggestion.fields.address.includes(queryHouseNumber)) score += 5;
  if (suggestion.fields.zip) score += 2;
  if (suggestion.fields.province) score += 1;
  if (suggestion.fields.city) score += 1;
  return score;
}

function sortAndDedupeSuggestions(
  items: AddressSuggestion[],
  queryHouseNumber?: string | null
): AddressSuggestion[] {
  const seen = new Set<string>();
  return items
    .sort((a, b) => suggestionRank(b, queryHouseNumber) - suggestionRank(a, queryHouseNumber))
    .filter((item) => {
      const key = `${item.fields.address}|${item.fields.city}|${item.fields.zip}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function isRelevantSuggestion(query: string, suggestion: AddressSuggestion): boolean {
  if (!queryLooksLikeStreet(query)) return true;
  const hasLocation = !!(suggestion.fields.city || suggestion.fields.zip);
  const hasAddress = suggestion.fields.address.trim().length > 2;
  return hasAddress || hasLocation;
}

function parsePhotonFeature(feature: PhotonFeature, index: number): AddressSuggestion | null {
  const props = feature.properties;
  if (!props || props.countrycode !== 'IT') return null;

  const osmType = props.type || '';
  if (osmType && !PHOTON_ALLOWED_TYPES.has(osmType)) return null;

  const street = streetFromPhoton(props);
  const address = [street, props.housenumber].filter(Boolean).join(', ');
  const city = toItalianLocality(props.city || props.locality || props.district || '');
  const zip = props.postcode || '';
  const province = resolveItalianProvince(props.county, props.city, props.state);

  if (!street && !props.housenumber && !city) return null;

  return {
    id: props.osm_id ? `photon-${props.osm_id}` : `photon-${index}`,
    mainText: address || city,
    secondaryText: [zip, city, province].filter(Boolean).join(' · '),
    fields: {
      address,
      city,
      zip,
      province,
    },
  };
}

async function searchPhoton(query: string): Promise<AddressSuggestion[]> {
  const params = new URLSearchParams({
    q: query,
    limit: '8',
    bbox: '6.6,36.6,18.5,47.1',
  });

  const response = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
    headers: {
      'Accept-Language': 'it-IT,it;q=0.9',
    },
  });
  if (!response.ok) return [];

  const data = (await response.json()) as { features?: PhotonFeature[] };
  const queryHouseNumber = extractHouseNumber(query);
  return sortAndDedupeSuggestions(
    (data.features || [])
      .map((feature, index) => parsePhotonFeature(feature, index))
      .filter((item): item is AddressSuggestion => item !== null)
      .filter((item) => isRelevantSuggestion(query, item)),
    queryHouseNumber
  );
}

async function searchViaBackend(query: string): Promise<AddressSuggestion[]> {
  const response = await fetch(apiUrl(`/api/address/search?q=${encodeURIComponent(query)}`));
  if (!response.ok) return [];
  const data = (await response.json()) as AddressSuggestion[];
  return Array.isArray(data) ? data : [];
}

export async function searchItalianAddresses(query: string): Promise<AddressSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const queryHouseNumber = extractHouseNumber(q);

  let backendResults: AddressSuggestion[] = [];
  try {
    backendResults = await searchViaBackend(q);
  } catch (error) {
    console.warn('Backend address search unavailable:', error);
  }

  let photonResults: AddressSuggestion[] = [];
  try {
    photonResults = await searchPhoton(q);
  } catch (error) {
    console.warn('Photon address search unavailable:', error);
  }

  const merged = sortAndDedupeSuggestions(
    [...backendResults, ...photonResults].filter((item) => isRelevantSuggestion(q, item)),
    queryHouseNumber
  );

  return merged;
}
