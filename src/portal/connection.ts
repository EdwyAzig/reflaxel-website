/** Contract for the future Supabase adapter. No credentials or local mock sessions. */
export interface PortalIdentity {userId:string;clientId:string;email:string;role:'client'|'studio'}
export interface PortalSession {identity:PortalIdentity;expiresAt:number}
export interface PortalAuthAdapter {
 getSession():Promise<PortalSession|null>;
 signInWithPassword(credentials:{email:string;password:string}):Promise<PortalSession>;
 signOut():Promise<void>;
 requestPasswordReset(email:string):Promise<void>;
}
export const portalAvailability={
 canSignIn:false,
 label:'Accessi in preparazione',
 message:'Stiamo preparando gli accessi personali. Se sei già cliente e hai bisogno di un aggiornamento, scrivici: ti aiutiamo noi.',
} as const;
export class PortalNotConnectedError extends Error {
 constructor(){super('Gli accessi personali non sono ancora attivi.');this.name='PortalNotConnectedError';}
}
/** Fail closed until auth, client membership and the remote data adapter are connected. */
export const portalAuth:PortalAuthAdapter={
 async getSession(){return null;},
 async signInWithPassword(){throw new PortalNotConnectedError();},
 async signOut(){},
 async requestPasswordReset(){throw new PortalNotConnectedError();},
};
