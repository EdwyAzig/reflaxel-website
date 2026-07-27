/**
 * Load /config.json (written at Netlify build) when VITE_API_URL was not embedded.
 */
import { serverUtils } from '../services/api';
import {
  getConfiguredBackendUrl,
  isNetlifyHost,
  normalizeBackendUrl,
  shouldUseSameOriginApi,
} from './backendUrl';

let loaded = false;

export async function loadRuntimeConfig(): Promise<void> {
  if (loaded) return;
  loaded = true;

  const envUrl = getConfiguredBackendUrl();
  if (envUrl) {
    serverUtils.setServerUrl(envUrl);
    return;
  }

  // Same-origin integrated dev — no remote backend URL needed
  if (shouldUseSameOriginApi() && !isNetlifyHost()) return;

  if (serverUtils.getServerUrl()) return;

  // Netlify build writes config.json from VITE_API_URL when env was set at build time
  try {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (!res.ok) return;
    const cfg = await res.json();
    const url = normalizeBackendUrl(cfg?.apiUrl);
    if (url) serverUtils.setServerUrl(url);
  } catch {
    // config.json optional
  }
}
