export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  role: string;
  clientId?: string;
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Amministratore',
  OFFICE: 'Ufficio',
  WORKER: 'Magazziniere / Venditore',
  TECH: 'Tecnico',
  CUSTOMER: 'Cliente showroom',
};
