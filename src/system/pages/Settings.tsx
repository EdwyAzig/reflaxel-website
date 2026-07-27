import React, { useCallback, useMemo, useState } from 'react';

import {

  User,

  Palette,

  Sliders,

  Euro,

  Building2,

  Cog,

  Plug,

  Layers,

  Users,

} from 'lucide-react';

import { AuthUser, ROLE_LABELS } from '../components/auth';

import { usePreferences } from '../contexts/PreferencesContext';

import { useOrganization } from '../contexts/OrganizationContext';

import { SettingsShell, SettingsTabItem } from '../components/settings/SettingsShell';

import { AccountSettings } from '../components/settings/AccountSettings';

import { AppearanceSettings } from '../components/settings/AppearanceSettings';

import { AppBehaviorSettings } from '../components/settings/AppBehaviorSettings';

import { CommercialSettings } from '../components/settings/CommercialSettings';

import { OrganizationProfileSettings } from '../components/settings/OrganizationProfileSettings';

import { OrganizationCommercialSettings } from '../components/settings/OrganizationCommercialSettings';

import { OrganizationOperationsSettings } from '../components/settings/OrganizationOperationsSettings';

import { IntegrationsSettings } from '../components/settings/IntegrationsSettings';

import { FeaturesSettings } from '../components/settings/FeaturesSettings';

import { TeamSettings } from '../components/settings/TeamSettings';



type SettingsTab =

  | 'account'

  | 'appearance'

  | 'app'

  | 'commercial'

  | 'org-profile'

  | 'org-commercial'

  | 'org-operations'

  | 'integrations'

  | 'features'

  | 'team';



interface SettingsProps {

  currentUser: AuthUser;

  onUserUpdate: (user: AuthUser) => void;

  onSettingsChange?: () => void;

  onToast?: (message: string, type: 'success' | 'error') => void;

}



interface TabDef extends SettingsTabItem {

  id: SettingsTab;

  adminOnly?: boolean;

  alsoForViewers?: boolean;

  hideForWorker?: boolean;

}



const ALL_TABS: TabDef[] = [

  { id: 'account', label: 'Account', icon: <User size={18} />, group: 'personal' },

  { id: 'appearance', label: 'Aspetto', icon: <Palette size={18} />, group: 'personal' },

  { id: 'app', label: 'Comportamento', icon: <Sliders size={18} />, group: 'personal' },

  { id: 'commercial', label: 'Commerciale', icon: <Euro size={18} />, group: 'personal', hideForWorker: true },

  { id: 'org-profile', label: 'Azienda', icon: <Building2 size={18} />, group: 'workspace', adminOnly: true, alsoForViewers: true },

  { id: 'org-commercial', label: 'Prezzi', icon: <Euro size={18} />, group: 'workspace', adminOnly: true },

  { id: 'org-operations', label: 'Operativo', icon: <Cog size={18} />, group: 'workspace', adminOnly: true },

  { id: 'integrations', label: 'Integrazioni', icon: <Plug size={18} />, group: 'workspace', adminOnly: true },

  { id: 'features', label: 'Moduli', icon: <Layers size={18} />, group: 'workspace', adminOnly: true },

  { id: 'team', label: 'Team', icon: <Users size={18} />, group: 'workspace', adminOnly: true },

];



export const Settings: React.FC<SettingsProps> = ({

  currentUser,

  onUserUpdate,

  onSettingsChange,

  onToast,

}) => {

  const { loading: prefsLoading, saving: prefsSaving, error: prefsError } = usePreferences();

  const {

    loading: orgLoading,

    saving: orgSaving,

    error: orgError,

    canManageSettings,

    canViewOrganization,

  } = useOrganization();

  const [activeTab, setActiveTab] = useState<SettingsTab>('account');



  const visibleTabs = useMemo(

    () =>

      ALL_TABS.filter((t) => {

        if (t.adminOnly && !canManageSettings) {

          if (t.alsoForViewers && canViewOrganization) return true;

          return false;

        }

        if (t.hideForWorker && currentUser.role === 'WORKER') return false;

        return true;

      }),

    [canManageSettings, canViewOrganization, currentUser.role]

  );



  const notify = useCallback(

    (message: string, type: 'success' | 'error') => {

      onToast?.(message, type);

    },

    [onToast]

  );



  const loading = prefsLoading || orgLoading;

  const saving = prefsSaving || orgSaving;

  const error = prefsError || orgError;



  const renderTab = () => {

    switch (activeTab) {

      case 'account':

        return (

          <AccountSettings

            currentUser={currentUser}

            onUserUpdate={(u) => {

              onUserUpdate(u);

              onSettingsChange?.();

            }}

            onError={(m) => notify(m, 'error')}

            onSuccess={(m) => notify(m, 'success')}

          />

        );

      case 'appearance':

        return <AppearanceSettings />;

      case 'app':

        return <AppBehaviorSettings userRole={currentUser.role} />;

      case 'commercial':

        return <CommercialSettings />;

      case 'org-profile':

        return <OrganizationProfileSettings readOnly={!canManageSettings} />;

      case 'org-commercial':

        return <OrganizationCommercialSettings />;

      case 'org-operations':

        return <OrganizationOperationsSettings />;

      case 'integrations':

        return <IntegrationsSettings />;

      case 'features':

        return <FeaturesSettings />;

      case 'team':

        return (

          <TeamSettings

            currentUser={currentUser}

            onError={(m) => notify(m, 'error')}

            onSuccess={(m) => notify(m, 'success')}

          />

        );

      default:

        return null;

    }

  };



  return (

    <SettingsShell

      tabs={visibleTabs}

      activeTab={activeTab}

      onTabChange={(id) => setActiveTab(id as SettingsTab)}

      loading={loading}

      saving={saving}

      error={error}

      userName={currentUser.name}

      userRole={ROLE_LABELS[currentUser.role] || currentUser.role}

    >

      <div className="settings-stack">{renderTab()}</div>

    </SettingsShell>

  );

};


