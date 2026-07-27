import type { RoleInfo } from './types';

export const roles: RoleInfo[] = [
  {
    id: 'office',
    name: 'Office',
    label: 'Ufficio',
    description: 'Vendite, clienti, ordini, documenti, fornitori, e-mail e logistica.',
    modules: ['Dashboard', 'Ordini', 'Clienti', 'Fornitori', 'E-mail', 'Logistica', 'Documenti', 'Catalogo (beta)'],
  },
  {
    id: 'worker',
    name: 'Worker',
    label: 'Magazziniere',
    description: 'Magazzino, scanner, pallet, preparazione ordini e consegne.',
    modules: ['Dashboard operativa', 'Ordini da preparare', 'Scanner QR', 'Pallet', 'Logistica', 'Mappa (roadmap)'],
  },
  {
    id: 'customer',
    name: 'Customer',
    label: 'Cliente showroom',
    description: 'Portale catalogo riservato — in sviluppo, non ancora attivo.',
    modules: ['Showroom (roadmap)', 'Collezioni', 'Prodotti', 'Schede tecniche', 'Richiesta preventivo'],
  },
  {
    id: 'admin',
    name: 'Admin',
    label: 'Amministratore',
    description: 'Configurazione, team, ruoli, integrazioni e feature flag.',
    modules: ['Impostazioni', 'Team e ruoli', 'Integrazioni', 'Feature flag', 'Profilo aziendale', 'Backup'],
  },
];
