import React, { useRef } from 'react';
import { Copy, Plus, Trash2, Upload } from 'lucide-react';
import { getTableStyleById, PlanillaWithRows } from '../types/planilla';
import { formatUpdatedAt } from '../utils/weekLabel';

interface SavedSheetsScreenProps {
  allPlanillas: PlanillaWithRows[];
  activePlanillaId: number | null;
  onSelectPlanilla: (id: number) => void;
  onDuplicatePlanilla: (target: PlanillaWithRows) => void;
  onDeletePlanilla: (target: PlanillaWithRows) => void;
  onCreateNewSheet: () => void;
  onImportPlanillaFile: (file: File) => void;
}

export const SavedSheetsScreen: React.FC<SavedSheetsScreenProps> = ({
  allPlanillas,
  activePlanillaId,
  onSelectPlanilla,
  onDuplicatePlanilla,
  onDeletePlanilla,
  onCreateNewSheet,
  onImportPlanillaFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onImportPlanillaFile(file);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 pb-24 pt-3">
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
              Planillas guardadas
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Tocá una planilla para abrirla y editarla
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 font-display text-xs font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {allPlanillas.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-8 text-center">
            <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Sin planillas guardadas
            </h3>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Creá tu primera planilla para organizar la semana.
            </p>
            <button
              type="button"
              onClick={onCreateNewSheet}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Crear planilla
            </button>
          </div>
        ) : (
          allPlanillas.map((item) => {
            const isActive = item.planilla.id === activePlanillaId;
            const style = getTableStyleById(item.planilla.styleId);
            const title = item.planilla.groupName.trim() || 'Planilla sin título';
            const subtitle = item.planilla.weekLabel;
            const rowCountText =
              item.rows.length === 1 ? '1 renglón' : `${item.rows.length} renglones`;

            return (
              <div
                key={item.planilla.id}
                onClick={() => onSelectPlanilla(item.planilla.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlanilla(item.planilla.id);
                  }
                }}
                className={`flex cursor-pointer items-center overflow-hidden rounded-2xl bg-[var(--color-surface)] shadow-xs transition hover:shadow-sm ${
                  isActive
                    ? 'border-2 border-[var(--color-primary)]'
                    : 'border border-[var(--color-border-hairline)]'
                }`}
              >
                <div
                  className="w-2 shrink-0 self-stretch"
                  style={{ backgroundColor: style.bannerColor }}
                />
                <div className="min-w-0 flex-1 px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-base font-semibold text-[var(--color-ink)]">
                      {title}
                    </span>
                    {isActive && (
                      <span className="shrink-0 rounded-md bg-[var(--color-primary-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-on-primary-container)]">
                        Activa
                      </span>
                    )}
                  </div>
                  {subtitle && (
                    <p className="mt-0.5 truncate text-sm text-[var(--color-ink-muted)]">
                      {subtitle}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)] opacity-85">
                    {rowCountText} · Editada: {formatUpdatedAt(item.planilla.updatedAt)}
                  </p>
                </div>
                <div
                  className="flex shrink-0 items-center gap-0.5 pr-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onDuplicatePlanilla(item)}
                    title="Duplicar"
                    aria-label={`Duplicar ${title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-primary)] cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePlanilla(item)}
                    title="Eliminar"
                    aria-label={`Eliminar ${title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-ink-muted)] transition hover:bg-[var(--color-danger-container)] hover:text-[var(--color-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
