// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { RoleInfo } from './types';

export const roles: RoleInfo[] = [
  {
    id: 'office',
    name: tr("Office"),
    label: tr("Ufficio"),
    description: tr("Vendite, clienti, ordini, documenti, fornitori, e-mail e logistica."),
    modules: [tr("Dashboard"), tr("Ordini"), tr("Clienti"), tr("Fornitori"), tr("E-mail"), tr("Logistica"), tr("Documenti"), tr("Catalogo (beta)")],
  },
  {
    id: 'worker',
    name: tr("Worker"),
    label: tr("Magazziniere"),
    description: tr("Magazzino, scanner, pallet, preparazione ordini e consegne."),
    modules: [tr("Dashboard operativa"), tr("Ordini da preparare"), tr("Scanner QR"), tr("Pallet"), tr("Logistica"), tr("Mappa (roadmap)")],
  },
  {
    id: 'customer',
    name: tr("Customer"),
    label: tr("Cliente showroom"),
    description: tr("Portale catalogo riservato — in sviluppo, non ancora attivo."),
    modules: [tr("Showroom (roadmap)"), tr("Collezioni"), tr("Prodotti"), tr("Schede tecniche"), tr("Richiesta preventivo")],
  },
  {
    id: 'admin',
    name: tr("Admin"),
    label: tr("Amministratore"),
    description: tr("Configurazione, team, ruoli, integrazioni e feature flag."),
    modules: [tr("Impostazioni"), tr("Team e ruoli"), tr("Integrazioni"), tr("Feature flag"), tr("Profilo aziendale"), tr("Backup")],
  },
];
