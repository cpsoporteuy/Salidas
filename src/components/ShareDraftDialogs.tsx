import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  buildEmailShareUrl,
  buildPlanillaDisplayLabel,
  buildSharePlanillaUrl,
  buildWhatsAppShareUrl,
  downloadSharedPlanillaFile,
  SharedPlanillaPayload,
} from '../export/shareDraftHelper';
import { copyTextSafely } from '../export/shareHelper';
import { getExportFontSize, getTableStyleById } from '../types/planilla';

function buildDesignSummaryItems(payload: SharedPlanillaPayload): string[] {
  const style = getTableStyleById(payload.planilla.styleId);
  const fontSize = getExportFontSize(payload.design.fontSizeId);
  const items: string[] = [
    `Color ${style.label}`,
    `Letra ${fontSize.label}`,
    payload.planilla.showTitleBanner ? 'Con encabezado' : 'Sin encabezado',
  ];
  if (payload.design.boldBorders) {
    items.push('Bordes marcados');
  }
  if (payload.design.footerNote.trim()) {
    items.push('Con nota al pie');
  }
  return items;
}

interface ShareDraftDialogProps {
  payload: SharedPlanillaPayload;
  onNotify: (message: string) => void;
  onDismiss: () => void;
}

export const ShareDraftDialog: React.FC<ShareDraftDialogProps> = ({
  payload,
  onNotify,
  onDismiss,
}) => {
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => buildSharePlanillaUrl(payload), [payload]);
  const waUrl = useMemo(() => buildWhatsAppShareUrl(payload, shareUrl), [payload, shareUrl]);
  const emailUrl = useMemo(() => buildEmailShareUrl(payload, shareUrl), [payload, shareUrl]);
  const style = getTableStyleById(payload.planilla.styleId);
  const title = buildPlanillaDisplayLabel(payload);
  const rowCountLabel =
    payload.rows.length === 1 ? '1 renglón' : `${payload.rows.length} renglones`;
  const designItems = useMemo(() => buildDesignSummaryItems(payload), [payload]);
  const isLongUrl = shareUrl.length > 3500;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onDismiss]);

  const handleCopyLink = async () => {
    const ok = await copyTextSafely(shareUrl);
    if (ok) {
      setCopied(true);
      onNotify('Enlace editable copiado al portapapeles');
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      onNotify('No se pudo copiar el enlace.');
    }
  };

  const handleDownloadFile = () => {
    const ok = downloadSharedPlanillaFile(payload);
    onNotify(
      ok
        ? 'Archivo editable descargado (.json)'
        : 'No se pudo descargar el archivo de la planilla.',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-draft-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="share-draft-title"
                className="font-display text-lg font-bold leading-tight text-[var(--color-ink)]"
              >
                Compartir borrador editable
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Quien lo abra recupera los mismos datos y diseño
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Card */}
        <div className="mt-4 flex overflow-hidden rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-canvas)]">
          <div
            className="w-2 shrink-0 self-stretch"
            style={{ backgroundColor: style.bannerColor }}
          />
          <div className="min-w-0 flex-1 px-3.5 py-2.5">
            <p className="truncate font-display text-sm font-bold text-[var(--color-ink)]">
              {title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
              {rowCountLabel} · {designItems.join(' · ')}
            </p>
          </div>
        </div>

        {isLongUrl && (
          <p className="mt-3 rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Esta planilla tiene bastante contenido y el enlace resultó extenso. Si no abre completo
            en tu correo o WhatsApp, descargá el archivo (.json) y envialo adjunto.
          </p>
        )}

        {/* Primary Channels: WhatsApp & Email */}
        <div className="mt-4 flex flex-col gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--color-share-green)] px-4 font-display text-sm font-bold text-[var(--color-on-share-green)] shadow-xs transition hover:opacity-92"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Enviar por WhatsApp</span>
          </a>

          <a
            href={emailUrl}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--color-primary)] px-4 font-display text-sm font-bold text-[var(--color-on-primary)] shadow-xs transition hover:opacity-92"
          >
            <Mail className="h-5 w-5" />
            <span>Enviar por correo</span>
          </a>
        </div>

        {/* Utility Actions: Copy Link & Download JSON */}
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[var(--color-share-green)]" />
                <span>Enlace copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copiar enlace</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadFile}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            <FileDown className="h-4 w-4" />
            <span>Descargar (.json)</span>
          </button>
        </div>

        <p className="mt-3.5 text-center text-[11px] leading-snug text-[var(--color-ink-muted)]">
          Si enviás por correo, podés adjuntar el archivo descargado como respaldo. El destinatario
          también puede importarlo desde Planillas guardadas.
        </p>
      </div>
    </div>
  );
};

interface ImportSharedPlanillaDialogProps {
  payload: SharedPlanillaPayload;
  onConfirm: () => void;
  onDismiss: () => void;
}

export const ImportSharedPlanillaDialog: React.FC<ImportSharedPlanillaDialogProps> = ({
  payload,
  onConfirm,
  onDismiss,
}) => {
  const style = getTableStyleById(payload.planilla.styleId);
  const title = buildPlanillaDisplayLabel(payload);
  const rowCountLabel =
    payload.rows.length === 1 ? '1 renglón' : `${payload.rows.length} renglones`;
  const designItems = useMemo(() => buildDesignSummaryItems(payload), [payload]);
  const previewRows = payload.rows.slice(0, 4);
  const extraCount = payload.rows.length - previewRows.length;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onDismiss]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-draft-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 shadow-2xl"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h3
              id="import-draft-title"
              className="font-display text-lg font-bold leading-tight text-[var(--color-ink)]"
            >
              Planilla compartida recibida
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Se agregará como una planilla nueva sin borrar las tuyas
            </p>
          </div>
        </div>

        {/* Incoming Preview Card */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-canvas)]">
          <div
            className="flex items-center justify-between px-3.5 py-2"
            style={{ backgroundColor: style.bannerColor, color: style.bannerTextColor }}
          >
            <span className="truncate font-display text-sm font-extrabold">
              {payload.planilla.groupName.trim() || 'Planilla sin título'}
            </span>
            <span className="ml-2 shrink-0 text-[11px] font-semibold opacity-90">
              {rowCountLabel}
            </span>
          </div>
          <div className="px-3.5 py-2.5">
            {payload.planilla.weekLabel.trim() && (
              <p className="text-xs font-medium text-[var(--color-ink)]">
                {payload.planilla.weekLabel}
              </p>
            )}
            <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
              Diseño: {designItems.join(' · ')}
            </p>

            {previewRows.length > 0 && (
              <div className="mt-2.5 space-y-1 border-t border-[var(--color-border-hairline)] pt-2">
                {previewRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs text-[var(--color-ink)]"
                  >
                    <span className="w-10 shrink-0 font-bold">{row.day || '—'}</span>
                    <span className="w-12 shrink-0 text-[var(--color-ink-muted)]">
                      {row.time || '—'}
                    </span>
                    <span className="truncate text-[var(--color-ink-muted)]">
                      {[row.place, row.leader, row.territory].filter(Boolean).join(' · ') ||
                        '(sin completar)'}
                    </span>
                  </div>
                ))}
                {extraCount > 0 && (
                  <p className="pt-0.5 text-[11px] text-[var(--color-ink-muted)]">
                    y {extraCount} {extraCount === 1 ? 'renglón más' : 'renglones más'}…
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--color-ink-muted)]">
          Al cargar “{title}”, también se aplicarán sus opciones de diseño (color, tamaño de letra,
          bordes y nota al pie).
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--color-ink-muted)] transition hover:bg-[var(--color-surface-subtle)] cursor-pointer font-display"
          >
            Descartar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-[var(--color-on-primary)] transition hover:opacity-90 cursor-pointer font-display"
          >
            Cargar planilla
          </button>
        </div>
      </div>
    </div>
  );
};
