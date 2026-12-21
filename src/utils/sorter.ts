import { PlanillaRowEntity } from '../types/planilla';

const TIME_REGEX = /(\d{1,2})(?:[:.,](\d{1,2}))?/;
const UNKNOWN_DAY_RANK = 7;
const BLANK_DAY_RANK = 8;
const NO_TIME_MINUTES = 24 * 60 + 1;

function normalize(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function dayRank(rawDay: string): number {
  const clean = normalize(rawDay);
  if (!clean) return BLANK_DAY_RANK;
  if (clean.startsWith('lun')) return 0;
  if (clean.startsWith('mar')) return 1;
  if (clean.startsWith('mie')) return 2;
  if (clean.startsWith('jue')) return 3;
  if (clean.startsWith('vie')) return 4;
  if (clean.startsWith('sab')) return 5;
  if (clean.startsWith('dom')) return 6;
  return UNKNOWN_DAY_RANK;
}

export function parseTimeMinutes(rawTime: string): number {
  const trimmed = rawTime.trim();
  if (!trimmed) return NO_TIME_MINUTES;
  const match = TIME_REGEX.exec(trimmed);
  if (!match) return NO_TIME_MINUTES;
  const hour = Number.parseInt(match[1], 10);
  const minute = match[2] ? Number.parseInt(match[2], 10) : 0;
  if (Number.isNaN(hour) || Number.isNaN(minute)) return NO_TIME_MINUTES;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return NO_TIME_MINUTES;
  return hour * 60 + minute;
}

export function sortRows(rows: PlanillaRowEntity[]): PlanillaRowEntity[] {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const dayDiff = dayRank(a.row.day) - dayRank(b.row.day);
      if (dayDiff !== 0) return dayDiff;
      const timeDiff = parseTimeMinutes(a.row.time) - parseTimeMinutes(b.row.time);
      if (timeDiff !== 0) return timeDiff;
      return a.index - b.index;
    })
    .map((item) => item.row);
}

export function sortHours(hours: string[]): string[] {
  return [...hours].sort((a, b) => {
    const diff = parseTimeMinutes(a) - parseTimeMinutes(b);
    if (diff !== 0) return diff;
    return a.localeCompare(b, 'es');
  });
}

export function sortAlpha(items: string[]): string[] {
  return [...items].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'es'));
}
