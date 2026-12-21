export interface PlanillaEntity {
  id: number;
  groupName: string;
  weekLabel: string;
  styleId: string;
  showTitleBanner: boolean;
  uppercaseDays: boolean;
  updatedAt: number;
}

export interface PlanillaRowEntity {
  id: number;
  planillaId: number;
  sortOrder: number;
  day: string;
  time: string;
  place: string;
  leader: string;
  territory: string;
  enabled?: boolean;
}

export interface PlanillaWithRows {
  planilla: PlanillaEntity;
  rows: PlanillaRowEntity[];
}

export type AppTab = 'editor' | 'preview' | 'saved';

export type RowField = 'day' | 'time' | 'place' | 'leader' | 'territory';

export type ExportFontSizeId = 'compact' | 'normal' | 'large';

export interface ExportFontSizeOption {
  id: ExportFontSizeId;
  multiplier: number;
  label: string;
}

export const EXPORT_FONT_SIZES: readonly ExportFontSizeOption[] = [
  { id: 'compact', multiplier: 0.9, label: 'Compacta' },
  { id: 'normal', multiplier: 1.0, label: 'Normal' },
  { id: 'large', multiplier: 1.14, label: 'Grande' },
] as const;

export function getExportFontSize(id: string): ExportFontSizeOption {
  return EXPORT_FONT_SIZES.find((item) => item.id === id) ?? EXPORT_FONT_SIZES[1];
}

export interface TableStyleConfig {
  id: string;
  label: string;
  bannerColor: string;
  bannerTextColor: string;
  headerBgColor: string;
  headerTextColor: string;
  rowEvenBgColor: string;
  rowOddBgColor: string;
  cellTextColor: string;
  borderColor: string;
}

export const PLANILLA_TABLE_STYLES: readonly TableStyleConfig[] = [
  {
    id: 'classic_blue',
    label: 'Azul',
    bannerColor: '#749BC7',
    bannerTextColor: '#0E1116',
    headerBgColor: '#78A1CC',
    headerTextColor: '#0E1116',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#B8CCE4',
    cellTextColor: '#111827',
    borderColor: '#111827',
  },
  {
    id: 'navy',
    label: 'Marino',
    bannerColor: '#234E7A',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#316293',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#DCE7F3',
    cellTextColor: '#142130',
    borderColor: '#1F3854',
  },
  {
    id: 'orange',
    label: 'Naranja',
    bannerColor: '#D96B27',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#E5803D',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#FDE8D8',
    cellTextColor: '#2D1606',
    borderColor: '#7C360F',
  },
  {
    id: 'amber',
    label: 'Ámbar',
    bannerColor: '#B87A14',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#D19022',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#FCF0D2',
    cellTextColor: '#2B1D05',
    borderColor: '#754E0A',
  },
  {
    id: 'sage',
    label: 'Salvia',
    bannerColor: '#4C7C6B',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#629482',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#DDEDE6',
    cellTextColor: '#132620',
    borderColor: '#2B4C41',
  },
  {
    id: 'emerald',
    label: 'Esmeralda',
    bannerColor: '#1B6B4F',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#288565',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#D6F0E6',
    cellTextColor: '#0A2E21',
    borderColor: '#134D38',
  },
  {
    id: 'teal',
    label: 'Turquesa',
    bannerColor: '#1F6E78',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#2B8A96',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#D8EEF0',
    cellTextColor: '#0D2F34',
    borderColor: '#184D54',
  },
  {
    id: 'burgundy',
    label: 'Borgoña',
    bannerColor: '#7C2D42',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#963F56',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#F3DDE3',
    cellTextColor: '#2C0F17',
    borderColor: '#561D2C',
  },
  {
    id: 'slate',
    label: 'Grafito',
    bannerColor: '#374151',
    bannerTextColor: '#FFFFFF',
    headerBgColor: '#4B5563',
    headerTextColor: '#FFFFFF',
    rowEvenBgColor: '#FFFFFF',
    rowOddBgColor: '#E5E7EB',
    cellTextColor: '#111827',
    borderColor: '#1F2937',
  },
] as const;

export function getTableStyleById(id: string): TableStyleConfig {
  return PLANILLA_TABLE_STYLES.find((s) => s.id === id) ?? PLANILLA_TABLE_STYLES[0];
}

export interface DropdownListsState {
  hours: string[];
  places: string[];
  leaders: string[];
}

export interface ExportPreferencesState {
  defaultGroupName: string;
  boldBorders: boolean;
  fontSize: ExportFontSizeOption;
  footerNote: string;
}

export type AfternoonScheduleMode = 'auto' | '16:00' | '17:30';

export interface DefaultRowTemplate {
  day: string;
  time: string;
}

/**
 * Diciembre (11), enero (0) y febrero (1) inclusive -> 17:30.
 * Marzo (2) a noviembre (10) inclusive -> 16:00.
 */
export function isSummerSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || month === 0 || month === 1;
}

export function resolveAfternoonDefaultTime(
  mode: AfternoonScheduleMode,
  date: Date = new Date(),
): '16:00' | '17:30' {
  if (mode === '16:00' || mode === '17:30') {
    return mode;
  }
  return isSummerSeason(date) ? '17:30' : '16:00';
}

export interface UserSettingsBackup {
  defaultGroupName: string;
  defaultStyleId: string;
  showTitleBanner: boolean;
  boldBorders: boolean;
  fontSizeId: ExportFontSizeId;
  footerNote: string;
  commonHours: string[];
  commonPlaces: string[];
  commonLeaders: string[];
  afternoonScheduleMode?: AfternoonScheduleMode;
  customDefaultRows?: DefaultRowTemplate[] | null;
}

export const TABLE_HEADERS = ['DIA:', 'HORA:', 'LUGAR:', 'ENCARGADO:', 'TERRITORIO:'] as const;
