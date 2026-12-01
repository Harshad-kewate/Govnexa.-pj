export type SectionId =
  | 'dashboard'
  | 'grievances'
  | 'analysis'
  | 'map'
  | 'prediction'
  | 'recommendations'
  | 'interventions'
  | 'impact'
  | 'reports'
  | 'dataImport'
  | 'notifications'
  | 'settings';

export interface SectionTheme {
  id: SectionId;
  primary: string;
  secondary: string;
  softBg: string;
  softBorder: string;
  textAccent: string;
  badgeText: string;
  ringClass: string;
}

const makeTheme = (id: SectionId, badgeText: string, primary = '#FFD92F', secondary = '#E9542F'): SectionTheme => ({
  id,
  primary,
  secondary,
  softBg: '#FFF3D6',
  softBorder: '#222222',
  textAccent: '#171717',
  badgeText,
  ringClass: 'focus:ring-[#FFD92F]',
});

export const SECTION_THEMES: Record<SectionId, SectionTheme> = {
  dashboard: makeTheme('dashboard', 'Command Center'),
  grievances: makeTheme('grievances', 'Citizen Registry'),
  analysis: makeTheme('analysis', 'AI Pattern Engine'),
  map: makeTheme('map', 'Spatial Intelligence'),
  prediction: makeTheme('prediction', '30-Day Risk Forecast', '#E9542F', '#FFD92F'),
  recommendations: makeTheme('recommendations', 'Preventive Action Plans'),
  interventions: makeTheme('interventions', 'Field Operations'),
  impact: makeTheme('impact', 'Impact Verification'),
  reports: makeTheme('reports', 'Executive Audits'),
  dataImport: makeTheme('dataImport', 'Ingestion Pipeline'),
  notifications: makeTheme('notifications', 'Alert Center', '#E9542F', '#FFD92F'),
  settings: makeTheme('settings', 'Account & Preferences'),
};
