import {
  EXPORT_FONT_SIZES,
  ExportFontSizeId,
  PLANILLA_TABLE_STYLES,
} from '../types/planilla';

export interface SharedPlanillaRow {
  day: string;
  time: string;
  place: string;
  leader: string;
  territory: string;
  enabled?: boolean;
}

export interface SharedPlanillaPayload {
  version: 1;
  planilla: {
    groupName: string;
    weekLabel: string;
    styleId: string;
    showTitleBanner: boolean;
    uppercaseDays: boolean;
  };
  design: {
    boldBorders: boolean;
    fontSizeId: ExportFontSizeId;
    footerNote: string;
  };
  rows: SharedPlanillaRow[];
}

interface CompactSharedPlanillaV1 {
  v: 1;
  g: string;
  w: string;
  s: string;
  b: 0 | 1;
  u: 0 | 1;
  bb: 0 | 1;
  fs: ExportFontSizeId;
  fn: string;
  r: ([string, string, string, string, string] | [string, string, string, string, string, 0 | 1])[];
}

interface SharedPlanillaFileV1 {
  kind: 'salidas_planilla';
  version: 1;
  exportedAt: string;
  payload: SharedPlanillaPayload;
}

const HASH_PARAM_KEY = 'planilla';
const MAX_ENCODED_LEN = 32000;
const MAX_ROWS = 120;
const MAX_FIELD_LEN = 300;
const MAX_FILE_BYTES = 1024 * 1024;

function clampText(value: unknown, maxLen: number = MAX_FIELD_LEN): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLen);
}

function normalizeStyleId(value: unknown): string {
  if (typeof value === 'string' && PLANILLA_TABLE_STYLES.some((s) => s.id === value)) {
    return value;
  }
  return PLANILLA_TABLE_STYLES[0].id;
}

function normalizeFontSizeId(value: unknown): ExportFontSizeId {
  if (typeof value === 'string' && EXPORT_FONT_SIZES.some((f) => f.id === value)) {
    return value as ExportFontSizeId;
  }
  return 'normal';
}

function normalizePayload(raw: unknown): SharedPlanillaPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const p = obj.planilla as Record<string, unknown> | undefined;
  const d = obj.design as Record<string, unknown> | undefined;
  const rowsRaw = obj.rows;

  if (!p || typeof p !== 'object' || !Array.isArray(rowsRaw)) return null;

  const rows: SharedPlanillaRow[] = rowsRaw.slice(0, MAX_ROWS).map((item) => {
    const r = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      day: clampText(r.day, 40).toUpperCase(),
      time: clampText(r.time, 40),
      place: clampText(r.place, MAX_FIELD_LEN),
      leader: clampText(r.leader, MAX_FIELD_LEN),
      territory: clampText(r.territory, MAX_FIELD_LEN),
      enabled: r.enabled !== false,
    };
  });

  return {
    version: 1,
    planilla: {
      groupName: clampText(p.groupName, 160),
      weekLabel: clampText(p.weekLabel, 200),
      styleId: normalizeStyleId(p.styleId),
      showTitleBanner: p.showTitleBanner !== false,
      uppercaseDays: p.uppercaseDays !== false,
    },
    design: {
      boldBorders: Boolean(d?.boldBorders),
      fontSizeId: normalizeFontSizeId(d?.fontSizeId),
      footerNote: clampText(d?.footerNote, 400),
    },
    rows,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(base64Url: string): Uint8Array | null {
  try {
    const cleaned = base64Url.trim();
    if (!cleaned || !/^[A-Za-z0-9\-_]+$/.test(cleaned)) return null;
    const padLen = (4 - (cleaned.length % 4)) % 4;
    const padded = cleaned.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function encodeSharedPlanilla(payload: SharedPlanillaPayload): string {
  const compact: CompactSharedPlanillaV1 = {
    v: 1,
    g: payload.planilla.groupName,
    w: payload.planilla.weekLabel,
    s: normalizeStyleId(payload.planilla.styleId),
    b: payload.planilla.showTitleBanner ? 1 : 0,
    u: payload.planilla.uppercaseDays ? 1 : 0,
    bb: payload.design.boldBorders ? 1 : 0,
    fs: normalizeFontSizeId(payload.design.fontSizeId),
    fn: payload.design.footerNote,
    r: payload.rows.slice(0, MAX_ROWS).map((row) =>
      row.enabled === false
        ? [row.day.toUpperCase(), row.time, row.place, row.leader, row.territory, 0]
        : [row.day.toUpperCase(), row.time, row.place, row.leader, row.territory],
    ),
  };

  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeSharedPlanilla(encoded: string): SharedPlanillaPayload | null {
  if (!encoded || encoded.length > MAX_ENCODED_LEN) return null;
  const bytes = base64UrlToBytes(encoded);
  if (!bytes) return null;

  try {
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<CompactSharedPlanillaV1>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1 || !Array.isArray(parsed.r)) {
      return null;
    }

    const rows: SharedPlanillaRow[] = parsed.r.slice(0, MAX_ROWS).map((entry) => {
      if (!Array.isArray(entry)) {
        return { day: '', time: '', place: '', leader: '', territory: '' };
      }
      return {
        day: clampText(entry[0], 40).toUpperCase(),
        time: clampText(entry[1], 40),
        place: clampText(entry[2], MAX_FIELD_LEN),
        leader: clampText(entry[3], MAX_FIELD_LEN),
        territory: clampText(entry[4], MAX_FIELD_LEN),
        enabled: entry[5] !== 0,
      };
    });

    return {
      version: 1,
      planilla: {
        groupName: clampText(parsed.g, 160),
        weekLabel: clampText(parsed.w, 200),
        styleId: normalizeStyleId(parsed.s),
        showTitleBanner: parsed.b !== 0,
        uppercaseDays: parsed.u !== 0,
      },
      design: {
        boldBorders: parsed.bb === 1,
        fontSizeId: normalizeFontSizeId(parsed.fs),
        footerNote: clampText(parsed.fn, 400),
      },
      rows,
    };
  } catch {
    return null;
  }
}

export function buildSharePlanillaUrl(payload: SharedPlanillaPayload): string {
  const encoded = encodeSharedPlanilla(payload);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${HASH_PARAM_KEY}=${encoded}`;
}

export function extractSharedPlanillaFromUrl(): SharedPlanillaPayload | null {
  try {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      const hashParams = new URLSearchParams(hash);
      const encodedFromHash = hashParams.get(HASH_PARAM_KEY);
      if (encodedFromHash) {
        return decodeSharedPlanilla(encodedFromHash);
      }
    }

    const searchParams = new URLSearchParams(window.location.search);
    const encodedFromSearch = searchParams.get(HASH_PARAM_KEY);
    if (encodedFromSearch) {
      return decodeSharedPlanilla(encodedFromSearch);
    }

    return null;
  } catch {
    return null;
  }
}

export function clearSharedPlanillaFromUrl(): void {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    let nextSearch = window.location.search;
    if (searchParams.has(HASH_PARAM_KEY)) {
      searchParams.delete(HASH_PARAM_KEY);
      const str = searchParams.toString();
      nextSearch = str ? `?${str}` : '';
    }

    const hash = window.location.hash.replace(/^#/, '');
    let nextHash = window.location.hash;
    if (hash) {
      const hashParams = new URLSearchParams(hash);
      if (hashParams.has(HASH_PARAM_KEY)) {
        hashParams.delete(HASH_PARAM_KEY);
        const str = hashParams.toString();
        nextHash = str ? `#${str}` : '';
      }
    }

    const cleanUrl = `${window.location.pathname}${nextSearch}${nextHash}`;
    window.history.replaceState(null, '', cleanUrl);
  } catch {
    // Ignore history API restrictions
  }
}

export function buildPlanillaDisplayLabel(payload: SharedPlanillaPayload): string {
  const label = [payload.planilla.groupName.trim(), payload.planilla.weekLabel.trim()]
    .filter(Boolean)
    .join(' ');
  return label || 'Planilla semanal';
}

export function buildWhatsAppShareUrl(payload: SharedPlanillaPayload, url: string): string {
  const label = buildPlanillaDisplayLabel(payload);
  const message =
    `Te comparto la planilla editable *${label}* con todos sus datos y diseño.\n\n` +
    `Abrí este enlace para cargarla en Salidas:\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildEmailShareUrl(payload: SharedPlanillaPayload, url: string): string {
  const label = buildPlanillaDisplayLabel(payload);
  const subject = `Planilla Salidas: ${label}`;
  const body =
    `Hola,\n\n` +
    `Te comparto la planilla editable "${label}" con todos sus datos y diseño.\n\n` +
    `Abrí este enlace para recuperarla en Salidas:\n${url}\n\n` +
    `Si el enlace es muy largo o no abre desde el correo, también podés importar el archivo .json adjunto desde la app.`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function serializeSharedPlanillaFile(payload: SharedPlanillaPayload): string {
  const envelope: SharedPlanillaFileV1 = {
    kind: 'salidas_planilla',
    version: 1,
    exportedAt: new Date().toISOString(),
    payload,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseSharedPlanillaFile(rawJson: string): SharedPlanillaPayload | null {
  try {
    const cleaned = rawJson.replace(/^\uFEFF/, '').trim();
    if (!cleaned) return null;
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    if (parsed.kind === 'salidas_planilla' && parsed.payload) {
      return normalizePayload(parsed.payload);
    }
    return null;
  } catch {
    return null;
  }
}

export async function readSharedPlanillaFile(file: File): Promise<string | null> {
  if (file.size > MAX_FILE_BYTES) return null;
  try {
    return await file.text();
  } catch {
    return null;
  }
}

function buildSafeFileSlug(payload: SharedPlanillaPayload): string {
  const raw = buildPlanillaDisplayLabel(payload)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return raw || 'semanal';
}

export function downloadSharedPlanillaFile(payload: SharedPlanillaPayload): boolean {
  try {
    const json = serializeSharedPlanillaFile(payload);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `salidas_planilla_${buildSafeFileSlug(payload)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}
