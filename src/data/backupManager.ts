import {
  AfternoonScheduleMode,
  DefaultRowTemplate,
  getExportFontSize,
  getTableStyleById,
  UserSettingsBackup,
} from '../types/planilla';
import { sortAlpha, sortHours } from '../utils/sorter';
import { DEFAULT_GROUP_NAME, DEFAULT_HOURS } from './preferences';

export const BACKUP_DEFAULT_FILE_NAME = 'salidas_configuracion.json';
const FORMAT_VERSION = 1;
const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB safety limit

const RECOGNIZED_KEYS = [
  'defaultGroupName',
  'defaultStyleId',
  'showTitleBanner',
  'boldBorders',
  'fontSizeId',
  'footerNote',
  'commonHours',
  'commonPlaces',
  'commonLeaders',
  'afternoonScheduleMode',
  'customDefaultRows',
] as const;

function readStringList(obj: Record<string, unknown>, key: string): string[] {
  const rawArr = obj[key];
  if (!Array.isArray(rawArr)) return [];
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of rawArr) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }
  return result;
}

function readDefaultRows(obj: Record<string, unknown>): DefaultRowTemplate[] | null | undefined {
  if (!Object.prototype.hasOwnProperty.call(obj, 'customDefaultRows')) return undefined;
  if (obj.customDefaultRows === null) return null;
  if (!Array.isArray(obj.customDefaultRows)) return undefined;
  const rows: DefaultRowTemplate[] = [];
  for (const entry of obj.customDefaultRows) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as { day?: unknown; time?: unknown };
    const day = typeof item.day === 'string' ? item.day.trim().toUpperCase() : '';
    const time = typeof item.time === 'string' ? item.time.trim() : '';
    if (day || time) {
      rows.push({ day, time });
    }
  }
  return rows.length > 0 ? rows : null;
}

export function serializeBackup(backup: UserSettingsBackup): string {
  return JSON.stringify(
    {
      app: 'Salidas',
      version: FORMAT_VERSION,
      defaultGroupName: backup.defaultGroupName,
      defaultStyleId: backup.defaultStyleId,
      showTitleBanner: backup.showTitleBanner,
      boldBorders: backup.boldBorders,
      fontSizeId: backup.fontSizeId,
      footerNote: backup.footerNote,
      commonHours: backup.commonHours,
      commonPlaces: backup.commonPlaces,
      commonLeaders: backup.commonLeaders,
      afternoonScheduleMode: backup.afternoonScheduleMode ?? 'auto',
      customDefaultRows: backup.customDefaultRows ?? null,
    },
    null,
    2,
  );
}

export function parseBackup(jsonText: string): UserSettingsBackup | null {
  try {
    const trimmed = jsonText.trim().replace(/^\uFEFF/, '');
    if (!trimmed) return null;
    if (new Blob([trimmed]).size > MAX_IMPORT_BYTES) return null;

    const raw = JSON.parse(trimmed) as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;

    const hasRecognized = RECOGNIZED_KEYS.some((key) =>
      Object.prototype.hasOwnProperty.call(obj, key),
    );
    if (!hasRecognized) return null;

    const defaultGroupName =
      typeof obj.defaultGroupName === 'string'
        ? obj.defaultGroupName
        : DEFAULT_GROUP_NAME;

    const rawStyleId =
      typeof obj.defaultStyleId === 'string' ? obj.defaultStyleId : 'classic_blue';
    const safeStyleId = getTableStyleById(rawStyleId).id;

    const showTitleBanner =
      typeof obj.showTitleBanner === 'boolean' ? obj.showTitleBanner : true;

    const boldBorders =
      typeof obj.boldBorders === 'boolean' ? obj.boldBorders : false;

    const rawFontSizeId =
      typeof obj.fontSizeId === 'string' ? obj.fontSizeId : 'normal';
    const safeFontSizeId = getExportFontSize(rawFontSizeId).id;

    const footerNote = typeof obj.footerNote === 'string' ? obj.footerNote : '';

    const parsedHours = readStringList(obj, 'commonHours');
    const safeHours = parsedHours.length > 0 ? sortHours(parsedHours) : [...DEFAULT_HOURS];

    const safePlaces = sortAlpha(readStringList(obj, 'commonPlaces'));
    const safeLeaders = sortAlpha(readStringList(obj, 'commonLeaders'));

    const rawMode = obj.afternoonScheduleMode;
    const afternoonScheduleMode: AfternoonScheduleMode | undefined =
      rawMode === 'auto' || rawMode === '16:00' || rawMode === '17:30'
        ? rawMode
        : undefined;

    const customDefaultRows = readDefaultRows(obj);

    return {
      defaultGroupName,
      defaultStyleId: safeStyleId,
      showTitleBanner,
      boldBorders,
      fontSizeId: safeFontSizeId,
      footerNote,
      commonHours: safeHours,
      commonPlaces: safePlaces,
      commonLeaders: safeLeaders,
      afternoonScheduleMode,
      customDefaultRows,
    };
  } catch {
    return null;
  }
}

export function downloadBackupFile(json: string): boolean {
  try {
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = BACKUP_DEFAULT_FILE_NAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function readBackupFile(file: File): Promise<string | null> {
  if (file.size > MAX_IMPORT_BYTES) return null;
  try {
    return await file.text();
  } catch {
    return null;
  }
}
