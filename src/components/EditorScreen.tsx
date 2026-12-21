import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownUp,
  CalendarPlus,
  ChevronDown,
  Plus,
  Settings,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  DropdownListsState,
  getTableStyleById,
  PlanillaRowEntity,
  PlanillaWithRows,
  RowField,
  TABLE_HEADERS,
} from '../types/planilla';

interface EditorScreenProps {
  planillaWithRows: PlanillaWithRows | null;
  rows: PlanillaRowEntity[];
  dropdownLists: DropdownListsState;
  groupDraft: string;
  weekDraft: string;
  onGroupChange: (value: string) => void;
  onWeekChange: (value: string) => void;
  onApplyNextWeek: () => void;
  onRowFieldChange: (rowId: number, field: RowField, value: string) => void;
  onToggleRowEnabled: (rowId: number) => void;
  onSortRows: () => void;
  onAddRow: () => void;
  onDeleteRow: (rowId: number) => void;
  onOpenSettings: () => void;
  onCreateNewSheet: () => void;
}

interface DropdownCellProps {
  value: string;
  placeholder: string;
  options: string[];
  ariaLabel: string;
  dropdownAriaLabel: string;
  widthPercent: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  onChange: (value: string) => void;
  onOptionSelect: (option: string) => void;
  onOpenSettings: () => void;
}

const DropdownTextCell: React.FC<DropdownCellProps> = ({
  value,
  placeholder,
  options,
  ariaLabel,
  dropdownAriaLabel,
  widthPercent,
  bgColor,
  textColor,
  borderColor,
  onChange,
  onOptionSelect,
  onOpenSettings,
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    minWidth: number;
    maxHeight: number;
  }>({
    top: 0,
    left: 0,
    minWidth: 160,
    maxHeight: 320,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = () => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const desiredHeight = Math.min(340, Math.max(56, options.length * 40 + 12));
    const openAbove = spaceBelow < Math.min(desiredHeight, 220) && spaceAbove > spaceBelow;
    const availableHeight = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(340, availableHeight));
    const renderedHeight = Math.min(desiredHeight, maxHeight);
    const top = openAbove
      ? Math.max(8, rect.top - renderedHeight - 4)
      : Math.max(8, rect.bottom + 2);
    const minWidth = Math.max(150, rect.width);
    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - minWidth - 8),
    );
    setMenuPos({ top, left, minWidth, maxHeight });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();

    // Bring the currently selected option into view inside the dropdown
    const frame = window.requestAnimationFrame(() => {
      const selectedBtn = menuRef.current?.querySelector('[aria-selected="true"]');
      if (selectedBtn instanceof HTMLElement) {
        selectedBtn.scrollIntoView({ block: 'nearest' });
      }
    });

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (menuRef.current && target && menuRef.current.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleResize = () => setOpen(false);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, options.length]);

  return (
    <div
      ref={containerRef}
      style={{
        width: widthPercent,
        backgroundColor: bgColor,
        borderColor,
      }}
      className="relative flex items-stretch border-r border-b focus-within:z-10 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--color-primary)]"
    >
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        style={{ color: textColor }}
        className="w-full min-w-0 bg-transparent pl-2 pr-0.5 py-2.5 text-[13px] leading-snug outline-none placeholder:opacity-45"
      />
      <button
        type="button"
        aria-label={dropdownAriaLabel}
        aria-expanded={open}
        onClick={() => {
          if (!open) updateMenuPosition();
          setOpen((prev) => !prev);
        }}
        style={{ color: textColor }}
        className="flex w-6 shrink-0 items-center justify-center opacity-70 transition hover:bg-black/10 hover:opacity-100 cursor-pointer"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              minWidth: menuPos.minWidth,
              maxWidth: 'calc(100vw - 16px)',
              maxHeight: menuPos.maxHeight,
              WebkitOverflowScrolling: 'touch',
            }}
            className="z-50 overflow-y-auto overscroll-contain rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] py-1 shadow-xl"
          >
            {options.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings();
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium text-[var(--color-primary)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span>Agregar opciones en Configuración</span>
              </button>
            ) : (
              options.map((option) => {
                const isSelected = value.trim() === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setOpen(false);
                      onOptionSelect(option);
                    }}
                    className={`block w-full px-3 py-2 text-left text-sm transition hover:bg-[var(--color-surface-subtle)] cursor-pointer ${
                      isSelected
                        ? 'font-bold text-[var(--color-primary)]'
                        : 'font-normal text-[var(--color-ink)]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })
            )}
          </div>,
          document.body,
        )}
    </div>
  );
};

export const EditorScreen: React.FC<EditorScreenProps> = ({
  planillaWithRows,
  rows,
  dropdownLists,
  groupDraft,
  weekDraft,
  onGroupChange,
  onWeekChange,
  onApplyNextWeek,
  onRowFieldChange,
  onToggleRowEnabled,
  onSortRows,
  onAddRow,
  onDeleteRow,
  onOpenSettings,
  onCreateNewSheet,
}) => {
  if (!planillaWithRows) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <Table2 className="mb-3 h-14 w-14 text-[var(--color-primary)] opacity-90" />
        <h2 className="font-display text-xl font-bold text-[var(--color-ink)]">
          Sin planillas guardadas
        </h2>
        <p className="mt-1.5 max-w-xs text-sm text-[var(--color-ink-muted)]">
          Creá tu primera planilla para organizar la semana.
        </p>
        <button
          type="button"
          onClick={onCreateNewSheet}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-on-primary)] shadow-sm transition hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Crear planilla
        </button>
      </div>
    );
  }

  const style = getTableStyleById(planillaWithRows.planilla.styleId);
  const disabledCount = rows.filter((r) => r.enabled === false).length;
  const countBase = rows.length === 1 ? '1 renglón' : `${rows.length} renglones`;
  const countText =
    disabledCount > 0
      ? `${countBase} (${disabledCount} ${disabledCount === 1 ? 'apagado' : 'apagados'})`
      : countBase;

  const handleRowBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      onSortRows();
    }
  };

  return (
    <div className="h-full overflow-y-auto px-3.5 pb-24 pt-3 lg:px-5 lg:pb-8">
      <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3">
        {/* Styled Header Banner */}
        <div
          style={{
            backgroundColor: style.bannerColor,
            color: style.bannerTextColor,
            borderColor: `${style.borderColor}59`,
          }}
          className="flex min-h-[50px] items-center gap-2 rounded-lg border px-3 py-1.5 shadow-sm"
        >
          <input
            type="text"
            value={groupDraft}
            onChange={(e) => onGroupChange(e.target.value)}
            placeholder="Ej: GRUPO 2:"
            aria-label="Grupo"
            style={{ color: style.bannerTextColor, WebkitTextStroke: '0.4px currentColor' }}
            className="w-[34%] min-w-0 bg-transparent font-display text-[15px] font-extrabold uppercase tracking-wide outline-none placeholder:opacity-60"
          />
          <input
            type="text"
            value={weekDraft}
            onChange={(e) => onWeekChange(e.target.value)}
            placeholder="Ej: semana del 21 al 27 diciembre"
            aria-label="Semana o subtítulo"
            style={{ color: style.bannerTextColor }}
            className="w-[68%] min-w-0 bg-transparent text-sm font-bold outline-none placeholder:opacity-60"
          />
          <button
            type="button"
            onClick={onApplyNextWeek}
            title="Usar próximo lunes"
            aria-label="Próx. lunes"
            style={{ color: style.bannerTextColor }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition hover:bg-black/10 cursor-pointer"
          >
            <CalendarPlus className="h-5 w-5" />
          </button>
        </div>

        {/* Compact Utility Strip */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <p className="truncate text-xs text-[var(--color-ink-muted)]">
            {countText} · Se ordena solo por día y hora
          </p>
          {rows.length > 1 && (
            <button
              type="button"
              onClick={onSortRows}
              title="Ordenar por día y hora"
              aria-label="Ordenar por día y hora"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--color-primary)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
            >
              <ArrowDownUp className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Original-Format Editable Spreadsheet Grid */}
        <div className="overflow-x-auto rounded-sm pb-1">
          <div className="min-w-[596px] w-full">
            {/* Table Header Row */}
            <div className="flex w-full items-stretch">
              <div
                title="Activar o apagar renglones temporalmente"
                className="flex w-8 shrink-0 items-center justify-center pr-1 text-[10px] font-bold uppercase text-[var(--color-ink-muted)]"
              />
              <div
                className="flex flex-1 items-stretch border-l border-t"
                style={{ borderColor: style.borderColor }}
              >
                {[
                  { label: TABLE_HEADERS[0], w: '9%' },
                  { label: TABLE_HEADERS[1], w: '13.5%' },
                  { label: TABLE_HEADERS[2], w: '32%' },
                  { label: TABLE_HEADERS[3], w: '27.5%' },
                  { label: TABLE_HEADERS[4], w: '18%' },
                ].map((col) => (
                  <div
                    key={col.label}
                    style={{
                      width: col.w,
                      backgroundColor: style.headerBgColor,
                      color: style.headerTextColor,
                      borderColor: style.borderColor,
                    }}
                    className="flex min-h-[38px] items-center border-r border-b px-1.5 py-2 text-[11px] font-bold tracking-wide font-display"
                  >
                    <span className="truncate">{col.label}</span>
                  </div>
                ))}
              </div>
              <div className="w-11 shrink-0" />
            </div>

            {/* Data Rows */}
            {rows.length === 0 ? (
              <div className="flex w-full items-stretch">
                <div className="w-8 shrink-0" />
                <div
                  style={{
                    backgroundColor: style.rowEvenBgColor,
                    color: style.cellTextColor,
                    borderColor: style.borderColor,
                  }}
                  className="flex-1 border border-t-0 px-3.5 py-4 text-xs opacity-70"
                >
                  Todavía no hay renglones
                </div>
                <div className="w-11 shrink-0" />
              </div>
            ) : (
              rows.map((row, index) => {
                const rowBg = index % 2 === 0 ? style.rowEvenBgColor : style.rowOddBgColor;
                const isEnabled = row.enabled !== false;
                return (
                  <div
                    key={row.id}
                    onBlur={handleRowBlur}
                    className="flex w-full items-stretch"
                  >
                    {/* Enable / Disable row tick */}
                    <div className="flex w-8 shrink-0 items-center justify-center pr-1">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={() => onToggleRowEnabled(row.id)}
                        title={
                          isEnabled
                            ? 'Apagar renglón temporalmente (no sale en la imagen)'
                            : 'Volver a mostrar este renglón en la imagen'
                        }
                        aria-label={
                          isEnabled
                            ? `Apagar renglón ${index + 1}`
                            : `Activar renglón ${index + 1}`
                        }
                        className="h-4 w-4 cursor-pointer rounded accent-[var(--color-primary)]"
                      />
                    </div>

                    <div
                      className={`flex min-h-[46px] flex-1 items-stretch border-l transition-opacity ${
                        isEnabled ? '' : 'opacity-45 line-through'
                      }`}
                      style={{ borderColor: style.borderColor }}
                    >
                      {/* DIA */}
                      <div
                        style={{
                          width: '9%',
                          backgroundColor: rowBg,
                          borderColor: style.borderColor,
                        }}
                        className="flex items-stretch border-r border-b focus-within:z-10 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--color-primary)]"
                      >
                        <input
                          type="text"
                          value={row.day.toUpperCase()}
                          placeholder="LUN"
                          aria-label={`Día renglón ${index + 1}`}
                          onChange={(e) =>
                            onRowFieldChange(row.id, 'day', e.target.value.toUpperCase())
                          }
                          style={{ color: style.cellTextColor }}
                          className="w-full min-w-0 bg-transparent px-1.5 py-2.5 text-[13px] font-bold uppercase leading-snug outline-none placeholder:opacity-45"
                        />
                      </div>

                      {/* HORA */}
                      <DropdownTextCell
                        value={row.time}
                        placeholder="9:00"
                        options={dropdownLists.hours}
                        ariaLabel={`Hora renglón ${index + 1}`}
                        dropdownAriaLabel="Elegir hora de la lista"
                        widthPercent="13.5%"
                        bgColor={rowBg}
                        textColor={style.cellTextColor}
                        borderColor={style.borderColor}
                        onChange={(v) => onRowFieldChange(row.id, 'time', v)}
                        onOptionSelect={(selectedHour) => {
                          onRowFieldChange(row.id, 'time', selectedHour);
                          setTimeout(() => onSortRows(), 0);
                        }}
                        onOpenSettings={onOpenSettings}
                      />

                      {/* LUGAR */}
                      <DropdownTextCell
                        value={row.place}
                        placeholder="Lugar"
                        options={dropdownLists.places}
                        ariaLabel={`Lugar renglón ${index + 1}`}
                        dropdownAriaLabel="Elegir lugar de la lista"
                        widthPercent="32%"
                        bgColor={rowBg}
                        textColor={style.cellTextColor}
                        borderColor={style.borderColor}
                        onChange={(v) => onRowFieldChange(row.id, 'place', v)}
                        onOptionSelect={(selectedPlace) =>
                          onRowFieldChange(row.id, 'place', selectedPlace)
                        }
                        onOpenSettings={onOpenSettings}
                      />

                      {/* ENCARGADO */}
                      <DropdownTextCell
                        value={row.leader}
                        placeholder="Nombre"
                        options={dropdownLists.leaders}
                        ariaLabel={`Encargado renglón ${index + 1}`}
                        dropdownAriaLabel="Elegir encargado de la lista"
                        widthPercent="27.5%"
                        bgColor={rowBg}
                        textColor={style.cellTextColor}
                        borderColor={style.borderColor}
                        onChange={(v) => onRowFieldChange(row.id, 'leader', v)}
                        onOptionSelect={(selectedLeader) =>
                          onRowFieldChange(row.id, 'leader', selectedLeader)
                        }
                        onOpenSettings={onOpenSettings}
                      />

                      {/* TERRITORIO */}
                      <div
                        style={{
                          width: '18%',
                          backgroundColor: rowBg,
                          borderColor: style.borderColor,
                        }}
                        className="flex items-stretch border-r border-b focus-within:z-10 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--color-primary)]"
                      >
                        <input
                          type="text"
                          value={row.territory}
                          placeholder="Ej: 1, 3"
                          aria-label={`Territorio renglón ${index + 1}`}
                          onChange={(e) =>
                            onRowFieldChange(row.id, 'territory', e.target.value)
                          }
                          style={{ color: style.cellTextColor }}
                          className="w-full min-w-0 bg-transparent px-2 py-2.5 text-[13px] leading-snug outline-none placeholder:opacity-45"
                        />
                      </div>
                    </div>

                    {/* Delete row button */}
                    <div className="flex w-11 shrink-0 items-center justify-center pl-1">
                      <button
                        type="button"
                        onClick={() => onDeleteRow(row.id)}
                        title="Eliminar renglón"
                        aria-label={`Eliminar renglón ${index + 1}`}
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

        {/* Inline Add Row Button */}
        <button
          type="button"
          onClick={onAddRow}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
        >
          <Plus className="h-4 w-4" />
          Agregar renglón
        </button>
      </div>
    </div>
  );
};
