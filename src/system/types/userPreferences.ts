export type ThemeMode = 'light' | 'dark' | 'midnight' | 'warm' | 'system';
export type AccentColor = 'blue' | 'indigo' | 'teal' | 'emerald' | 'amber';

export interface UserPreferences {
  theme: ThemeMode;
  accent: AccentColor;
  productGrouping: boolean;
  inventorySimilarSizeSearch: boolean;
  autoRefresh: boolean;
  markupOverride: number | null;
  vatOverride: number | null;
  sqmToleranceOverride: number | null;
  mlToleranceOverride: number | null;
  emailSignature: string;
  updatedAt?: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  accent: 'blue',
  productGrouping: false,
  inventorySimilarSizeSearch: false,
  autoRefresh: false,
  markupOverride: null,
  vatOverride: null,
  sqmToleranceOverride: null,
  mlToleranceOverride: null,
  emailSignature: '',
};

export type UserPreferencesUpdate = Partial<UserPreferences>;

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
