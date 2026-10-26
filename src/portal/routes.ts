/** Public portal and local development workspace must never share an entry route. */
export const clientPortalPath='/area-clienti';
export const localClientPreviewPath='/gestionale/anteprima-cliente';
export function localClientPreviewUrl(clientId:string,view='dashboard'){
 const params=new URLSearchParams({tab:view,client:clientId});
 return localClientPreviewPath+'?'+params.toString();
}
