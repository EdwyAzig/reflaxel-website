import { clientPortalPath } from '@/portal/routes';
/** Public client entrance; the local archive has a separate development route. */
export function getAppUrl():string{
 const raw=import.meta.env.VITE_APP_URL?.trim();
 return raw?raw.replace(/\/$/,''):clientPortalPath;
}
