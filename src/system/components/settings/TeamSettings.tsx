import React from 'react';
import { Shield, Users } from 'lucide-react';
import { AuthUser, ROLE_LABELS } from '../auth';
import { AdminUsersPanel } from './AdminUsersPanel';
import { SettingsSection } from './SettingsSection';

interface TeamSettingsProps {
  currentUser: AuthUser;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

const ROLE_DESCRIPTIONS: Record<string, string> = {
  ADMIN: 'Accesso completo: impostazioni workspace, utenti e integrazioni.',
  OFFICE: 'Ordini, clienti, catalogo e email. Nessuna modifica impostazioni org.',
  TECH: 'Catalogo, pricing e import listini. Lettura profilo azienda.',
  WORKER: 'Ordini, clienti, inventario stock, scanner, bancali e logistica. Dashboard operativa senza fatturato.',
  CUSTOMER: 'Solo vista showroom catalogo con disponibilità magazzino e richiesta preventivo.',
};

export const TeamSettings: React.FC<TeamSettingsProps> = ({
  currentUser,
  onError,
  onSuccess,
}) => (
  <>
    <div className="settings-stack">
    <SettingsSection
      title="Ruoli nel workspace"
      icon={<Users size={18} className="text-slate-500" />}
      description="Panoramica permessi per ruolo."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Object.entries(ROLE_LABELS).map(([role, label]) => (
          <div
            key={role}
            className="settings-tile"
          >
            <p className="settings-tile__title">{label}</p>
            <p className="settings-tile__desc">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
        ))}
      </div>
    </SettingsSection>

    <SettingsSection title="Gestione utenti" icon={<Shield size={18} className="text-blue-500" />}>
      <AdminUsersPanel
        currentUser={currentUser}
        onError={onError}
        onSuccess={onSuccess}
      />
    </SettingsSection>
    </div>
  </>
);
