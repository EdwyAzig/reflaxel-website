export type IntegrationCategory = 'fiscal' | 'communication' | 'operations' | 'export' | 'infrastructure';

export interface Integration {
  id: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  status: 'available' | 'planned';
}

export const integrationCategoryLabels: Record<IntegrationCategory, string> = {
  fiscal: 'Fiscale',
  communication: 'Comunicazioni',
  operations: 'Operativo',
  export: 'Export',
  infrastructure: 'Infrastruttura',
};

export const integrations: readonly Integration[] = [
  {
    id: 'sdi',
    name: 'Fatturazione elettronica / SdI',
    description: 'XML conforme per invio al Sistema di Interscambio.',
    category: 'fiscal',
    status: 'available',
  },
  {
    id: 'aruba',
    name: 'Aruba Fatturazione',
    description: 'Integrazione con provider fatturazione elettronica.',
    category: 'fiscal',
    status: 'available',
  },
  {
    id: 'pec',
    name: 'PEC e email fornitori',
    description: 'Centro email con allegati DDT e documenti collegati.',
    category: 'communication',
    status: 'available',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    description: 'Messaggi precompilati con dati ordine e consegna.',
    category: 'communication',
    status: 'available',
  },
  {
    id: 'qr',
    name: 'QR e pallet',
    description: 'Etichette, scanner e tracciabilità fisica in magazzino.',
    category: 'operations',
    status: 'available',
  },
  {
    id: 'phomemo',
    name: 'Stampa termica BLE',
    description: 'Etichette Phomemo via Bluetooth.',
    category: 'operations',
    status: 'available',
  },
  {
    id: 'pdf',
    name: 'PDF e documenti',
    description: 'DDT, fatture, dichiarazioni e report stampabili.',
    category: 'export',
    status: 'available',
  },
  {
    id: 'excel',
    name: 'Excel / CSV',
    description: 'Export listini, inventario e report operativi.',
    category: 'export',
    status: 'available',
  },
  {
    id: 'supabase',
    name: 'Cloud PostgreSQL',
    description: 'Database gestito, backup e scalabilità.',
    category: 'infrastructure',
    status: 'available',
  },
] as const;
