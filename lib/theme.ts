import { StyleSheet } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export const colors = {
  emerald: {
    50: '#ecfdf5',
    100: '#d1fae5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981',
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b',
  950: '#022c22',
  main: '#10b981',
    dark: '#047857',
  light: '#6ee7b7',
  bg: '#ecfdf5',
  text: '#065f46',
  border: '#a7f3d0',
  accent: '#34d399',
  surface: '#f0fdf4',
  danger: '#dc2626',
    },
  orange: {
    50: '#fff7ed',
    100: '#ffedd5',
        200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
    main: '#f97316',
    light: '#fed7aa',
    accent: '#fb923c',
  },
  red: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
    main: '#ef4444',
    light: '#fecaca',
  },
  white: {
    main: '#ffffff',
    surface: '#f8fafc',
    card: '#ffffff',
    border: '#e2e8f0',
    text: '#1e293b',
    subtext: '#64748b',
    muted: '#94a3b8',
    input: '#f1f5f9',
    divider: '#e2e8f0',
  },
  dark: {
    main: '#0f172a',
    surface: '#1e293b',
    card: '#334155',
    border: '#475569',
    text: '#f1f5f9',
    subtext: '#cbd5e1',
    muted: '#94a3b8',
    input: '#1e293b',
    divider: '#334155',
  },
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

export function getTheme(mode: ThemeMode) {
  const isDark = mode === 'dark';
  const neutral = isDark ? colors.dark : colors.white;
  return {
    mode,
    isDark,
    primary: colors.emerald,
    secondary: colors.orange,
    accent: colors.red,
    background: isDark ? '#0f172a' : '#f8fafc',
    surface: neutral.surface,
    card: neutral.card,
    border: neutral.border,
    text: neutral.text,
    subtext: neutral.subtext,
    muted: neutral.muted,
    input: neutral.input,
    divider: neutral.divider,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
    info: colors.info,
  };
}

export type Theme = ReturnType<typeof getTheme>;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  heading: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
  },
  subheading: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 26,
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  small: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
};

export function formatFCFA(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(Math.round(amount)) + ' FCFA';
}

export function formatDate(date: string | null): string {
  if (!date) return 'Non définie';
  const d = new Date(date);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export function formatDateTime(date: string | null): string {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(date: string): string {
  const now = new Date();
  const d = new Date(date);
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return 'À l\'instant';
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)} j`;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export const categoryLabels: Record<string, string> = {
  famille: 'Famille',
  amis: 'Amis',
  commerce: 'Commerce',
  association: 'Association',
  entreprise: 'Entreprise',
  quartier: 'Quartier',
  autre: 'Autre',
};

export const categoryIcons: Record<string, string> = {
  famille: 'Users',
  amis: 'Heart',
  commerce: 'Store',
  association: 'Building2',
  entreprise: 'Briefcase',
  quartier: 'Home',
  autre: 'Circle',
};

export const frequencyLabels: Record<string, string> = {
  journaliere: 'Journalière',
  hebdomadaire: 'Hebdomadaire',
  mensuelle: 'Mensuelle',
};

export const distributionLabels: Record<string, string> = {
  rotation: 'Rotation',
  tirage: 'Tirage au sort',
  priorite: 'Priorité',
  manuelle: 'Manuelle',
  automatique: 'Automatique',
};

export const paymentMethodLabels: Record<string, string> = {
  orange_money: 'Orange Money',
  moov_money: 'Moov Money',
  carte: 'Carte bancaire',
  manuel: 'Paiement manuel',
};

export const statusLabels: Record<string, string> = {
  active: 'Active',
  suspended: 'Suspendue',
  archived: 'Archivée',
  completed: 'Terminée',
  pending: 'En attente',
  paid: 'Payé',
  late: 'En retard',
  validated: 'Validé',
  rejected: 'Rejeté',
};

export const languages = [
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'moore', label: 'Mooré', flag: '🇧🇫' },
  { code: 'dioula', label: 'Dioula', flag: '🇧🇫' },
  { code: 'fulfulde', label: 'Fulfuldé', flag: '🇧🇫' },
];
