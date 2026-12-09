export const rebitesTenantDomain = 'bites.reflaxel.com';
export const rebitesManagementUrl = 'https://' + rebitesTenantDomain;
export const rebitesPublicDemoUrl = rebitesManagementUrl + '/demo';
export function rebitesDemoPath(token?:string|null,collaboration=false){
  const query=new URLSearchParams();
  if(token&&/^[a-f0-9]{64}$/.test(token))query.set('invito',token);
  if(collaboration)query.set('area','collabora');
  return '/rebites/demo'+(query.size?'?'+query.toString():'');
}
export function rebitesDemoUrl(configured: string | undefined, development = false) {
  if (!configured?.trim()) return rebitesPublicDemoUrl;
  try {
    const url = new URL(configured);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== 'https:' && !(development && local && url.protocol === 'http:'))) return null;
    if (url.pathname === '/') url.pathname = '/demo';
    if (url.pathname !== '/demo' || url.search || url.hash) return null;
    return url.hostname==='rebites.netlify.app'?rebitesPublicDemoUrl:url.href;
  } catch { return null; }
}
