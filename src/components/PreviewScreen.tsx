import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Table2,
  X,
} from 'lucide-react';
import { PlanillaWithRows } from '../types/planilla';

interface PreviewScreenProps {
  planillaWithRows: PlanillaWithRows | null;
  previewImageUrl: string | null;
  isRendering: boolean;
  isExporting: boolean;
  shareMessage: string;
  onShareMessageChange: (value: string) => void;
  onShareWhatsApp: () => void;
  onShareDraft: () => void;
  onShareOther: () => void;
  onSaveGallery: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.2;
const ZOOM_STEP = 0.5;

export const PreviewScreen: React.FC<PreviewScreenProps> = ({
  planillaWithRows,
  previewImageUrl,
  isRendering,
  isExporting,
  shareMessage,
  onShareMessageChange,
  onShareWhatsApp,
  onShareDraft,
  onShareOther,
  onSaveGallery,
}) => {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });
  const pinchRef = useRef<{
    initialDistance: number;
    initialScale: number;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [planillaWithRows?.planilla.id]);

  const clampOffset = (x: number, y: number, currentScale: number) => {
    const el = containerRef.current;
    if (currentScale <= 1 || !el) return { x: 0, y: 0 };
    const maxX = ((currentScale - 1) * el.clientWidth) / 2;
    const maxY = ((currentScale - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const applyScale = (next: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    setScale(clamped);
    setOffset((prev) =>
      clamped <= 1.01 ? { x: 0, y: 0 } : clampOffset(prev.x, prev.y, clamped),
    );
  };

  const handleDoubleClick = () => {
    if (scale > 1.2) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    } else {
      setScale(DOUBLE_TAP_ZOOM);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && scale <= 1 && e.deltaY > 0) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    applyScale(scale + delta);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        handleDoubleClick();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;
    }
    if (scale <= 1.01) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setOffset(
      clampOffset(dragStateRef.current.originX + dx, dragStateRef.current.originY + dy, scale),
    );
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current = {
        initialDistance: Math.hypot(dx, dy),
        initialScale: scale,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const distance = Math.hypot(dx, dy);
      if (pinchRef.current.initialDistance > 0) {
        applyScale(pinchRef.current.initialScale * (distance / pinchRef.current.initialDistance));
      }
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  if (!planillaWithRows) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <Table2 className="mb-2 h-12 w-12 text-[var(--color-ink-muted)]" />
        <p className="font-display text-base font-semibold text-[var(--color-ink)]">
          Sin planillas guardadas
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center overflow-y-auto px-3.5 py-2.5 lg:px-5">
      <div className="flex h-full min-h-[520px] w-full max-w-[720px] flex-col gap-2.5">
        {/* Zoomable Preview Card */}
        <div
          ref={containerRef}
          onDoubleClick={handleDoubleClick}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className={`relative flex min-h-[260px] flex-1 select-none items-center justify-center overflow-hidden rounded-2xl border border-[var(--color-border-hairline)] bg-white shadow-sm ${
            scale > 1.01 ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-zoom-in'
          }`}
        >
          {previewImageUrl ? (
            <img
              src={previewImageUrl}
              alt="Vista previa de la planilla semanal lista para compartir"
              draggable={false}
              style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                transition: dragStateRef.current.active ? 'none' : 'transform 120ms ease-out',
              }}
              className="max-h-full max-w-full object-contain pointer-events-none"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#235586]" />
              <span className="text-xs font-medium">Generando imagen…</span>
            </div>
          )}

          {isRendering && previewImageUrl && (
            <div className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 shadow">
              <Loader2 className="h-4 w-4 animate-spin text-[#235586]" />
            </div>
          )}

          {/* Floating Zoom Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 right-3 flex items-center gap-0.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-1.5 py-1 shadow-md backdrop-blur-sm"
          >
            <button
              type="button"
              disabled={scale <= MIN_ZOOM}
              onClick={() => applyScale(scale - ZOOM_STEP)}
              aria-label="Alejar"
              title="Alejar"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[42px] text-center text-xs font-semibold text-[var(--color-ink)]">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              disabled={scale >= MAX_ZOOM}
              onClick={() => applyScale(scale + ZOOM_STEP)}
              aria-label="Acercar"
              title="Acercar"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
            {scale > 1.01 && (
              <button
                type="button"
                onClick={() => {
                  setScale(1);
                  setOffset({ x: 0, y: 0 });
                }}
                aria-label="Restablecer zoom"
                title="Restablecer zoom"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[var(--color-ink-muted)]">
          Pellizcá, tocá dos veces o usá + / − para hacer zoom
        </p>

        {/* Optional WhatsApp Footer Caption */}
        <div className="relative">
          <label
            htmlFor="share-caption-input"
            className="mb-1 block text-xs font-medium text-[var(--color-ink-muted)]"
          >
            Mensaje al pie para WhatsApp (opcional)
          </label>
          <div className="relative flex items-center">
            <textarea
              id="share-caption-input"
              rows={2}
              value={shareMessage}
              onChange={(e) => onShareMessageChange(e.target.value)}
              placeholder="Escribí un texto para enviar debajo de la imagen…"
              className="w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 pr-10 text-sm text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-ink-muted)]/60 focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
            />
            {shareMessage && (
              <button
                type="button"
                onClick={() => onShareMessageChange('')}
                aria-label="Borrar mensaje"
                title="Borrar mensaje"
                className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Big Prominent WhatsApp Share Button */}
        <button
          type="button"
          disabled={isExporting || !previewImageUrl}
          onClick={onShareWhatsApp}
          className="flex h-14 w-full shrink-0 items-center justify-center gap-2.5 rounded-xl bg-[var(--color-share-green)] px-5 font-display text-base font-bold text-[var(--color-on-share-green)] shadow-sm transition hover:opacity-92 disabled:opacity-50 cursor-pointer"
        >
          {isExporting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Share2 className="h-5 w-5" />
          )}
          <span>Compartir con WhatsApp</span>
        </button>

        {/* Secondary Export Actions */}
        <div className="flex shrink-0 gap-2.5">
          <button
            type="button"
            disabled={isExporting || !previewImageUrl}
            onClick={onSaveGallery}
            className="flex h-12 flex-[1.3] items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] disabled:opacity-50 cursor-pointer font-display"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span className="truncate">Guardar en galería</span>
          </button>
          <button
            type="button"
            disabled={isExporting || !previewImageUrl}
            onClick={onShareOther}
            className="flex h-12 flex-[0.9] items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] disabled:opacity-50 cursor-pointer font-display"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Otros</span>
          </button>
        </div>

        {/* Editable Draft Share Button (Data + Design via WhatsApp or Email) */}
        <button
          type="button"
          disabled={isExporting}
          onClick={onShareDraft}
          className="mb-1 flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-container)] px-4 font-display text-sm font-bold text-[var(--color-on-primary-container)] transition hover:opacity-92 disabled:opacity-50 cursor-pointer"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span className="truncate">Compartir borrador editable</span>
        </button>
      </div>
    </div>
  );
};
