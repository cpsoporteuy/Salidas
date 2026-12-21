import {
  DefaultRowTemplate,
  PlanillaEntity,
  PlanillaRowEntity,
  PlanillaWithRows,
} from '../types/planilla';
import { SharedPlanillaPayload } from '../export/shareDraftHelper';
import { sortRows } from '../utils/sorter';
import { nextWeekLabel } from '../utils/weekLabel';
import { DEFAULT_GROUP_NAME, DEFAULT_STYLE_ID } from './preferences';

const DB_STORAGE_KEY = 'salidas_planillas_db_v1';

interface StoredDb {
  nextPlanillaId: number;
  nextRowId: number;
  planillas: PlanillaEntity[];
  rows: PlanillaRowEntity[];
}

function emptyDb(): StoredDb {
  return {
    nextPlanillaId: 1,
    nextRowId: 1,
    planillas: [],
    rows: [],
  };
}

function readDb(): StoredDb {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<StoredDb>;
    if (!Array.isArray(parsed.planillas) || !Array.isArray(parsed.rows)) {
      return emptyDb();
    }
    return {
      nextPlanillaId:
        typeof parsed.nextPlanillaId === 'number' && parsed.nextPlanillaId > 0
          ? parsed.nextPlanillaId
          : parsed.planillas.reduce((m, p) => Math.max(m, p.id), 0) + 1,
      nextRowId:
        typeof parsed.nextRowId === 'number' && parsed.nextRowId > 0
          ? parsed.nextRowId
          : parsed.rows.reduce((m, r) => Math.max(m, r.id), 0) + 1,
      planillas: parsed.planillas,
      rows: parsed.rows,
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db: StoredDb): void {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function buildSeasonalDefaultTemplate(
  afternoonTime: '16:00' | '17:30',
): DefaultRowTemplate[] {
  return [
    { day: 'LUN', time: '19:00' },
    { day: 'MAR', time: afternoonTime },
    { day: 'MIE', time: '9:30' },
    { day: 'MIE', time: '19:00' },
    { day: 'JUE', time: '9:30' },
    { day: 'SAB', time: '9:30' },
    { day: 'SAB', time: afternoonTime },
  ];
}

function buildRowsFromTemplate(
  db: StoredDb,
  planillaId: number,
  template: DefaultRowTemplate[],
): PlanillaRowEntity[] {
  const rows: PlanillaRowEntity[] = template.map((item, idx) => ({
    id: db.nextRowId++,
    planillaId,
    sortOrder: idx,
    day: item.day.toUpperCase(),
    time: item.time,
    place: '',
    leader: '',
    territory: '',
    enabled: true,
  }));

  return sortRows(rows).map((row, idx) => ({ ...row, sortOrder: idx }));
}

function hydrateAll(db: StoredDb): PlanillaWithRows[] {
  const rowsByPlanilla = new Map<number, PlanillaRowEntity[]>();
  for (const row of db.rows) {
    const list = rowsByPlanilla.get(row.planillaId) ?? [];
    list.push(row);
    rowsByPlanilla.set(row.planillaId, list);
  }
  return [...db.planillas]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((planilla) => ({
      planilla,
      rows: (rowsByPlanilla.get(planilla.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder),
    }));
}

export const planillaRepository = {
  loadAllWithSeed(
    defaultGroupName: string = DEFAULT_GROUP_NAME,
    defaultStyleId: string = DEFAULT_STYLE_ID,
    defaultShowTitleBanner = true,
    afternoonTime: '16:00' | '17:30' = '16:00',
    customDefaultRows: DefaultRowTemplate[] | null = null,
  ): { all: PlanillaWithRows[]; seededId: number | null } {
    const db = readDb();
    let seededId: number | null = null;
    if (db.planillas.length === 0) {
      const id = db.nextPlanillaId++;
      const planilla: PlanillaEntity = {
        id,
        groupName: defaultGroupName,
        weekLabel: nextWeekLabel(),
        styleId: defaultStyleId,
        showTitleBanner: defaultShowTitleBanner,
        uppercaseDays: true,
        updatedAt: Date.now(),
      };
      db.planillas.push(planilla);
      const template =
        customDefaultRows && customDefaultRows.length > 0
          ? customDefaultRows
          : buildSeasonalDefaultTemplate(afternoonTime);
      const seedRows = buildRowsFromTemplate(db, id, template);
      db.rows.push(...seedRows);
      writeDb(db);
      seededId = id;
    }
    return { all: hydrateAll(db), seededId };
  },

  getAll(): PlanillaWithRows[] {
    return hydrateAll(readDb());
  },

  createPlanilla(params: {
    groupName: string;
    weekLabel: string;
    withDefaultDays: boolean;
    styleId?: string;
    showTitleBanner?: boolean;
    afternoonTime?: '16:00' | '17:30';
    templateRows?: DefaultRowTemplate[] | null;
  }): { all: PlanillaWithRows[]; newId: number } {
    const db = readDb();
    const newId = db.nextPlanillaId++;
    const resolvedWeek = params.weekLabel.trim() || nextWeekLabel();
    db.planillas.push({
      id: newId,
      groupName: params.groupName.trim(),
      weekLabel: resolvedWeek,
      styleId: params.styleId ?? DEFAULT_STYLE_ID,
      showTitleBanner: params.showTitleBanner ?? true,
      uppercaseDays: true,
      updatedAt: Date.now(),
    });
    if (params.withDefaultDays) {
      const template =
        params.templateRows && params.templateRows.length > 0
          ? params.templateRows
          : buildSeasonalDefaultTemplate(params.afternoonTime ?? '16:00');
      const seeded = buildRowsFromTemplate(db, newId, template);
      db.rows.push(...seeded);
    }
    writeDb(db);
    return { all: hydrateAll(db), newId };
  },

  duplicatePlanilla(source: PlanillaWithRows): { all: PlanillaWithRows[]; newId: number } {
    const db = readDb();
    const newId = db.nextPlanillaId++;
    db.planillas.push({
      ...source.planilla,
      id: newId,
      weekLabel: nextWeekLabel(),
      updatedAt: Date.now(),
    });
    const sorted = sortRows(source.rows);
    sorted.forEach((row, index) => {
      db.rows.push({
        ...row,
        id: db.nextRowId++,
        planillaId: newId,
        sortOrder: index,
        day: row.day.toUpperCase(),
      });
    });
    writeDb(db);
    return { all: hydrateAll(db), newId };
  },

  updatePlanilla(planilla: PlanillaEntity): PlanillaWithRows[] {
    const db = readDb();
    const idx = db.planillas.findIndex((p) => p.id === planilla.id);
    if (idx !== -1) {
      db.planillas[idx] = { ...planilla, updatedAt: Date.now() };
      writeDb(db);
    }
    return hydrateAll(db);
  },

  deletePlanilla(id: number): PlanillaWithRows[] {
    const db = readDb();
    db.planillas = db.planillas.filter((p) => p.id !== id);
    db.rows = db.rows.filter((r) => r.planillaId !== id);
    writeDb(db);
    return hydrateAll(db);
  },

  addEmptyRow(planillaId: number): { all: PlanillaWithRows[]; newRow: PlanillaRowEntity } {
    const db = readDb();
    const maxOrder = db.rows
      .filter((r) => r.planillaId === planillaId)
      .reduce((m, r) => Math.max(m, r.sortOrder), -1);
    const newRow: PlanillaRowEntity = {
      id: db.nextRowId++,
      planillaId,
      sortOrder: maxOrder + 1,
      day: '',
      time: '',
      place: '',
      leader: '',
      territory: '',
      enabled: true,
    };
    db.rows.push(newRow);
    const pIdx = db.planillas.findIndex((p) => p.id === planillaId);
    if (pIdx !== -1) {
      db.planillas[pIdx] = { ...db.planillas[pIdx], updatedAt: Date.now() };
    }
    writeDb(db);
    return { all: hydrateAll(db), newRow };
  },

  persistRows(
    planillaId: number,
    rows: PlanillaRowEntity[],
    sortByDayTime: boolean,
  ): { all: PlanillaWithRows[]; savedRows: PlanillaRowEntity[] } {
    const db = readDb();
    const ordered = sortByDayTime ? sortRows(rows) : rows;
    const indexed = ordered.map((row, index) => ({
      ...row,
      planillaId,
      sortOrder: index,
      day: row.day.toUpperCase(),
    }));
    db.rows = [...db.rows.filter((r) => r.planillaId !== planillaId), ...indexed];
    const pIdx = db.planillas.findIndex((p) => p.id === planillaId);
    if (pIdx !== -1) {
      db.planillas[pIdx] = { ...db.planillas[pIdx], updatedAt: Date.now() };
    }
    writeDb(db);
    return { all: hydrateAll(db), savedRows: indexed };
  },

  deleteRow(planillaId: number, rowId: number): PlanillaWithRows[] {
    const db = readDb();
    db.rows = db.rows.filter((r) => r.id !== rowId);
    const remaining = sortRows(db.rows.filter((r) => r.planillaId === planillaId)).map(
      (r, index) => ({ ...r, sortOrder: index, day: r.day.toUpperCase() }),
    );
    db.rows = [...db.rows.filter((r) => r.planillaId !== planillaId), ...remaining];
    const pIdx = db.planillas.findIndex((p) => p.id === planillaId);
    if (pIdx !== -1) {
      db.planillas[pIdx] = { ...db.planillas[pIdx], updatedAt: Date.now() };
    }
    writeDb(db);
    return hydrateAll(db);
  },

  restoreDefaultRows(
    planillaId: number,
    afternoonTime: '16:00' | '17:30' = '16:00',
  ): {
    all: PlanillaWithRows[];
    restoredRows: PlanillaRowEntity[];
  } {
    const db = readDb();
    db.rows = db.rows.filter((r) => r.planillaId !== planillaId);
    const restoredRows = buildRowsFromTemplate(
      db,
      planillaId,
      buildSeasonalDefaultTemplate(afternoonTime),
    );
    db.rows.push(...restoredRows);
    const pIdx = db.planillas.findIndex((p) => p.id === planillaId);
    if (pIdx !== -1) {
      db.planillas[pIdx] = { ...db.planillas[pIdx], updatedAt: Date.now() };
    }
    writeDb(db);
    return { all: hydrateAll(db), restoredRows };
  },

  importPlanilla(payload: SharedPlanillaPayload): {
    all: PlanillaWithRows[];
    newId: number;
  } {
    const db = readDb();
    const newId = db.nextPlanillaId++;
    db.planillas.push({
      id: newId,
      groupName: payload.planilla.groupName,
      weekLabel: payload.planilla.weekLabel,
      styleId: payload.planilla.styleId,
      showTitleBanner: payload.planilla.showTitleBanner,
      uppercaseDays: payload.planilla.uppercaseDays,
      updatedAt: Date.now(),
    });
    const rawRows: PlanillaRowEntity[] = payload.rows.map((row, idx) => ({
      id: db.nextRowId++,
      planillaId: newId,
      sortOrder: idx,
      day: row.day.toUpperCase(),
      time: row.time,
      place: row.place,
      leader: row.leader,
      territory: row.territory,
      enabled: row.enabled !== false,
    }));
    const sorted = sortRows(rawRows).map((row, idx) => ({ ...row, sortOrder: idx }));
    db.rows.push(...sorted);
    writeDb(db);
    return { all: hydrateAll(db), newId };
  },
};
