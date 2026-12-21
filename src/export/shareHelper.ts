export type ShareOutcome =
  | 'shared'
  | 'downloaded_with_caption'
  | 'downloaded'
  | 'cancelled'
  | 'failed';

export function downloadPngBlob(blob: Blob, fileName?: string): boolean {
  try {
    const resolvedName = fileName ?? `planilla_${Date.now()}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = resolvedName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text.trim()) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function sharePngImage(
  blob: Blob,
  caption: string,
): Promise<ShareOutcome> {
  const fileName = `planilla_${Date.now()}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  // Use native Web Share API with files (mobile Android/iOS opens WhatsApp directly)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        text: caption.trim() || undefined,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to download fallback
    }
  }

  // Fallback for desktop browsers without file sharing support
  const downloaded = downloadPngBlob(blob, fileName);
  if (!downloaded) return 'failed';

  const copied = caption.trim() ? await copyTextSafely(caption.trim()) : false;
  return copied ? 'downloaded_with_caption' : 'downloaded';
}
