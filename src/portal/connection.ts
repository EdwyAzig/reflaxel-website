import type { Session, SupabaseClient } from '@supabase/supabase-js';

export interface PortalIdentity {userId:string;clientId:string;email:string;role:'client'|'studio'}
export interface PortalSession {
 identity: PortalIdentity;
 expiresAt: number;
 clientName: string;
 projectName: string;
 projectUpdate: string;
}
export interface PortalAuthAdapter {
 getSession():Promise<PortalSession|null>;
 signInWithPassword(credentials:{email:string;password:string}):Promise<PortalSession>;
 signOut():Promise<void>;
 requestPasswordReset(email:string,redirectTo?:string):Promise<void>;
 updatePassword(password:string):Promise<void>;
}
const env=import.meta.env??{};
const endpoint=env.VITE_PORTAL_SUPABASE_URL?.trim()??'';
const key=env.VITE_PORTAL_SUPABASE_PUBLISHABLE_KEY?.trim()??'';
const publicKey=()=>{
 if (/^sb_publishable_[\w-]+$/.test(key)) return true;
 try { return JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'; }
 catch { return false; }
};
export const portalAvailability={
 canSignIn:/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(endpoint)&&publicKey(),
 label:'Accesso su invito',
 message:'Stiamo preparando gli accessi personali. Se sei già cliente e hai bisogno di un aggiornamento, scrivici: ti aiutiamo noi.',
} as const;
export class PortalNotConnectedError extends Error {
 constructor(){super('Gli accessi personali non sono ancora attivi.');this.name='PortalNotConnectedError';}
}
let client: Promise<SupabaseClient> | undefined;
async function getClient(){
 if(!portalAvailability.canSignIn) throw new PortalNotConnectedError();
 client??=import('@supabase/supabase-js').then(({createClient})=>createClient(endpoint,key,{
  auth:{storageKey:'reflaxel-client-portal',detectSessionInUrl:true,flowType:'implicit'},
 }));
 return client;
}
async function readMembership(api:SupabaseClient, session:Session){
 const {data,error}=await api.from('reflaxel_client_portal')
  .select('client_id,client_name,project_name,project_update')
  .eq('user_id',session.user.id).maybeSingle();
 if(error) throw error;
 if(!data) return null;
 return {
  identity:{userId:session.user.id,clientId:data.client_id,email:session.user.email??'',role:'client' as const},
  expiresAt:(session.expires_at??0)*1000,
  clientName:data.client_name,projectName:data.project_name,projectUpdate:data.project_update,
 };
}

export const portalAuth:PortalAuthAdapter={
 async getSession(){
  if(!portalAvailability.canSignIn) return null;
  const api=await getClient(), {data,error}=await api.auth.getSession();
  if(error) throw error;
  return data.session?readMembership(api,data.session):null;
 },
 async signInWithPassword({email,password}){
  const api=await getClient();
  const {data,error}=await api.auth.signInWithPassword({email,password});
  if(error) throw error;
  const membership=await readMembership(api,data.session);
  if(membership) return membership;
  await api.auth.signOut({scope:'local'});
  throw new Error('Membership required');
 },
 async signOut(){
  if(portalAvailability.canSignIn){
   const {error}=await (await getClient()).auth.signOut({scope:'local'});
   if(error) throw error;
  }
 },
 async requestPasswordReset(email,redirectTo){
  const {error}=await (await getClient()).auth.resetPasswordForEmail(email,{redirectTo});
  if(error) throw error;
 },
 async updatePassword(password){
  const {error}=await (await getClient()).auth.updateUser({password});
  if(error) throw error;
 },
};
