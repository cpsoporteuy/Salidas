/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FilePlus2,
  FolderOpen,
  Image as ImageIcon,
  Settings,
} from 'lucide-react';
import { EditorScreen } from './components/EditorScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  DeleteRowConfirmDialog,
  DeleteSheetConfirmDialog,
  NewSheetDialog,
  RestoreDefaultRowsConfirmDialog,
} from './components/PlanillaDialogs';
import { PreviewScreen } from './components/PreviewScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SavedSheetsScreen } from './components/SavedSheetsScreen';
import { SettingsDialog } from './components/SettingsDialog';
import {
  ImportSharedPlanillaDialog,
  ShareDraftDialog,
} from './components/ShareDraftDialogs';
import {
  downloadBackupFile,
  parseBackup,
  readBackupFile,
  serializeBackup,
} from './data/backupManager';
import { preferences } from './data/preferences';
import { planillaRepository } from './data/repository';
import { RenderedPlanillaImage, renderPlanillaImage } from './export/planillaImageRenderer';
import {
  clearSharedPlanillaFromUrl,
  extractSharedPlanillaFromUrl,
  parseSharedPlanillaFile,
  readSharedPlanillaFile,
  SharedPlanillaPayload,
} from './export/shareDraftHelper';
import { downloadPngBlob, sharePngImage } from './export/shareHelper';
import {
  AfternoonScheduleMode,
  AppTab,
  DefaultRowTemplate,
  DropdownListsState,
  ExportFontSizeOption,
  ExportPreferencesState,
  getExportFontSize,
  PlanillaEntity,
  PlanillaRowEntity,
  PlanillaWithRows,
  resolveAfternoonDefaultTime,
  RowField,
  TableStyleConfig,
} from './types/planilla';
import { sortAlpha, sortHours, sortRows } from './utils/sorter';
import { nextWeekLabel } from './utils/weekLabel';

function buildShareCaption(planilla: PlanillaEntity): string {
  const joined = [planilla.groupName.trim(), planilla.weekLabel.trim()]
    .filter(Boolean)
    .join(' ');
  return joined || 'Planilla semanal';
}

export default function App() {
  const initialSettings = useMemo(() => preferences.loadAll(), []);
  const initialAfternoonTime = useMemo(
    () => resolveAfternoonDefaultTime(initialSettings.afternoonScheduleMode),
    [initialSettings.afternoonScheduleMode],
  );
  const initialLoad = useMemo(
    () =>
      planillaRepository.loadAllWithSeed(
        initialSettings.defaultGroupName,
        initialSettings.defaultStyleId,
        initialSettings.defaultShowTitleBanner,
        initialAfternoonTime,
        initialSettings.customDefaultRows,
      ),
    [initialSettings, initialAfternoonTime],
  );

  const [currentTab, setCurrentTab] = useState<AppTab>('editor');
  const [allPlanillas, setAllPlanillas] = useState<PlanillaWithRows[]>(initialLoad.all);
  const [selectedPlanillaId, setSelectedPlanillaId] = useState<number | null>(
    initialLoad.seededId ?? initialLoad.all[0]?.planilla.id ?? null,
  );

  const activePlanilla = useMemo(() => {
    const found =
      selectedPlanillaId !== null
        ? allPlanillas.find((item) => item.planilla.id === selectedPlanillaId)
        : undefined;
    return found ?? allPlanillas[0] ?? null;
  }, [allPlanillas, selectedPlanillaId]);

  const [headerGroupDraft, setHeaderGroupDraft] = useState(
    activePlanilla?.planilla.groupName ?? '',
  );
  const [headerWeekDraft, setHeaderWeekDraft] = useState(
    activePlanilla?.planilla.weekLabel ?? '',
  );
  const [rowDrafts, setRowDrafts] = useState<PlanillaRowEntity[]>(
    activePlanilla ? sortRows(activePlanilla.rows) : [],
  );

  const [dropdownLists, setDropdownLists] = useState<DropdownListsState>({
    hours: initialSettings.commonHours,
    places: initialSettings.commonPlaces,
    leaders: initialSettings.commonLeaders,
  });

  const [exportPrefs, setExportPrefs] = useState<ExportPreferencesState>({
    defaultGroupName: initialSettings.defaultGroupName,
    boldBorders: initialSettings.boldBorders,
    fontSize: getExportFontSize(initialSettings.fontSizeId),
    footerNote: initialSettings.footerNote,
  });

  const [afternoonScheduleMode, setAfternoonScheduleMode] = useState<AfternoonScheduleMode>(
    initialSettings.afternoonScheduleMode,
  );
  const [customDefaultRows, setCustomDefaultRows] = useState<DefaultRowTemplate[] | null>(
    initialSettings.customDefaultRows,
  );
  const resolvedAfternoonTime = useMemo(
    () => resolveAfternoonDefaultTime(afternoonScheduleMode),
    [afternoonScheduleMode],
  );

  const [shareMessageDraft, setShareMessageDraft] = useState(
    activePlanilla ? buildShareCaption(activePlanilla.planilla) : '',
  );
  const [previewImage, setPreviewImage] = useState<RenderedPlanillaImage | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [showNewSheetDialog, setShowNewSheetDialog] = useState(false);
  const [showRestoreRowsDialog, setShowRestoreRowsDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [sheetPendingDeletion, setSheetPendingDeletion] = useState<PlanillaWithRows | null>(null);
  const [rowPendingDeletion, setRowPendingDeletion] = useState<PlanillaRowEntity | null>(null);
  const [shareDraftPayload, setShareDraftPayload] = useState<SharedPlanillaPayload | null>(null);
  const [incomingSharedPlanilla, setIncomingSharedPlanilla] =
    useState<SharedPlanillaPayload | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const hasCustomShareMessageRef = useRef(false);
  const lastLoadedPlanillaIdRef = useRef<number | null>(activePlanilla?.planilla.id ?? null);
  const headerSaveTimerRef = useRef<number | null>(null);
  const rowsSaveTimerRef = useRef<number | null>(null);
  const renderTokenRef = useRef(0);

  const headerGroupRef = useRef(headerGroupDraft);
  const headerWeekRef = useRef(headerWeekDraft);
  const rowDraftsRef = useRef(rowDrafts);
  const activePlanillaRef = useRef(activePlanilla);

  headerGroupRef.current = headerGroupDraft;
  headerWeekRef.current = headerWeekDraft;
  rowDraftsRef.current = rowDrafts;
  activePlanillaRef.current = activePlanilla;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  // Detect shared planilla payload in URL hash/query when opening a shared link
  useEffect(() => {
    const incoming = extractSharedPlanillaFromUrl();
    if (incoming) {
      setIncomingSharedPlanilla(incoming);
      clearSharedPlanillaFromUrl();
    }
  }, []);

  // Sync drafts whenever active planilla switches
  useEffect(() => {
    if (!activePlanilla) {
      lastLoadedPlanillaIdRef.current = null;
      setHeaderGroupDraft('');
      setHeaderWeekDraft('');
      setRowDrafts([]);
      setShareMessageDraft('');
      hasCustomShareMessageRef.current = false;
      setPreviewImage(null);
      return;
    }

    if (lastLoadedPlanillaIdRef.current !== activePlanilla.planilla.id) {
      lastLoadedPlanillaIdRef.current = activePlanilla.planilla.id;
      setSelectedPlanillaId(activePlanilla.planilla.id);
      setHeaderGroupDraft(activePlanilla.planilla.groupName);
      setHeaderWeekDraft(activePlanilla.planilla.weekLabel);
      setRowDrafts(sortRows(activePlanilla.rows));
      hasCustomShareMessageRef.current = false;
      setShareMessageDraft(buildShareCaption(activePlanilla.planilla));
    }
  }, [activePlanilla]);

  // Live preview render whenever sheet snapshot or export preferences change
  useEffect(() => {
    if (!activePlanilla) {
      setPreviewImage(null);
      return;
    }

    const token = ++renderTokenRef.current;
    const snapshot: PlanillaWithRows = {
      planilla: {
        ...activePlanilla.planilla,
        groupName: headerGroupDraft,
        weekLabel: headerWeekDraft,
      },
      rows: sortRows(rowDrafts),
    };

    const timer = window.setTimeout(async () => {
      setIsRenderingPreview(true);
      try {
        const rendered = await renderPlanillaImage(snapshot, {
          boldBorders: exportPrefs.boldBorders,
          fontSize: exportPrefs.fontSize,
          footerNote: exportPrefs.footerNote,
        });
        if (token === renderTokenRef.current) {
          setPreviewImage(rendered);
        }
      } catch {
        // Keep last valid preview if rendering fails
      } finally {
        if (token === renderTokenRef.current) {
          setIsRenderingPreview(false);
        }
      }
    }, 90);

    return () => window.clearTimeout(timer);
  }, [activePlanilla, headerGroupDraft, headerWeekDraft, rowDrafts, exportPrefs]);

  // Flush helpers
  const persistHeaderNow = useCallback(() => {
    if (headerSaveTimerRef.current !== null) {
      window.clearTimeout(headerSaveTimerRef.current);
      headerSaveTimerRef.current = null;
    }
    const cur = activePlanillaRef.current?.planilla;
    if (!cur) return;
    const newGroup = headerGroupRef.current;
    const newWeek = headerWeekRef.current;
    if (cur.groupName !== newGroup || cur.weekLabel !== newWeek) {
      const updated = planillaRepository.updatePlanilla({
        ...cur,
        groupName: newGroup,
        weekLabel: newWeek,
      });
      setAllPlanillas(updated);
    }
  }, []);

  const saveRowPreferencesFromRows = useCallback((rows: PlanillaRowEntity[]) => {
    const template: DefaultRowTemplate[] = sortRows(rows).map((r) => ({
      day: r.day.toUpperCase(),
      time: r.time,
    }));
    const saved = preferences.saveCustomDefaultRows(template);
    setCustomDefaultRows(saved);
  }, []);

  const persistRowsUnsortedNow = useCallback(() => {
    if (rowsSaveTimerRef.current !== null) {
      window.clearTimeout(rowsSaveTimerRef.current);
      rowsSaveTimerRef.current = null;
    }
    const cur = activePlanillaRef.current?.planilla;
    if (!cur) return;
    const result = planillaRepository.persistRows(cur.id, rowDraftsRef.current, false);
    setAllPlanillas(result.all);
  }, []);

  const sortAndPersistNow = useCallback(() => {
    if (rowsSaveTimerRef.current !== null) {
      window.clearTimeout(rowsSaveTimerRef.current);
      rowsSaveTimerRef.current = null;
    }
    persistHeaderNow();
    const cur = activePlanillaRef.current?.planilla;
    if (!cur) return;
    const sorted = sortRows(rowDraftsRef.current);
    setRowDrafts(sorted);
    const result = planillaRepository.persistRows(cur.id, sorted, true);
    setAllPlanillas(result.all);
  }, [persistHeaderNow]);

  const scheduleHeaderSave = useCallback(() => {
    if (headerSaveTimerRef.current !== null) {
      window.clearTimeout(headerSaveTimerRef.current);
    }
    headerSaveTimerRef.current = window.setTimeout(persistHeaderNow, 300);
  }, [persistHeaderNow]);

  const scheduleRowsSave = useCallback(() => {
    if (rowsSaveTimerRef.current !== null) {
      window.clearTimeout(rowsSaveTimerRef.current);
    }
    rowsSaveTimerRef.current = window.setTimeout(persistRowsUnsortedNow, 350);
  }, [persistRowsUnsortedNow]);

  // Tab navigation
  const handleSelectTab = (tab: AppTab) => {
    if (tab === 'preview' || tab === 'saved') {
      sortAndPersistNow();
    }
    setCurrentTab(tab);
  };

  const handleSelectPlanilla = (id: number) => {
    sortAndPersistNow();
    setSelectedPlanillaId(id);
    setCurrentTab('editor');
  };

  // Header edits
  const handleGroupNameChange = (value: string) => {
    setHeaderGroupDraft(value);
    setExportPrefs((prev) => ({ ...prev, defaultGroupName: value }));
    preferences.saveDefaultGroupName(value);
    if (!hasCustomShareMessageRef.current && activePlanilla) {
      setShareMessageDraft(
        buildShareCaption({
          ...activePlanilla.planilla,
          groupName: value,
          weekLabel: headerWeekRef.current,
        }),
      );
    }
    scheduleHeaderSave();
  };

  const handleWeekLabelChange = (value: string) => {
    setHeaderWeekDraft(value);
    if (!hasCustomShareMessageRef.current && activePlanilla) {
      setShareMessageDraft(
        buildShareCaption({
          ...activePlanilla.planilla,
          groupName: headerGroupRef.current,
          weekLabel: value,
        }),
      );
    }
    scheduleHeaderSave();
  };

  const handleApplyNextWeek = () => {
    const label = nextWeekLabel();
    setHeaderWeekDraft(label);
    if (!hasCustomShareMessageRef.current && activePlanilla) {
      setShareMessageDraft(
        buildShareCaption({
          ...activePlanilla.planilla,
          groupName: headerGroupRef.current,
          weekLabel: label,
        }),
      );
    }
    scheduleHeaderSave();
  };

  // Inline row edits
  const handleRowFieldChange = (rowId: number, field: RowField, value: string) => {
    const next = rowDraftsRef.current.map((row) => {
      if (row.id !== rowId) return row;
      return {
        ...row,
        [field]: field === 'day' ? value.toUpperCase() : value,
      };
    });
    rowDraftsRef.current = next;
    setRowDrafts(next);
    if (field === 'day' || field === 'time') {
      saveRowPreferencesFromRows(next);
    }
    scheduleRowsSave();
  };

  const handleAddRow = () => {
    if (!activePlanilla) return;
    persistHeaderNow();
    const sorted = sortRows(rowDraftsRef.current);
    planillaRepository.persistRows(activePlanilla.planilla.id, sorted, true);
    const { all, newRow } = planillaRepository.addEmptyRow(activePlanilla.planilla.id);
    const nextRows = [...sorted, newRow];
    setAllPlanillas(all);
    setRowDrafts(nextRows);
    saveRowPreferencesFromRows(nextRows);
  };

  const handleToggleRowEnabled = (rowId: number) => {
    const next = rowDraftsRef.current.map((row) =>
      row.id === rowId ? { ...row, enabled: row.enabled === false } : row,
    );
    rowDraftsRef.current = next;
    setRowDrafts(next);
    const cur = activePlanillaRef.current?.planilla;
    if (cur) {
      const result = planillaRepository.persistRows(cur.id, next, false);
      setAllPlanillas(result.all);
    }
  };

  const handleRequestDeleteRow = (rowId: number) => {
    const found = rowDraftsRef.current.find((r) => r.id === rowId);
    if (found) {
      setRowPendingDeletion(found);
    }
  };

  const handleConfirmDeleteRow = () => {
    if (!activePlanilla || !rowPendingDeletion) return;
    const rowId = rowPendingDeletion.id;
    setRowPendingDeletion(null);
    const remaining = sortRows(rowDraftsRef.current.filter((r) => r.id !== rowId));
    rowDraftsRef.current = remaining;
    setRowDrafts(remaining);
    const updated = planillaRepository.deleteRow(activePlanilla.planilla.id, rowId);
    setAllPlanillas(updated);
    saveRowPreferencesFromRows(remaining);
    showToast('Renglón eliminado');
  };

  // Settings actions
  const handleStyleChange = (style: TableStyleConfig) => {
    preferences.saveDefaultStyleId(style.id);
    if (!activePlanilla) return;
    const updated = planillaRepository.updatePlanilla({
      ...activePlanilla.planilla,
      groupName: headerGroupRef.current,
      weekLabel: headerWeekRef.current,
      styleId: style.id,
    });
    setAllPlanillas(updated);
  };

  const handleToggleShowBanner = (show: boolean) => {
    preferences.saveDefaultShowBanner(show);
    if (!activePlanilla) return;
    const updated = planillaRepository.updatePlanilla({
      ...activePlanilla.planilla,
      groupName: headerGroupRef.current,
      weekLabel: headerWeekRef.current,
      showTitleBanner: show,
    });
    setAllPlanillas(updated);
  };

  const handleToggleBoldBorders = (bold: boolean) => {
    preferences.saveBoldBorders(bold);
    setExportPrefs((prev) => ({ ...prev, boldBorders: bold }));
  };

  const handleFontSizeChange = (fontSize: ExportFontSizeOption) => {
    preferences.saveFontSizeId(fontSize.id);
    setExportPrefs((prev) => ({ ...prev, fontSize }));
  };

  const handleFooterNoteChange = (note: string) => {
    preferences.saveFooterNote(note);
    setExportPrefs((prev) => ({ ...prev, footerNote: note }));
  };

  const handleAddHour = (rawHour: string) => {
    const candidate = rawHour.trim();
    if (!candidate) return;
    if (dropdownLists.hours.some((h) => h.toLowerCase() === candidate.toLowerCase())) return;
    const updated = sortHours([...dropdownLists.hours, candidate]);
    setDropdownLists((prev) => ({ ...prev, hours: updated }));
    preferences.saveHours(updated);
  };

  const handleRemoveHour = (hour: string) => {
    const updated = dropdownLists.hours.filter((h) => h !== hour);
    setDropdownLists((prev) => ({ ...prev, hours: updated }));
    preferences.saveHours(updated);
  };

  const handleAfternoonScheduleModeChange = (mode: AfternoonScheduleMode) => {
    preferences.saveAfternoonScheduleMode(mode);
    setAfternoonScheduleMode(mode);
    const resolved = resolveAfternoonDefaultTime(mode);
    if (mode === 'auto') {
      showToast(`Horario de tarde automático según mes (hoy: ${resolved} hs)`);
    } else if (mode === '16:00') {
      showToast('Horario de tarde por defecto: 16:00 hs (marzo a noviembre)');
    } else {
      showToast('Horario de tarde por defecto: 17:30 hs (diciembre a febrero)');
    }
  };

  const handleResetHours = () => {
    const defaults = preferences.resetHours();
    setDropdownLists((prev) => ({ ...prev, hours: defaults.hours }));
    setAfternoonScheduleMode(defaults.afternoonScheduleMode);
    showToast('Horas comunes restablecidas');
  };

  const handleAddPlace = (rawPlace: string) => {
    const candidate = rawPlace.trim();
    if (!candidate) return;
    if (dropdownLists.places.some((p) => p.toLowerCase() === candidate.toLowerCase())) return;
    const updated = sortAlpha([...dropdownLists.places, candidate]);
    setDropdownLists((prev) => ({ ...prev, places: updated }));
    preferences.savePlaces(updated);
  };

  const handleRemovePlace = (place: string) => {
    const updated = dropdownLists.places.filter((p) => p !== place);
    setDropdownLists((prev) => ({ ...prev, places: updated }));
    preferences.savePlaces(updated);
  };

  const handleAddLeader = (rawLeader: string) => {
    const candidate = rawLeader.trim();
    if (!candidate) return;
    if (dropdownLists.leaders.some((l) => l.toLowerCase() === candidate.toLowerCase())) return;
    const updated = sortAlpha([...dropdownLists.leaders, candidate]);
    setDropdownLists((prev) => ({ ...prev, leaders: updated }));
    preferences.saveLeaders(updated);
  };

  const handleRemoveLeader = (leader: string) => {
    const updated = dropdownLists.leaders.filter((l) => l !== leader);
    setDropdownLists((prev) => ({ ...prev, leaders: updated }));
    preferences.saveLeaders(updated);
  };

  // Backup export / import
  const handleExportConfig = () => {
    const currentSettings = preferences.loadAll();
    const json = serializeBackup({
      defaultGroupName: activePlanilla ? headerGroupRef.current : exportPrefs.defaultGroupName,
      defaultStyleId: activePlanilla?.planilla.styleId ?? currentSettings.defaultStyleId,
      showTitleBanner:
        activePlanilla?.planilla.showTitleBanner ?? currentSettings.defaultShowTitleBanner,
      boldBorders: exportPrefs.boldBorders,
      fontSizeId: exportPrefs.fontSize.id,
      footerNote: exportPrefs.footerNote,
      commonHours: dropdownLists.hours,
      commonPlaces: dropdownLists.places,
      commonLeaders: dropdownLists.leaders,
      afternoonScheduleMode,
      customDefaultRows,
    });
    const ok = downloadBackupFile(json);
    showToast(
      ok
        ? 'Configuración guardada en archivo'
        : 'No se pudo guardar el archivo de configuración.',
    );
  };

  const handleImportConfigFile = async (file: File) => {
    const raw = await readBackupFile(file);
    if (!raw) {
      showToast('El archivo no es una configuración válida de Salidas.');
      return;
    }
    const maybePlanilla = parseSharedPlanillaFile(raw);
    if (maybePlanilla) {
      setShowSettingsDialog(false);
      setIncomingSharedPlanilla(maybePlanilla);
      return;
    }
    const parsed = parseBackup(raw);
    if (!parsed) {
      showToast('El archivo no es una configuración válida de Salidas.');
      return;
    }

    if (headerSaveTimerRef.current !== null) {
      window.clearTimeout(headerSaveTimerRef.current);
      headerSaveTimerRef.current = null;
    }

    preferences.applyBackup(parsed);
    setDropdownLists({
      hours: parsed.commonHours,
      places: parsed.commonPlaces,
      leaders: parsed.commonLeaders,
    });
    setExportPrefs({
      defaultGroupName: parsed.defaultGroupName,
      boldBorders: parsed.boldBorders,
      fontSize: getExportFontSize(parsed.fontSizeId),
      footerNote: parsed.footerNote,
    });
    if (parsed.afternoonScheduleMode) {
      setAfternoonScheduleMode(parsed.afternoonScheduleMode);
    }
    if (parsed.customDefaultRows !== undefined) {
      setCustomDefaultRows(parsed.customDefaultRows);
    }
    setHeaderGroupDraft(parsed.defaultGroupName);

    if (activePlanilla) {
      const updated = planillaRepository.updatePlanilla({
        ...activePlanilla.planilla,
        groupName: parsed.defaultGroupName,
        weekLabel: headerWeekRef.current,
        styleId: parsed.defaultStyleId,
        showTitleBanner: parsed.showTitleBanner,
      });
      setAllPlanillas(updated);
    }

    showToast('Configuración importada correctamente');
  };

  // Sheet CRUD dialogs
  const handleCreateNewPlanilla = (
    groupName: string,
    weekLabel: string,
    withDefaultDays: boolean,
  ) => {
    setShowNewSheetDialog(false);
    sortAndPersistNow();
    const currentSettings = preferences.loadAll();
    const { all, newId } = planillaRepository.createPlanilla({
      groupName: groupName.trim() || exportPrefs.defaultGroupName,
      weekLabel,
      withDefaultDays,
      styleId: activePlanilla?.planilla.styleId ?? currentSettings.defaultStyleId,
      showTitleBanner:
        activePlanilla?.planilla.showTitleBanner ?? currentSettings.defaultShowTitleBanner,
      afternoonTime: resolvedAfternoonTime,
      templateRows: customDefaultRows,
    });
    setAllPlanillas(all);
    setSelectedPlanillaId(newId);
    setCurrentTab('editor');
    showToast('Nueva planilla creada');
  };

  const handleDuplicatePlanilla = (target: PlanillaWithRows) => {
    sortAndPersistNow();
    const { all, newId } = planillaRepository.duplicatePlanilla(target);
    setAllPlanillas(all);
    setSelectedPlanillaId(newId);
    setCurrentTab('editor');
    showToast('Planilla duplicada');
  };

  const handleConfirmDeletePlanilla = () => {
    if (!sheetPendingDeletion) return;
    const targetId = sheetPendingDeletion.planilla.id;
    setSheetPendingDeletion(null);
    const updated = planillaRepository.deletePlanilla(targetId);
    setAllPlanillas(updated);
    if (selectedPlanillaId === targetId) {
      setSelectedPlanillaId(updated[0]?.planilla.id ?? null);
    }
    showToast('Planilla eliminada');
  };

  const handleRestoreDefaultRows = () => {
    setShowRestoreRowsDialog(false);
    setShowSettingsDialog(false);
    if (!activePlanilla) return;
    persistHeaderNow();
    preferences.clearCustomDefaultRows();
    setCustomDefaultRows(null);
    const { all, restoredRows } = planillaRepository.restoreDefaultRows(
      activePlanilla.planilla.id,
      resolvedAfternoonTime,
    );
    setAllPlanillas(all);
    setRowDrafts(restoredRows);
    showToast(`Renglones predeterminados restaurados (tardes ${resolvedAfternoonTime} hs)`);
  };

  // Fresh export builder
  const buildFreshBlob = async (): Promise<{
    blob: Blob;
    caption: string;
  } | null> => {
    if (!activePlanilla) return null;
    sortAndPersistNow();
    const sorted = sortRows(rowDraftsRef.current);
    const snapshot: PlanillaWithRows = {
      planilla: {
        ...activePlanilla.planilla,
        groupName: headerGroupRef.current,
        weekLabel: headerWeekRef.current,
      },
      rows: sorted,
    };

    const rendered = await renderPlanillaImage(snapshot, {
      boldBorders: exportPrefs.boldBorders,
      fontSize: exportPrefs.fontSize,
      footerNote: exportPrefs.footerNote,
    });
    setPreviewImage(rendered);

    const blob = await rendered.toBlob();
    if (!blob) return null;

    const caption = hasCustomShareMessageRef.current
      ? shareMessageDraft.trim()
      : buildShareCaption(snapshot.planilla);

    return { blob, caption };
  };

  const handleShareImage = async () => {
    setIsExporting(true);
    try {
      const fresh = await buildFreshBlob();
      if (!fresh) {
        showToast('No se pudo generar la imagen para compartir.');
        return;
      }
      const outcome = await sharePngImage(fresh.blob, fresh.caption);
      if (outcome === 'downloaded_with_caption') {
        showToast('Imagen descargada y mensaje copiado para pegar en WhatsApp.');
      } else if (outcome === 'downloaded') {
        showToast('Imagen descargada en tu dispositivo lista para enviar.');
      } else if (outcome === 'failed') {
        showToast('No se pudo generar la imagen para compartir.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveGallery = async () => {
    setIsExporting(true);
    try {
      const fresh = await buildFreshBlob();
      if (!fresh) {
        showToast('No se pudo guardar la imagen en el dispositivo.');
        return;
      }
      const ok = downloadPngBlob(fresh.blob);
      showToast(
        ok
          ? 'Imagen guardada en descargas (Salidas)'
          : 'No se pudo guardar la imagen en el dispositivo.',
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenShareDraft = () => {
    if (!activePlanilla) return;
    sortAndPersistNow();
    const sorted = sortRows(rowDraftsRef.current);
    setShareDraftPayload({
      version: 1,
      planilla: {
        groupName: headerGroupRef.current,
        weekLabel: headerWeekRef.current,
        styleId: activePlanilla.planilla.styleId,
        showTitleBanner: activePlanilla.planilla.showTitleBanner,
        uppercaseDays: activePlanilla.planilla.uppercaseDays,
      },
      design: {
        boldBorders: exportPrefs.boldBorders,
        fontSizeId: exportPrefs.fontSize.id,
        footerNote: exportPrefs.footerNote,
      },
      rows: sorted.map((row) => ({
        day: row.day.toUpperCase(),
        time: row.time,
        place: row.place,
        leader: row.leader,
        territory: row.territory,
        enabled: row.enabled !== false,
      })),
    });
  };

  const handleImportPlanillaFile = async (file: File) => {
    const raw = await readSharedPlanillaFile(file);
    if (!raw) {
      showToast('No se pudo leer el archivo seleccionado.');
      return;
    }
    const parsed = parseSharedPlanillaFile(raw);
    if (!parsed) {
      showToast('El archivo no es una planilla editable válida de Salidas.');
      return;
    }
    setIncomingSharedPlanilla(parsed);
  };

  const handleConfirmImportSharedPlanilla = () => {
    if (!incomingSharedPlanilla) return;
    const payload = incomingSharedPlanilla;
    setIncomingSharedPlanilla(null);
    sortAndPersistNow();

    // Persist exact design settings so preview/export matches sender's design
    preferences.saveDefaultStyleId(payload.planilla.styleId);
    preferences.saveDefaultShowBanner(payload.planilla.showTitleBanner);
    preferences.saveBoldBorders(payload.design.boldBorders);
    preferences.saveFontSizeId(payload.design.fontSizeId);
    preferences.saveFooterNote(payload.design.footerNote);

    setExportPrefs((prev) => ({
      ...prev,
      boldBorders: payload.design.boldBorders,
      fontSize: getExportFontSize(payload.design.fontSizeId),
      footerNote: payload.design.footerNote,
    }));

    const { all, newId } = planillaRepository.importPlanilla(payload);
    setAllPlanillas(all);
    setSelectedPlanillaId(newId);
    setCurrentTab('editor');
    showToast('Planilla cargada con su contenido y diseño');
  };

  const topTitle =
    currentTab === 'saved'
      ? 'Planillas guardadas'
      : currentTab === 'preview'
        ? 'Vista previa'
        : 'Salidas';

  return (
    <div className="flex h-full flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Top App Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border-hairline)] bg-[var(--color-surface)] px-2 sm:px-4 shadow-2xs">
        <div className="flex min-w-0 items-center gap-1.5">
          {currentTab !== 'editor' && (
            <button
              type="button"
              onClick={() => handleSelectTab('editor')}
              aria-label="Volver a la planilla"
              title="Volver a la planilla"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h1 className="truncate pl-1.5 font-display text-xl font-bold tracking-tight text-[var(--color-primary)]">
            {topTitle}
          </h1>
        </div>

        <div className="flex items-center gap-1">
          <PWAInstallButton />

          {currentTab !== 'saved' && (
            <button
              type="button"
              onClick={() => handleSelectTab('saved')}
              aria-label="Guardadas"
              title="Planillas guardadas"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            >
              <FolderOpen className="h-5 w-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSettingsDialog(true)}
            aria-label="Configuración"
            title="Configuración"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            <Settings className="h-5 w-5" />
          </button>

          {currentTab !== 'preview' && (
            <button
              type="button"
              onClick={() => setShowNewSheetDialog(true)}
              aria-label="Nueva"
              title="Nueva planilla"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            >
              <FilePlus2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area: Split Editor + Preview on Desktop (>=1024px) */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {currentTab === 'saved' ? (
          <SavedSheetsScreen
            allPlanillas={allPlanillas}
            activePlanillaId={activePlanilla?.planilla.id ?? null}
            onSelectPlanilla={handleSelectPlanilla}
            onDuplicatePlanilla={handleDuplicatePlanilla}
            onDeletePlanilla={setSheetPendingDeletion}
            onCreateNewSheet={() => setShowNewSheetDialog(true)}
            onImportPlanillaFile={handleImportPlanillaFile}
          />
        ) : (
          <>
            {/* Desktop Split View */}
            <div className="hidden h-full lg:flex">
              <div className="h-full min-w-0 flex-1 border-r border-[var(--color-border-hairline)]">
                <EditorScreen
                  planillaWithRows={activePlanilla}
                  rows={rowDrafts}
                  dropdownLists={dropdownLists}
                  groupDraft={headerGroupDraft}
                  weekDraft={headerWeekDraft}
                  onGroupChange={handleGroupNameChange}
                  onWeekChange={handleWeekLabelChange}
                  onApplyNextWeek={handleApplyNextWeek}
                  onRowFieldChange={handleRowFieldChange}
                  onToggleRowEnabled={handleToggleRowEnabled}
                  onSortRows={sortAndPersistNow}
                  onAddRow={handleAddRow}
                  onDeleteRow={handleRequestDeleteRow}
                  onOpenSettings={() => setShowSettingsDialog(true)}
                  onCreateNewSheet={() => setShowNewSheetDialog(true)}
                />
              </div>
              <div className="h-full min-w-0 flex-1 bg-[var(--color-canvas)]">
                <PreviewScreen
                  planillaWithRows={activePlanilla}
                  previewImageUrl={previewImage?.dataUrl ?? null}
                  isRendering={isRenderingPreview}
                  isExporting={isExporting}
                  shareMessage={shareMessageDraft}
                  onShareMessageChange={(val) => {
                    hasCustomShareMessageRef.current = true;
                    setShareMessageDraft(val);
                  }}
                  onShareWhatsApp={handleShareImage}
                  onShareDraft={handleOpenShareDraft}
                  onShareOther={handleShareImage}
                  onSaveGallery={handleSaveGallery}
                />
              </div>
            </div>

            {/* Mobile / Tablet Single-Pane View */}
            <div className="h-full lg:hidden">
              {currentTab === 'editor' ? (
                <EditorScreen
                  planillaWithRows={activePlanilla}
                  rows={rowDrafts}
                  dropdownLists={dropdownLists}
                  groupDraft={headerGroupDraft}
                  weekDraft={headerWeekDraft}
                  onGroupChange={handleGroupNameChange}
                  onWeekChange={handleWeekLabelChange}
                  onApplyNextWeek={handleApplyNextWeek}
                  onRowFieldChange={handleRowFieldChange}
                  onToggleRowEnabled={handleToggleRowEnabled}
                  onSortRows={sortAndPersistNow}
                  onAddRow={handleAddRow}
                  onDeleteRow={handleRequestDeleteRow}
                  onOpenSettings={() => setShowSettingsDialog(true)}
                  onCreateNewSheet={() => setShowNewSheetDialog(true)}
                />
              ) : (
                <PreviewScreen
                  planillaWithRows={activePlanilla}
                  previewImageUrl={previewImage?.dataUrl ?? null}
                  isRendering={isRenderingPreview}
                  isExporting={isExporting}
                  shareMessage={shareMessageDraft}
                  onShareMessageChange={(val) => {
                    hasCustomShareMessageRef.current = true;
                    setShareMessageDraft(val);
                  }}
                  onShareWhatsApp={handleShareImage}
                  onShareDraft={handleOpenShareDraft}
                  onShareOther={handleShareImage}
                  onSaveGallery={handleSaveGallery}
                />
              )}
            </div>
          </>
        )}

        {/* Floating Action Button (Mobile Editor -> Vista previa; Saved -> Nueva) */}
        {currentTab === 'editor' && activePlanilla && (
          <button
            type="button"
            onClick={() => handleSelectTab('preview')}
            className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 rounded-2xl bg-[var(--color-primary)] px-5 py-3.5 font-display text-sm font-bold text-[var(--color-on-primary)] shadow-lg transition hover:opacity-92 active:scale-[0.98] cursor-pointer lg:hidden"
          >
            <ImageIcon className="h-5 w-5" />
            <span>Vista previa</span>
          </button>
        )}

        {currentTab === 'saved' && (
          <button
            type="button"
            onClick={() => setShowNewSheetDialog(true)}
            className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 rounded-2xl bg-[var(--color-primary)] px-5 py-3.5 font-display text-sm font-bold text-[var(--color-on-primary)] shadow-lg transition hover:opacity-92 active:scale-[0.98] cursor-pointer"
          >
            <FilePlus2 className="h-5 w-5" />
            <span>Nueva</span>
          </button>
        )}
      </main>

      {/* Dialogs */}
      {showNewSheetDialog && (
        <NewSheetDialog
          defaultGroupName={exportPrefs.defaultGroupName}
          hasCustomDefaultRows={customDefaultRows !== null && customDefaultRows.length > 0}
          onCreate={handleCreateNewPlanilla}
          onDismiss={() => setShowNewSheetDialog(false)}
        />
      )}

      {showSettingsDialog && (
        <SettingsDialog
          groupDraft={headerGroupDraft}
          activeStyleId={activePlanilla?.planilla.styleId ?? initialSettings.defaultStyleId}
          showTitleBanner={
            activePlanilla?.planilla.showTitleBanner ?? initialSettings.defaultShowTitleBanner
          }
          exportPrefs={exportPrefs}
          dropdownLists={dropdownLists}
          afternoonScheduleMode={afternoonScheduleMode}
          resolvedAfternoonTime={resolvedAfternoonTime}
          hasCustomDefaultRows={customDefaultRows !== null && customDefaultRows.length > 0}
          canRestoreRows={activePlanilla !== null}
          onGroupChange={handleGroupNameChange}
          onStyleChange={handleStyleChange}
          onToggleShowBanner={handleToggleShowBanner}
          onToggleBoldBorders={handleToggleBoldBorders}
          onFontSizeChange={handleFontSizeChange}
          onFooterNoteChange={handleFooterNoteChange}
          onAfternoonScheduleModeChange={handleAfternoonScheduleModeChange}
          onAddHour={handleAddHour}
          onRemoveHour={handleRemoveHour}
          onResetHours={handleResetHours}
          onAddPlace={handleAddPlace}
          onRemovePlace={handleRemovePlace}
          onAddLeader={handleAddLeader}
          onRemoveLeader={handleRemoveLeader}
          onExportConfig={handleExportConfig}
          onImportConfigFile={handleImportConfigFile}
          onRequestRestoreDefaultRows={() => setShowRestoreRowsDialog(true)}
          onDismiss={() => setShowSettingsDialog(false)}
        />
      )}

      {showRestoreRowsDialog && (
        <RestoreDefaultRowsConfirmDialog
          activeAfternoonTime={resolvedAfternoonTime}
          onConfirm={handleRestoreDefaultRows}
          onDismiss={() => setShowRestoreRowsDialog(false)}
        />
      )}

      {sheetPendingDeletion && (
        <DeleteSheetConfirmDialog
          target={sheetPendingDeletion}
          onConfirm={handleConfirmDeletePlanilla}
          onDismiss={() => setSheetPendingDeletion(null)}
        />
      )}

      {rowPendingDeletion && (
        <DeleteRowConfirmDialog
          row={rowPendingDeletion}
          onConfirm={handleConfirmDeleteRow}
          onDismiss={() => setRowPendingDeletion(null)}
        />
      )}

      {shareDraftPayload && (
        <ShareDraftDialog
          payload={shareDraftPayload}
          onNotify={showToast}
          onDismiss={() => setShareDraftPayload(null)}
        />
      )}

      {incomingSharedPlanilla && (
        <ImportSharedPlanillaDialog
          payload={incomingSharedPlanilla}
          onConfirm={handleConfirmImportSharedPlanilla}
          onDismiss={() => setIncomingSharedPlanilla(null)}
        />
      )}

      {/* Toast / Snackbar */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[80] max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#131B24] px-4 py-2.5 text-center text-sm font-medium text-white shadow-xl lg:bottom-6"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
