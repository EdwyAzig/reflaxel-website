import React from 'react';
import { Layers } from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import type { OrganizationFeatures } from '../../types/organizationSettings';
import { SettingsSection } from './SettingsSection';
import { SettingsRow, SettingsToggle } from './SettingsToggle';

const FEATURE_META: { key: keyof OrganizationFeatures; title: string; description: string }[] = [
  {
    key: 'showroomPublic',
    title: 'Showroom pubblico',
    description: 'Catalogo clienti accessibile via API pubblica.',
  },
  {
    key: 'emailInbox',
    title: 'Inbox email',
    description: 'Modulo email IMAP/SMTP e task collegati.',
  },
  {
    key: 'geminiAi',
    title: 'Assistente AI (Gemini) — premium',
    description: 'Fallback AI per documenti difficili e parsing cataloghi. Disattivo = solo OCR/regole.',
  },
  {
    key: 'purchasing',
    title: 'Acquisti fornitori',
    description: 'Richieste d\'ordine e invio email ai fornitori.',
  },
  {
    key: 'supplierInvoices',
    title: 'Scadenze fornitori',
    description: 'Gestione fatture passive e scadenziario.',
  },
  {
    key: 'mobileWarehouse',
    title: 'Magazzino mobile',
    description: 'Flussi ordini e logistica ottimizzati per smartphone.',
  },
];

export const FeaturesSettings: React.FC = () => {
  const { features, updateFeatures } = useOrganization();

  return (
    <SettingsSection
      title="Moduli attivi"
      icon={<Layers size={18} className="text-violet-500" />}
      description="Attiva o disattiva sezioni dell'app senza ridistribuire il software."
    >
      {FEATURE_META.map(({ key, title, description }) => (
        <SettingsRow key={key} title={title} description={description}>
          <SettingsToggle
            enabled={features[key]}
            onChange={async (v) => {
              await updateFeatures({ [key]: v });
            }}
          />
        </SettingsRow>
      ))}
    </SettingsSection>
  );
};
