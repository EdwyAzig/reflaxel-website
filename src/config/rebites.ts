export const rebitesTenantDomain = 'bites.reflaxel.com';
export function rebitesDemoPath(token?:string|null,collaboration=false){
  const query=new URLSearchParams();
  if(token&&/^[a-f0-9]{64}$/.test(token))query.set('invito',token);
  if(collaboration)query.set('area','collabora');
  return '/rebites/demo'+(query.size?'?'+query.toString():'');
}
const reserved = new Set(['demo', 'gestione', 'accedi', 'api', 'piattaforma', 'commerciale', 'www']);
export function rebitesSlug(value: string) {
  return value.trim().normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '-');
}
export function rebitesLoginUrl(value: string) {
  const slug = rebitesSlug(value);
  if (!/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(slug) || reserved.has(slug)) return null;
  return `https://${slug}.${rebitesTenantDomain}/gestione`;
}
export function rebitesDemoUrl(configured: string | undefined, development = false) {
  if (!configured?.trim()) return development ? 'http://127.0.0.1:5173/demo' : null;
  try {
    const url = new URL(configured);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== 'https:' && !(development && local && url.protocol === 'http:'))) return null;
    if (url.pathname === '/') url.pathname = '/demo';
    if (url.pathname !== '/demo' || url.search || url.hash) return null;
    return url.href;
  } catch { return null; }
}
