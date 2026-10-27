// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export type IntegrationCategory = 'fiscal' | 'communication' | 'operations' | 'export' | 'infrastructure';

export interface Integration {
  id: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  status: 'available' | 'planned';
}

export const integrationCategoryLabels: Record<IntegrationCategory, string> = {
  fiscal: tr("Fiscale"),
  communication: tr("Comunicazioni"),
  operations: tr("Operativo"),
  export: tr("Export"),
  infrastructure: tr("Infrastruttura"),
};

export const integrations: readonly Integration[] = [
  {
    id: 'sdi',
    name: tr("Fatturazione elettronica / SdI"),
    description: tr("XML conforme per invio al Sistema di Interscambio."),
    category: 'fiscal',
    status: 'available',
  },
  {
    id: 'aruba',
    name: tr("Aruba Fatturazione"),
    description: tr("Integrazione con provider fatturazione elettronica."),
    category: 'fiscal',
    status: 'available',
  },
  {
    id: 'pec',
    name: tr("PEC e email fornitori"),
    description: tr("Centro email con allegati DDT e documenti collegati."),
    category: 'communication',
    status: 'available',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    description: tr("Messaggi precompilati con dati ordine e consegna."),
    category: 'communication',
    status: 'available',
  },
  {
    id: 'qr',
    name: tr("QR e pallet"),
    description: tr("Etichette, scanner e tracciabilità fisica in magazzino."),
    category: 'operations',
    status: 'available',
  },
  {
    id: 'phomemo',
    name: tr("Stampa termica BLE"),
    description: tr("Etichette Phomemo via Bluetooth."),
    category: 'operations',
    status: 'available',
  },
  {
    id: 'pdf',
    name: tr("PDF e documenti"),
    description: tr("DDT, fatture, dichiarazioni e report stampabili."),
    category: 'export',
    status: 'available',
  },
  {
    id: 'excel',
    name: tr("Excel / CSV"),
    description: tr("Export listini, inventario e report operativi."),
    category: 'export',
    status: 'available',
  },
  {
    id: 'supabase',
    name: tr("Cloud PostgreSQL"),
    description: tr("Database gestito, backup e scalabilità."),
    category: 'infrastructure',
    status: 'available',
  },
] as const;
