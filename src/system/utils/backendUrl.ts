/** Normalize backend base URL (must include https:// for Netlify proxy + fetch). */
export function normalizeBackendUrl(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return '';
  let url = raw.trim().replace(/\/$/, '');
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url;
}

export function isNetlifyHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.endsWith('netlify.app');
}

/** Backend URL from Vite env (embedded at build time on Netlify). */
export function getConfiguredBackendUrl(): string {
  return normalizeBackendUrl(
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL
      : '',
  );
}

/** Integrated dev (Express+Vite on :4000) or Netlify /api proxy when no backend URL is known. */
export function shouldUseSameOriginApi(): boolean {
  if (typeof window === 'undefined') return false;

  const { port, protocol } = window.location;
  const effectivePort = port || (protocol === 'https:' ? '443' : '80');
  if (effectivePort === '4000') return true;

  const envUrl = getConfiguredBackendUrl();
  if (envUrl) {
    try {
      if (new URL(envUrl).origin === window.location.origin) return true;
    } catch {
      // ignore invalid env URL
    }
    // Netlify + known backend: call Railway/Render directly (CORS allowed, proxy is flaky)
    if (isNetlifyHost()) return false;
  }

  // Netlify without VITE_API_URL — fall back to same-origin /api proxy
  if (isNetlifyHost()) return true;

  return false;
}

/** Socket/API via Netlify same-origin proxy when on netlify.app (avoids CORS). */
export function getSocketBaseUrl(apiBase: string): string {
  if (isNetlifyHost()) {
    return window.location.origin;
  }
  return apiBase || window.location.origin;
}

/**
 * Netlify edge redirects proxy HTTP only — not WebSocket upgrades.
 * Use long-polling on Netlify; WebSocket works locally and on same-host deploys.
 */
export function getSocketClientOptions(apiBase: string) {
  const url = getSocketBaseUrl(apiBase);
  const onNetlify = isNetlifyHost();

  return {
    url,
    transports: onNetlify ? ['polling'] as ('polling' | 'websocket')[] : ['polling', 'websocket'],
    upgrade: !onNetlify,
    secure: url.startsWith('https'),
    rejectUnauthorized: false,
  };
}
