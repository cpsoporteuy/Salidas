import {
  AfternoonScheduleMode,
  DefaultRowTemplate,
  EXPORT_FONT_SIZES,
  ExportFontSizeId,
  PLANILLA_TABLE_STYLES,
} from '../types/planilla';
import { sortHours } from '../utils/sorter';

const STORAGE_KEY = 'salidas_settings_v1';

export const DEFAULT_GROUP_NAME = 'GRUPO 2:';
export const DEFAULT_STYLE_ID = 'classic_blue';
export const DEFAULT_HOURS: string[] = [
  '9:00',
  '9:30',
  '10:00',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
];

export interface StoredSettings {
  commonHours: string[];
  commonPlaces: string[];
  commonLeaders: string[];
  defaultGroupName: string;
  defaultStyleId: string;
  defaultShowTitleBanner: boolean;
  boldBorders: boolean;
  fontSizeId: ExportFontSizeId;
  footerNote: string;
  afternoonScheduleMode: AfternoonScheduleMode;
  customDefaultRows: DefaultRowTemplate[] | null;
}

const DEFAULT_SETTINGS: StoredSettings = {
  commonHours: [...DEFAULT_HOURS],
  commonPlaces: [],
  commonLeaders: [],
  defaultGroupName: DEFAULT_GROUP_NAME,
  defaultStyleId: DEFAULT_STYLE_ID,
  defaultShowTitleBanner: true,
  boldBorders: false,
  fontSizeId: 'normal',
  footerNote: '',
  afternoonScheduleMode: 'auto',
  customDefaultRows: null,
};

function isValidAfternoonMode(value: unknown): value is AfternoonScheduleMode {
  return value === 'auto' || value === '16:00' || value === '17:30';
}

function sanitizeDefaultRows(raw: unknown): DefaultRowTemplate[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: DefaultRowTemplate[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as { day?: unknown; time?: unknown };
    const day = typeof obj.day === 'string' ? obj.day.trim().toUpperCase() : '';
    const time = typeof obj.time === 'string' ? obj.time.trim() : '';
    if (day || time) {
      cleaned.push({ day, time });
    }
  }
  return cleaned.length > 0 ? cleaned : null;
}

function dedupeClean(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }
  return result;
}

function readAll(): StoredSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, commonHours: [...DEFAULT_HOURS] };
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    const validStyle = PLANILLA_TABLE_STYLES.some((s) => s.id === parsed.defaultStyleId)
      ? (parsed.defaultStyleId as string)
      : DEFAULT_STYLE_ID;
    const validFont = EXPORT_FONT_SIZES.some((f) => f.id === parsed.fontSizeId)
      ? (parsed.fontSizeId as ExportFontSizeId)
      : 'normal';
    const hours =
      Array.isArray(parsed.commonHours) && parsed.commonHours.length > 0
        ? sortHours(dedupeClean(parsed.commonHours))
        : [...DEFAULT_HOURS];

    return {
      commonHours: hours.length > 0 ? hours : [...DEFAULT_HOURS],
      commonPlaces: Array.isArray(parsed.commonPlaces) ? dedupeClean(parsed.commonPlaces) : [],
      commonLeaders: Array.isArray(parsed.commonLeaders) ? dedupeClean(parsed.commonLeaders) : [],
      defaultGroupName:
        typeof parsed.defaultGroupName === 'string'
          ? parsed.defaultGroupName
          : DEFAULT_GROUP_NAME,
      defaultStyleId: validStyle,
      defaultShowTitleBanner:
        typeof parsed.defaultShowTitleBanner === 'boolean'
          ? parsed.defaultShowTitleBanner
          : true,
      boldBorders: typeof parsed.boldBorders === 'boolean' ? parsed.boldBorders : false,
      fontSizeId: validFont,
      footerNote: typeof parsed.footerNote === 'string' ? parsed.footerNote : '',
      afternoonScheduleMode: isValidAfternoonMode(parsed.afternoonScheduleMode)
        ? parsed.afternoonScheduleMode
        : 'auto',
      customDefaultRows: sanitizeDefaultRows(parsed.customDefaultRows),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, commonHours: [...DEFAULT_HOURS] };
  }
}

function writeAll(next: StoredSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const preferences = {
  loadAll(): StoredSettings {
    return readAll();
  },
  saveHours(hours: string[]): void {
    const cur = readAll();
    writeAll({ ...cur, commonHours: dedupeClean(hours) });
  },
  resetHours(): { hours: string[]; afternoonScheduleMode: AfternoonScheduleMode } {
    const cur = readAll();
    writeAll({ ...cur, commonHours: [...DEFAULT_HOURS], afternoonScheduleMode: 'auto' });
    return { hours: [...DEFAULT_HOURS], afternoonScheduleMode: 'auto' };
  },
  saveAfternoonScheduleMode(mode: AfternoonScheduleMode): void {
    const cur = readAll();
    writeAll({ ...cur, afternoonScheduleMode: mode });
  },
  saveCustomDefaultRows(rows: DefaultRowTemplate[]): DefaultRowTemplate[] | null {
    const sanitized = sanitizeDefaultRows(rows);
    const cur = readAll();
    writeAll({ ...cur, customDefaultRows: sanitized });
    return sanitized;
  },
  clearCustomDefaultRows(): void {
    const cur = readAll();
    writeAll({ ...cur, customDefaultRows: null });
  },
  savePlaces(places: string[]): void {
    const cur = readAll();
    writeAll({ ...cur, commonPlaces: dedupeClean(places) });
  },
  saveLeaders(leaders: string[]): void {
    const cur = readAll();
    writeAll({ ...cur, commonLeaders: dedupeClean(leaders) });
  },
  saveDefaultGroupName(name: string): void {
    const cur = readAll();
    writeAll({ ...cur, defaultGroupName: name });
  },
  saveDefaultStyleId(styleId: string): void {
    const cur = readAll();
    writeAll({ ...cur, defaultStyleId: styleId });
  },
  saveDefaultShowBanner(show: boolean): void {
    const cur = readAll();
    writeAll({ ...cur, defaultShowTitleBanner: show });
  },
  saveBoldBorders(bold: boolean): void {
    const cur = readAll();
    writeAll({ ...cur, boldBorders: bold });
  },
  saveFontSizeId(fontSizeId: ExportFontSizeId): void {
    const cur = readAll();
    writeAll({ ...cur, fontSizeId });
  },
  saveFooterNote(note: string): void {
    const cur = readAll();
    writeAll({ ...cur, footerNote: note });
  },
  applyBackup(next: {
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
  }): void {
    const cur = readAll();
    writeAll({
      defaultGroupName: next.defaultGroupName,
      defaultStyleId: next.defaultStyleId,
      defaultShowTitleBanner: next.showTitleBanner,
      boldBorders: next.boldBorders,
      fontSizeId: next.fontSizeId,
      footerNote: next.footerNote,
      commonHours: dedupeClean(next.commonHours),
      commonPlaces: dedupeClean(next.commonPlaces),
      commonLeaders: dedupeClean(next.commonLeaders),
      afternoonScheduleMode: isValidAfternoonMode(next.afternoonScheduleMode)
        ? next.afternoonScheduleMode
        : cur.afternoonScheduleMode,
      customDefaultRows:
        next.customDefaultRows === undefined
          ? cur.customDefaultRows
          : sanitizeDefaultRows(next.customDefaultRows),
    });
  },
};
