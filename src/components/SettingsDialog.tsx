import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AfternoonScheduleMode,
  DropdownListsState,
  EXPORT_FONT_SIZES,
  ExportFontSizeOption,
  ExportPreferencesState,
  PLANILLA_TABLE_STYLES,
  resolveAfternoonDefaultTime,
  TableStyleConfig,
} from '../types/planilla';

type SettingsListTab = 'hours' | 'places' | 'leaders';

interface SettingsDialogProps {
  groupDraft: string;
  activeStyleId: string;
  showTitleBanner: boolean;
  exportPrefs: ExportPreferencesState;
  dropdownLists: DropdownListsState;
  afternoonScheduleMode: AfternoonScheduleMode;
  resolvedAfternoonTime: '16:00' | '17:30';
  hasCustomDefaultRows: boolean;
  canRestoreRows: boolean;
  onGroupChange: (value: string) => void;
  onStyleChange: (style: TableStyleConfig) => void;
  onToggleShowBanner: (show: boolean) => void;
  onToggleBoldBorders: (bold: boolean) => void;
  onFontSizeChange: (fontSize: ExportFontSizeOption) => void;
  onFooterNoteChange: (note: string) => void;
  onAfternoonScheduleModeChange: (mode: AfternoonScheduleMode) => void;
  onAddHour: (hour: string) => void;
  onRemoveHour: (hour: string) => void;
  onResetHours: () => void;
  onAddPlace: (place: string) => void;
  onRemovePlace: (place: string) => void;
  onAddLeader: (leader: string) => void;
  onRemoveLeader: (leader: string) => void;
  onExportConfig: () => void;
  onImportConfigFile: (file: File) => void;
  onRequestRestoreDefaultRows: () => void;
  onDismiss: () => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  groupDraft,
  activeStyleId,
  showTitleBanner,
  exportPrefs,
  dropdownLists,
  afternoonScheduleMode,
  resolvedAfternoonTime,
  hasCustomDefaultRows,
  canRestoreRows,
  onGroupChange,
  onStyleChange,
  onToggleShowBanner,
  onToggleBoldBorders,
  onFontSizeChange,
  onFooterNoteChange,
  onAfternoonScheduleModeChange,
  onAddHour,
  onRemoveHour,
  onResetHours,
  onAddPlace,
  onRemovePlace,
  onAddLeader,
  onRemoveLeader,
  onExportConfig,
  onImportConfigFile,
  onRequestRestoreDefaultRows,
  onDismiss,
}) => {
  const [activeListTab, setActiveListTab] = useState<SettingsListTab>('hours');
  const [newItemText, setNewItemText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabMeta = {
    hours: {
      subtitle: 'Opciones para elegir en la columna HORA (también podés escribirla).',
      label: 'Agregar hora',
      hint: 'Ej: 19:00',
      empty: 'No hay horas cargadas todavía.',
      items: dropdownLists.hours,
    },
    places: {
      subtitle: 'Lugares frecuentes para la columna LUGAR (también podés escribirlo).',
      label: 'Agregar lugar',
      hint: 'Ej: Plaza, ZOOM, familia…',
      empty: 'No hay lugares cargados todavía.',
      items: dropdownLists.places,
    },
    leaders: {
      subtitle: 'Encargados frecuentes para la columna ENCARGADO (también podés escribirlo).',
      label: 'Agregar encargado',
      hint: 'Nombre del encargado',
      empty: 'No hay encargados cargados todavía.',
      items: dropdownLists.leaders,
    },
  }[activeListTab];

  const handleAddItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const candidate = newItemText.trim();
    if (!candidate) return;
    if (activeListTab === 'hours') onAddHour(candidate);
    if (activeListTab === 'places') onAddPlace(candidate);
    if (activeListTab === 'leaders') onAddLeader(candidate);
    setNewItemText('');
  };

  const handleRemoveItem = (value: string) => {
    if (activeListTab === 'hours') onRemoveHour(value);
    if (activeListTab === 'places') onRemovePlace(value);
    if (activeListTab === 'leaders') onRemoveLeader(value);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-border-hairline)] px-5 py-3.5">
          <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">
            Configuración
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar configuración"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
          {/* Group Name */}
          <section className="flex flex-col gap-2">
            <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
              Nombre de grupo
            </h3>
            <input
              type="text"
              value={groupDraft}
              onChange={(e) => onGroupChange(e.target.value)}
              placeholder="Ej: GRUPO 2:"
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </section>

          <hr className="border-[var(--color-border-hairline)]" />

          {/* Table Style Swatches */}
          <section className="flex flex-col gap-2.5">
            <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
              Estilo de tabla
            </h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-3">
              {PLANILLA_TABLE_STYLES.map((style) => {
                const selected = style.id === activeStyleId;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onStyleChange(style)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                      selected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-container)]/50'
                        : 'border-[var(--color-border-hairline)] bg-[var(--color-surface-low)] hover:bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    <span
                      style={{
                        backgroundColor: style.bannerColor,
                        color: style.bannerTextColor,
                      }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/15"
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="truncate text-xs font-semibold text-[var(--color-ink)]">
                      {style.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-[var(--color-border-hairline)]" />

          {/* Image & Table Appearance */}
          <section className="flex flex-col gap-3.5">
            <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
              Imagen y tabla
            </h3>

            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="text-sm text-[var(--color-ink)]">
                Mostrar encabezado de grupo
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={showTitleBanner}
                onClick={() => onToggleShowBanner(!showTitleBanner)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                  showTitleBanner ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    showTitleBanner ? 'translate-x-[22px]' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="text-sm text-[var(--color-ink)]">Bordes resaltados</span>
              <button
                type="button"
                role="switch"
                aria-checked={exportPrefs.boldBorders}
                onClick={() => onToggleBoldBorders(!exportPrefs.boldBorders)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                  exportPrefs.boldBorders
                    ? 'bg-[var(--color-primary)]'
                    : 'bg-[var(--color-border)]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    exportPrefs.boldBorders ? 'translate-x-[22px]' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm text-[var(--color-ink)]">Tamaño de letra</span>
              <div className="flex gap-2">
                {EXPORT_FONT_SIZES.map((option) => {
                  const selected = exportPrefs.fontSize.id === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onFontSizeChange(option)}
                      className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer font-display ${
                        selected
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]'
                          : 'border-[var(--color-border)] bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-footer-note"
                className="mb-1 block text-xs font-medium text-[var(--color-ink-muted)]"
              >
                Nota al pie (opcional)
              </label>
              <input
                id="settings-footer-note"
                type="text"
                value={exportPrefs.footerNote}
                onChange={(e) => onFooterNoteChange(e.target.value)}
                placeholder="Ej: Traer anotador"
                className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-3.5 py-2.5 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>
          </section>

          <hr className="border-[var(--color-border-hairline)]" />

          {/* Dropdown Lists Manager */}
          <section className="flex flex-col gap-3">
            <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
              Listas desplegables
            </h3>

            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'hours', label: `Horas (${dropdownLists.hours.length})` },
                  { id: 'places', label: `Lugares (${dropdownLists.places.length})` },
                  { id: 'leaders', label: `Encargados (${dropdownLists.leaders.length})` },
                ] as const
              ).map((tab) => {
                const selected = activeListTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveListTab(tab.id);
                      setNewItemText('');
                    }}
                    className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer font-display ${
                      selected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]'
                        : 'border-[var(--color-border)] text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-subtle)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[var(--color-ink-muted)]">{tabMeta.subtitle}</p>

            {activeListTab === 'hours' && (
              <div className="flex flex-col gap-2 rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-low)] p-3">
                <span className="font-display text-xs font-bold text-[var(--color-ink)]">
                  Horario de tarde por defecto
                </span>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      {
                        mode: 'auto' as const,
                        title: 'Automático según mes',
                        desc: `16:00 (mar–nov) · 17:30 (dic–feb) · Hoy: ${resolveAfternoonDefaultTime('auto')} hs`,
                      },
                      {
                        mode: '16:00' as const,
                        title: '16:00 hs',
                        desc: 'Predeterminado de marzo a noviembre',
                      },
                      {
                        mode: '17:30' as const,
                        title: '17:30 hs',
                        desc: 'Predeterminado de diciembre a febrero inclusive',
                      },
                    ]
                  ).map((opt) => {
                    const checked = afternoonScheduleMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onAfternoonScheduleModeChange(opt.mode)}
                        className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                          checked
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-container)]/50'
                            : 'border-[var(--color-border-hairline)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]'
                        }`}
                      >
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                              : 'border-[var(--color-border)] bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-[var(--color-ink)]">
                            {opt.title}
                          </span>
                          <span className="block text-[11px] text-[var(--color-ink-muted)]">
                            {opt.desc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleAddItem} className="flex gap-2">
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                placeholder={tabMeta.hint}
                aria-label={tabMeta.label}
                className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
              />
              <button
                type="submit"
                disabled={!newItemText.trim()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl bg-[var(--color-primary)] px-3.5 text-xs font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer font-display"
              >
                <Plus className="h-4 w-4" />
                Agregar
              </button>
            </form>

            <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-low)] p-1.5">
              {tabMeta.items.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-[var(--color-ink-muted)]">
                  {tabMeta.empty}
                </p>
              ) : (
                <div className="flex flex-col divide-y divide-[var(--color-border-hairline)]">
                  {tabMeta.items.map((item) => {
                    const isDefaultAfternoon =
                      activeListTab === 'hours' && item.trim() === resolvedAfternoonTime;
                    return (
                      <div
                        key={item}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm text-[var(--color-ink)]">{item}</span>
                          {isDefaultAfternoon && (
                            <span className="shrink-0 rounded-md bg-[var(--color-primary-container)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-on-primary-container)]">
                              Por defecto
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item)}
                          aria-label={`Eliminar ${item}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition hover:bg-[var(--color-danger-container)] hover:text-[var(--color-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {activeListTab === 'hours' && (
              <button
                type="button"
                onClick={onResetHours}
                className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restablecer horas comunes
              </button>
            )}
          </section>

          <hr className="border-[var(--color-border-hairline)]" />

          {/* Backup Section */}
          <section className="flex flex-col gap-2.5">
            <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
              Respaldo de configuración
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Guardá o importá tu nombre de grupo, estilo, apariencia y listas desplegables en un
              archivo local (.json).
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onExportConfig}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-container)] px-3 text-sm font-semibold text-[var(--color-on-primary-container)] transition hover:opacity-90 cursor-pointer font-display"
              >
                <Upload className="h-4 w-4" />
                Guardar
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
              >
                <Download className="h-4 w-4" />
                Importar
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onImportConfigFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </section>

          {canRestoreRows && (
            <>
              <hr className="border-[var(--color-border-hairline)]" />

              {/* Restore Default Rows */}
              <section className="flex flex-col gap-2">
                <h3 className="font-display text-sm font-bold text-[var(--color-primary)]">
                  Restaurar opciones
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {hasCustomDefaultRows
                    ? `Tenés tus propios días y renglones guardados como preferencia. Al restaurar, se volverán a cargar los horarios base (tardes a las ${resolvedAfternoonTime} hs, con lugares, encargados y territorios vacíos).`
                    : `Recupera los renglones base en la planilla actual (tardes a las ${resolvedAfternoonTime} hs, con lugares, encargados y territorios vacíos).`}
                </p>
                <button
                  type="button"
                  onClick={onRequestRestoreDefaultRows}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] px-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restaurar renglones predeterminados
                </button>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[var(--color-border-hairline)] px-5 py-3">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl bg-[var(--color-primary)] px-6 py-2 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 cursor-pointer font-display"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
