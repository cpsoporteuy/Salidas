import {
  ExportFontSizeOption,
  getTableStyleById,
  PlanillaWithRows,
  TABLE_HEADERS,
} from '../types/planilla';
import { sortRows } from '../utils/sorter';

export interface ExportRenderOptions {
  boldBorders: boolean;
  fontSize: ExportFontSizeOption;
  footerNote: string;
}

const OUTPUT_WIDTH_PX = 1600;
const OUTER_MARGIN_PX = 44;
const BANNER_BOTTOM_GAP_PX = 34;
const FOOTER_TOP_GAP_PX = 24;
const CELL_HORIZONTAL_PAD_PX = 18;
const HEADER_HORIZONTAL_PAD_PX = 14;
const CELL_VERTICAL_PAD_PX = 20;
const MIN_HEADER_HEIGHT_PX = 86;
const MIN_ROW_HEIGHT_PX = 88;
const COLUMN_WEIGHTS = [0.095, 0.118, 0.317, 0.27, 0.2] as const;

interface WrappedText {
  lines: string[];
  lineHeight: number;
  height: number;
  maxLineWidth: number;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  fontSizePx: number,
  maxWidth: number,
): WrappedText {
  const safeMaxWidth = Math.max(1, maxWidth);
  const lineHeight = fontSizePx * 1.18 + 2;
  ctx.font = font;

  const trimmed = text;
  if (!trimmed) {
    return { lines: [], lineHeight, height: 0, maxLineWidth: 0 };
  }

  const paragraphs = trimmed.split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push('');
      continue;
    }
    const words = paragraph.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= safeMaxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }
        // Handle single words wider than column width
        if (ctx.measureText(word).width <= safeMaxWidth) {
          currentLine = word;
        } else {
          let chunk = '';
          for (const char of word) {
            const testChunk = chunk + char;
            if (chunk && ctx.measureText(testChunk).width > safeMaxWidth) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk = testChunk;
            }
          }
          currentLine = chunk;
        }
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  let maxLineWidth = 0;
  for (const line of lines) {
    const w = ctx.measureText(line).width;
    if (w > maxLineWidth) maxLineWidth = w;
  }

  const height = lines.length * lineHeight;
  return { lines, lineHeight, height, maxLineWidth };
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  wrapped: WrappedText,
  font: string,
  color: string,
  x: number,
  topY: number,
  extraBoldStrokePx = 0,
): void {
  if (wrapped.lines.length === 0) return;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  if (extraBoldStrokePx > 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = extraBoldStrokePx;
    ctx.lineJoin = 'round';
  }

  wrapped.lines.forEach((line, idx) => {
    const centerY = topY + idx * wrapped.lineHeight + wrapped.lineHeight / 2;
    if (extraBoldStrokePx > 0) {
      ctx.strokeText(line, x, centerY);
    }
    ctx.fillText(line, x, centerY);
  });
}

let fontsPromise: Promise<void> | null = null;

function ensureFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return Promise.resolve();
  }
  if (!fontsPromise) {
    fontsPromise = Promise.allSettled([
      document.fonts.load('700 46px "Plus Jakarta Sans"'),
      document.fonts.load('800 46px "Plus Jakarta Sans"'),
      document.fonts.load('400 38px "Inter"'),
      document.fonts.load('700 38px "Inter"'),
    ]).then(() => undefined);
  }
  return fontsPromise;
}

export interface RenderedPlanillaImage {
  dataUrl: string;
  width: number;
  height: number;
  toBlob: () => Promise<Blob | null>;
}

export async function renderPlanillaImage(
  planillaWithRows: PlanillaWithRows,
  options: ExportRenderOptions,
): Promise<RenderedPlanillaImage> {
  await ensureFontsLoaded();

  const { planilla } = planillaWithRows;
  const rows = sortRows(planillaWithRows.rows).filter((row) => row.enabled !== false);
  const style = getTableStyleById(planilla.styleId);
  const scale = options.fontSize.multiplier;
  const borderWidthPx = options.boldBorders ? 4.6 : 2.8;

  const bannerSize = 46 * scale;
  const groupBannerSize = 48 * scale;
  const groupExtraBoldStroke = Math.max(1.5, groupBannerSize * 0.036);
  const targetHeaderSize = 36 * scale;
  const bodySize = 38 * scale;
  const footerSize = 32 * scale;

  const groupBannerFont = `800 ${groupBannerSize}px "Plus Jakarta Sans", Inter, sans-serif`;
  const bannerFont = `700 ${bannerSize}px "Plus Jakarta Sans", Inter, sans-serif`;
  const dayFont = `700 ${bodySize}px "Inter", system-ui, sans-serif`;
  const bodyFont = `400 ${bodySize}px "Inter", system-ui, sans-serif`;
  const footerFont = `400 ${footerSize}px "Inter", system-ui, sans-serif`;

  const contentWidth = OUTPUT_WIDTH_PX - OUTER_MARGIN_PX * 2;
  const colWidths = COLUMN_WEIGHTS.map((w) => contentWidth * w);

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_WIDTH_PX;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto de imagen.');
  }

  // Fit header font uniformly so every column title stays cleanly on 1 line (even at "Grande")
  let effectiveHeaderSize = targetHeaderSize;
  while (effectiveHeaderSize > 20) {
    ctx.font = `700 ${effectiveHeaderSize}px "Plus Jakarta Sans", Inter, sans-serif`;
    const allFit = TABLE_HEADERS.every((label, idx) => {
      const avail = Math.max(40, colWidths[idx] - HEADER_HORIZONTAL_PAD_PX * 2);
      return ctx.measureText(label).width <= avail;
    });
    if (allFit) break;
    effectiveHeaderSize -= 1;
  }
  const headerFont = `700 ${effectiveHeaderSize}px "Plus Jakarta Sans", Inter, sans-serif`;

  // Measure title banner
  const groupText = planilla.groupName.trim();
  const weekText = planilla.weekLabel.trim();
  const hasBanner = planilla.showTitleBanner && (groupText.length > 0 || weekText.length > 0);
  const bannerPaddingH = 26;
  const bannerPaddingV = 24;
  const bannerInnerW = Math.max(100, contentWidth - bannerPaddingH * 2);

  const groupMaxW = weekText
    ? Math.max(180, Math.floor(bannerInnerW * 0.36))
    : bannerInnerW;
  const groupLayout = groupText
    ? wrapText(ctx, groupText, groupBannerFont, groupBannerSize, groupMaxW - groupExtraBoldStroke)
    : null;
  const measuredGroupWidth = groupLayout ? groupLayout.maxLineWidth + groupExtraBoldStroke : 0;
  const bannerGapBetween = groupText && weekText ? 36 : 0;
  const weekMaxW = Math.max(180, Math.floor(bannerInnerW - measuredGroupWidth - bannerGapBetween));
  const weekLayout = weekText
    ? wrapText(ctx, weekText, bannerFont, bannerSize, weekMaxW)
    : null;

  const bannerHeight = hasBanner
    ? Math.max(
        104,
        Math.max(groupLayout?.height ?? 0, weekLayout?.height ?? 0) + bannerPaddingV * 2,
      )
    : 0;

  // Measure header row (guaranteed single line per title)
  const headerLayouts = TABLE_HEADERS.map((label, idx) => {
    const maxW = Math.max(40, colWidths[idx] - HEADER_HORIZONTAL_PAD_PX * 2);
    ctx.font = headerFont;
    const width = ctx.measureText(label).width;
    const lineHeight = effectiveHeaderSize * 1.18 + 2;
    return {
      lines: [label],
      lineHeight,
      height: lineHeight,
      maxLineWidth: Math.min(width, maxW),
    };
  });
  const headerHeight = Math.max(
    MIN_HEADER_HEIGHT_PX,
    Math.max(0, ...headerLayouts.map((l) => l.height)) + CELL_VERTICAL_PAD_PX * 2,
  );

  // Measure data rows (days always uppercase)
  const rowLayoutsList = rows.map((row) => {
    const values = [row.day.toUpperCase(), row.time, row.place, row.leader, row.territory];
    return values.map((text, idx) => {
      const maxW = Math.max(40, colWidths[idx] - CELL_HORIZONTAL_PAD_PX * 2);
      const font = idx === 0 ? dayFont : bodyFont;
      return wrapText(ctx, text, font, bodySize, maxW);
    });
  });

  const rowHeights = rowLayoutsList.map((layouts) => {
    const maxTextH = Math.max(0, ...layouts.map((l) => l.height));
    return Math.max(MIN_ROW_HEIGHT_PX, maxTextH + CELL_VERTICAL_PAD_PX * 2);
  });

  // Measure optional footer note
  const cleanFooter = options.footerNote.trim();
  const footerLayout = cleanFooter
    ? wrapText(ctx, cleanFooter, footerFont, footerSize, Math.max(100, contentWidth))
    : null;
  const footerSectionHeight = footerLayout ? FOOTER_TOP_GAP_PX + footerLayout.height : 0;

  const totalTableHeight = headerHeight + rowHeights.reduce((sum, h) => sum + h, 0);
  const totalHeight = Math.max(
    320,
    Math.ceil(
      OUTER_MARGIN_PX * 2 +
        (hasBanner ? bannerHeight + BANNER_BOTTOM_GAP_PX : 0) +
        totalTableHeight +
        footerSectionHeight,
    ),
  );

  // Resize canvas to final computed dimensions
  canvas.width = OUTPUT_WIDTH_PX;
  canvas.height = totalHeight;

  // White paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, OUTPUT_WIDTH_PX, totalHeight);

  let cursorY = OUTER_MARGIN_PX;
  const leftX = OUTER_MARGIN_PX;
  const rightX = OUTER_MARGIN_PX + contentWidth;

  // Draw banner
  if (hasBanner) {
    ctx.fillStyle = style.bannerColor;
    ctx.fillRect(leftX, cursorY, contentWidth, bannerHeight);
    if (groupLayout) {
      const gy = cursorY + (bannerHeight - groupLayout.height) / 2;
      drawWrappedText(
        ctx,
        groupLayout,
        groupBannerFont,
        style.bannerTextColor,
        leftX + bannerPaddingH,
        gy,
        groupExtraBoldStroke,
      );
    }
    if (weekLayout) {
      const wx =
        leftX + bannerPaddingH + (groupLayout ? measuredGroupWidth + bannerGapBetween : 0);
      const wy = cursorY + (bannerHeight - weekLayout.height) / 2;
      drawWrappedText(ctx, weekLayout, bannerFont, style.bannerTextColor, wx, wy);
    }
    cursorY += bannerHeight + BANNER_BOTTOM_GAP_PX;
  }

  const tableTopY = cursorY;

  // Draw header background + text
  ctx.fillStyle = style.headerBgColor;
  ctx.fillRect(leftX, cursorY, contentWidth, headerHeight);
  let colX = leftX;
  headerLayouts.forEach((layout, idx) => {
    const ty = cursorY + (headerHeight - layout.height) / 2;
    drawWrappedText(
      ctx,
      layout,
      headerFont,
      style.headerTextColor,
      colX + HEADER_HORIZONTAL_PAD_PX,
      ty,
    );
    colX += colWidths[idx];
  });
  cursorY += headerHeight;

  // Draw rows
  rowLayoutsList.forEach((layouts, rowIdx) => {
    const rHeight = rowHeights[rowIdx];
    ctx.fillStyle = rowIdx % 2 === 0 ? style.rowEvenBgColor : style.rowOddBgColor;
    ctx.fillRect(leftX, cursorY, contentWidth, rHeight);
    let cellX = leftX;
    layouts.forEach((layout, colIdx) => {
      const ty = cursorY + (rHeight - layout.height) / 2;
      drawWrappedText(
        ctx,
        layout,
        colIdx === 0 ? dayFont : bodyFont,
        style.cellTextColor,
        cellX + CELL_HORIZONTAL_PAD_PX,
        ty,
      );
      cellX += colWidths[colIdx];
    });
    cursorY += rHeight;
  });

  // Draw crisp grid borders
  const tableBottomY = cursorY;
  ctx.strokeStyle = style.borderColor;
  ctx.lineWidth = borderWidthPx;
  ctx.lineCap = 'square';

  ctx.beginPath();
  let lineY = tableTopY;
  ctx.moveTo(leftX, lineY);
  ctx.lineTo(rightX, lineY);

  lineY += headerHeight;
  ctx.moveTo(leftX, lineY);
  ctx.lineTo(rightX, lineY);

  for (const rh of rowHeights) {
    lineY += rh;
    ctx.moveTo(leftX, lineY);
    ctx.lineTo(rightX, lineY);
  }

  let lineX = leftX;
  ctx.moveTo(lineX, tableTopY);
  ctx.lineTo(lineX, tableBottomY);

  for (const cw of colWidths) {
    lineX += cw;
    ctx.moveTo(lineX, tableTopY);
    ctx.lineTo(lineX, tableBottomY);
  }
  ctx.stroke();

  // Draw optional footer note
  if (footerLayout) {
    drawWrappedText(
      ctx,
      footerLayout,
      footerFont,
      '#334155',
      leftX,
      tableBottomY + FOOTER_TOP_GAP_PX,
    );
  }

  const dataUrl = canvas.toDataURL('image/png');
  return {
    dataUrl,
    width: OUTPUT_WIDTH_PX,
    height: totalHeight,
    toBlob: () =>
      new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
      }),
  };
}
