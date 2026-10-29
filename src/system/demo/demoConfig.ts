import type { AuthUser } from '../components/auth';

/** Copied CMS runs only as a website demo — no backend, no login. */
export const IS_WEBSITE_DEMO = true;

export const DEMO_USERS: Record<string, AuthUser> = {
  OFFICE: {
    id: 'demo-office',
    name: 'Marco Rossi',
    email: 'demo@reflaxel.com',
    role: 'OFFICE',
  },
  WORKER: {
    id: 'demo-worker',
    name: 'Luca Bianchi',
    email: 'magazzino@reflaxel.com',
    role: 'WORKER',
  },
  ADMIN: {
    id: 'demo-admin',
    name: 'Admin Demo',
    email: 'admin@reflaxel.com',
    role: 'ADMIN',
  },
};

export const DEFAULT_DEMO_USER = DEMO_USERS.OFFICE;

export const DEMO_CREDENTIALS = {
  email: DEMO_USERS.OFFICE.email!,
  password: 'demo2026',
} as const;

let activeDemoUser: AuthUser = DEFAULT_DEMO_USER;

export function getActiveDemoUser(): AuthUser {
  return activeDemoUser;
}

export function setActiveDemoUser(user: AuthUser) {
  activeDemoUser = user;
}
