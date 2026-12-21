import React, { useState } from 'react';
import { PlanillaRowEntity, PlanillaWithRows } from '../types/planilla';
import { nextWeekLabel } from '../utils/weekLabel';

interface NewSheetDialogProps {
  defaultGroupName: string;
  hasCustomDefaultRows: boolean;
  onCreate: (groupName: string, weekLabel: string, withDefaultDays: boolean) => void;
  onDismiss: () => void;
}

export const NewSheetDialog: React.FC<NewSheetDialogProps> = ({
  defaultGroupName,
  hasCustomDefaultRows,
  onCreate,
  onDismiss,
}) => {
  const [groupName, setGroupName] = useState(defaultGroupName);
  const [weekLabel, setWeekLabel] = useState(() => nextWeekLabel());
  const [withDefaultDays, setWithDefaultDays] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(groupName, weekLabel, withDefaultDays);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[var(--color-surface)] p-6 shadow-2xl border border-[var(--color-border-hairline)]"
      >
        <h3 className="font-display text-lg font-bold text-[var(--color-ink)]">
          Nueva planilla
        </h3>

        <div className="mt-4 flex flex-col gap-3.5">
          <div>
            <label
              htmlFor="new-sheet-group"
              className="mb-1 block text-xs font-medium text-[var(--color-ink-muted)]"
            >
              Grupo
            </label>
            <input
              id="new-sheet-group"
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Ej: GRUPO 2:"
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2.5 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-sheet-week"
              className="mb-1 block text-xs font-medium text-[var(--color-ink-muted)]"
            >
              Semana / Subtítulo
            </label>
            <input
              id="new-sheet-week"
              type="text"
              value={weekLabel}
              onChange={(e) => setWeekLabel(e.target.value)}
              placeholder="Ej: semana del 21 al 27 diciembre"
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2.5 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--color-ink)]">
              <input
                type="radio"
                name="sheet-template"
                checked={withDefaultDays}
                onChange={() => setWithDefaultDays(true)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>
                {hasCustomDefaultRows
                  ? 'Cargar mis días y horarios guardados'
                  : 'Cargar días y horarios predeterminados'}
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--color-ink)]">
              <input
                type="radio"
                name="sheet-template"
                checked={!withDefaultDays}
                onChange={() => setWithDefaultDays(false)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>Empezar en blanco</span>
            </label>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 cursor-pointer font-display"
          >
            Crear planilla
          </button>
        </div>
      </form>
    </div>
  );
};

interface RestoreDefaultRowsDialogProps {
  activeAfternoonTime: '16:00' | '17:30';
  onConfirm: () => void;
  onDismiss: () => void;
}

export const RestoreDefaultRowsConfirmDialog: React.FC<RestoreDefaultRowsDialogProps> = ({
  activeAfternoonTime,
  onConfirm,
  onDismiss,
}) => {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 shadow-2xl"
      >
        <h3 className="font-display text-lg font-bold text-[var(--color-ink)]">
          ¿Restaurar renglones predeterminados?
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Se restablecerán tus preferencias de días y renglones y se reemplazarán por los horarios
          predeterminados (con tardes a las {activeAfternoonTime} hs y lugares, encargados y
          territorios vacíos).
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-on-primary)] transition hover:opacity-90 cursor-pointer font-display"
          >
            Restaurar
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteSheetConfirmDialogProps {
  target: PlanillaWithRows;
  onConfirm: () => void;
  onDismiss: () => void;
}

export const DeleteSheetConfirmDialog: React.FC<DeleteSheetConfirmDialogProps> = ({
  target,
  onConfirm,
  onDismiss,
}) => {
  const label =
    [target.planilla.groupName.trim(), target.planilla.weekLabel.trim()]
      .filter(Boolean)
      .join(' ') || 'Planilla sin título';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 shadow-2xl"
      >
        <h3 className="font-display text-lg font-bold text-[var(--color-ink)]">
          ¿Eliminar planilla?
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Se eliminará “{label}” junto con todos sus renglones.
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[var(--color-danger)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer font-display"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteRowConfirmDialogProps {
  row: PlanillaRowEntity;
  onConfirm: () => void;
  onDismiss: () => void;
}

export const DeleteRowConfirmDialog: React.FC<DeleteRowConfirmDialogProps> = ({
  row,
  onConfirm,
  onDismiss,
}) => {
  const details = [row.day.trim().toUpperCase(), row.time.trim(), row.place.trim(), row.leader.trim()]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-row-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 shadow-2xl"
      >
        <h3
          id="delete-row-title"
          className="font-display text-lg font-bold text-[var(--color-ink)]"
        >
          ¿Eliminar renglón?
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {details
            ? `Se eliminará el renglón “${details}”. Si solo querés ocultarlo por ahora, podés destildar el casillero a la izquierda.`
            : 'Se eliminará este renglón de la planilla. Si solo querés ocultarlo por ahora, podés destildar el casillero a la izquierda.'}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[var(--color-danger)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 cursor-pointer font-display"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};
