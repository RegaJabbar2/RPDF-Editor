import React, {useEffect, useRef, useState} from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  Check,
  Copy,
  MessageSquare,
  Minus,
  Move,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnnotationTool,
  BlankPageTemplate,
  EditorMode,
  ExtractedTextItem,
  PaperTheme,
  PdfAnnotation,
  PlacedSignature,
  TextEditOverlay,
  WatermarkConfig,
} from '../types/pdf';
import {
  calculateCssFontSizePx,
  clampMovedTextBox,
  getFontFamilyCssStack,
  normalizeRect,
} from '../utils/pdfGeometry';
import {renderPdfPage} from '../utils/pdfEngine';

interface ActiveTextDrag {
  key: string;
  target: ExtractedTextItem | TextEditOverlay;
  kind: 'move' | 'resize';
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  curX: number;
  curY: number;
  curW: number;
  moved: boolean;
}

interface ActiveBoxDrag {
  id: string;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  widthRatio: number;
  heightRatio: number;
  curX: number;
  curY: number;
  moved: boolean;
}

interface PdfPageCanvasProps {
  pdfProxy: pdfjsLib.PDFDocumentProxy | null;
  sourcePageIndex: number; // -1 for inserted blank page
  blankTemplate?: BlankPageTemplate;
  displayPageNumber: number;
  totalPages: number;
  pageWidthPt: number;
  rotationDeg: number;
  renderWidthPx: number;
  paperTheme: PaperTheme;
  mode: EditorMode;
  snapToGrid?: boolean;
  activeAnnotationTool: AnnotationTool;
  annotationColor: string;
  annotationStroke: number;
  annotationDashed?: boolean;
  annotationOpacity?: number;
  activeStampText: string;
  watermark?: WatermarkConfig | null;
  extractedItems: ExtractedTextItem[];
  textEdits: TextEditOverlay[];
  annotations: PdfAnnotation[];
  signatures: PlacedSignature[];
  hasPendingSignature: boolean;
  pendingInsertImage?: {dataUrl: string; aspect: number} | null;
  highlightedItemIds: Set<string>;
  deletePageLabel: string;
  selectedTextId: string | null;
  inlineEditingTextId: string | null;
  isPlacingText: boolean;
  editLabels: {
    editInline: string;
    styleMore: string;
    duplicate: string;
    deleteOrReset: string;
  };
  onSelectTextBlock: (item: ExtractedTextItem | TextEditOverlay | null) => void;
  onStartInlineEdit: (item: ExtractedTextItem | TextEditOverlay) => void;
  onCommitInlineText: (id: string, nextText: string) => void;
  onCancelInlineEdit: () => void;
  onMoveOrResizeTextBlock: (
    item: ExtractedTextItem | TextEditOverlay,
    nextRect: {xRatio: number; yRatio: number; widthRatio?: number},
  ) => void;
  onAdjustSelectedFontSize: (deltaPt: number) => void;
  onOpenInspectorForSelected: () => void;
  onDuplicateSelectedText: () => void;
  onDeleteSelectedText: () => void;
  onPlaceNewTextAt: (pageIndex: number, xRatio: number, yRatio: number) => void;
  onAddAnnotation: (ann: PdfAnnotation) => void;
  onMoveAnnotation: (id: string, xRatio: number, yRatio: number) => void;
  onDeleteAnnotation: (id: string) => void;
  onPlaceInsertImageAt?: (pageIndex: number, xRatio: number, yRatio: number) => void;
  onPlaceSignatureAt: (pageIndex: number, xRatio: number, yRatio: number) => void;
  onMoveSignature: (id: string, xRatio: number, yRatio: number) => void;
  onDeleteSignature: (id: string) => void;
  onRequestNoteText: (pageIndex: number, xRatio: number, yRatio: number) => void;
  onDeleteThisPage: () => void;
}

export const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdfProxy,
  sourcePageIndex,
  blankTemplate = 'blank',
  displayPageNumber,
  totalPages,
  pageWidthPt,
  rotationDeg,
  renderWidthPx,
  paperTheme,
  mode,
  snapToGrid = false,
  activeAnnotationTool,
  annotationColor,
  annotationStroke,
  annotationDashed = false,
  annotationOpacity = 1,
  activeStampText,
  watermark,
  extractedItems,
  textEdits,
  annotations,
  signatures,
  hasPendingSignature,
  pendingInsertImage = null,
  highlightedItemIds,
  deletePageLabel,
  selectedTextId,
  inlineEditingTextId,
  isPlacingText,
  editLabels,
  onSelectTextBlock,
  onStartInlineEdit,
  onCommitInlineText,
  onCancelInlineEdit,
  onMoveOrResizeTextBlock,
  onAdjustSelectedFontSize,
  onOpenInspectorForSelected,
  onDuplicateSelectedText,
  onDeleteSelectedText,
  onPlaceNewTextAt,
  onAddAnnotation,
  onMoveAnnotation,
  onDeleteAnnotation,
  onPlaceInsertImageAt,
  onPlaceSignatureAt,
  onMoveSignature,
  onDeleteSignature,
  onRequestNoteText,
  onDeleteThisPage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [pageSize, setPageSize] = useState({
    width: renderWidthPx,
    height: Math.round(renderWidthPx * 1.414),
  });
  const [dragStart, setDragStart] = useState<{x: number; y: number} | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{x: number; y: number} | null>(null);
  const [penPoints, setPenPoints] = useState<Array<{x: number; y: number}>>([]);
  const [textDrag, setTextDrag] = useState<ActiveTextDrag | null>(null);
  const [sigDrag, setSigDrag] = useState<ActiveBoxDrag | null>(null);
  const [annDrag, setAnnDrag] = useState<ActiveBoxDrag | null>(null);
  const [inlineDraft, setInlineDraft] = useState('');
  const lastInitInlineIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (sourcePageIndex === -1 || !pdfProxy) {
        const w = renderWidthPx;
        const h = Math.round(renderWidthPx * 1.414);
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);

          if (blankTemplate === 'lined') {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1;
            const step = Math.max(18, Math.round(h / 28));
            for (let y = step * 2; y < h - step; y += step) {
              ctx.beginPath();
              ctx.moveTo(w * 0.07, y);
              ctx.lineTo(w * 0.93, y);
              ctx.stroke();
            }
            ctx.strokeStyle = '#fca5a5';
            ctx.beginPath();
            ctx.moveTo(w * 0.12, step);
            ctx.lineTo(w * 0.12, h - step);
            ctx.stroke();
          } else if (blankTemplate === 'grid') {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            const step = Math.max(16, Math.round(w / 24));
            for (let x = step; x < w - step; x += step) {
              ctx.beginPath();
              ctx.moveTo(x, step);
              ctx.lineTo(x, h - step);
              ctx.stroke();
            }
            for (let y = step; y < h - step; y += step) {
              ctx.beginPath();
              ctx.moveTo(step, y);
              ctx.lineTo(w - step, y);
              ctx.stroke();
            }
          }
        }
        if (!cancelled) setPageSize({width: w, height: h});
        return;
      }

      const {cssWidth, cssHeight} = await renderPdfPage(
        pdfProxy,
        sourcePageIndex + 1,
        canvas,
        renderWidthPx,
      );
      if (!cancelled) setPageSize({width: cssWidth, height: cssHeight});
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [pdfProxy, sourcePageIndex, blankTemplate, renderWidthPx]);

  const effectivePageIndex = sourcePageIndex === -1 ? displayPageNumber - 1 : sourcePageIndex;

  const pageTextEdits = textEdits.filter((e) => e.pageIndex === effectivePageIndex);
  const editedBySourceId = new Map<string, TextEditOverlay>();
  for (const e of pageTextEdits) {
    if (e.sourceItemId) editedBySourceId.set(e.sourceItemId, e);
  }
  const uneditedExtractedItems = extractedItems.filter((item) => !editedBySourceId.has(item.id));
  const pageAnnotations = annotations.filter((a) => a.pageIndex === effectivePageIndex);
  const pageSignatures = signatures.filter((s) => s.pageIndex === effectivePageIndex);

  useEffect(() => {
    if (!inlineEditingTextId) {
      lastInitInlineIdRef.current = null;
      return;
    }
    if (lastInitInlineIdRef.current === inlineEditingTextId) {
      return;
    }
    const matchingEdit = textEdits.find(
      (e) =>
        e.pageIndex === effectivePageIndex &&
        (e.id === inlineEditingTextId || e.sourceItemId === inlineEditingTextId),
    );
    if (matchingEdit) {
      lastInitInlineIdRef.current = inlineEditingTextId;
      setInlineDraft(matchingEdit.text);
      return;
    }
    const matchingExtracted = extractedItems.find((it) => it.id === inlineEditingTextId);
    if (matchingExtracted) {
      lastInitInlineIdRef.current = inlineEditingTextId;
      setInlineDraft(matchingExtracted.originalText);
    }
  }, [inlineEditingTextId, effectivePageIndex, textEdits, extractedItems]);

  const isPointerDrawingMode = mode === 'draw' || mode === 'annotate';

  const getRelativePoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return {x: 0.5, y: 0.5};
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getRelativePoint(e);
    if (mode === 'sign' && hasPendingSignature) {
      onPlaceSignatureAt(effectivePageIndex, pt.x, pt.y);
      return;
    }
    if (mode === 'editText') {
      if (isPlacingText) {
        onPlaceNewTextAt(effectivePageIndex, pt.x, pt.y);
      } else {
        onSelectTextBlock(null);
      }
      return;
    }
    if (!isPointerDrawingMode) return;
    if (activeAnnotationTool === 'note') {
      onRequestNoteText(effectivePageIndex, pt.x, pt.y);
      return;
    }
    if (activeAnnotationTool === 'stamp') {
      const w = 0.22;
      const h = 0.045;
      onAddAnnotation({
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageIndex: effectivePageIndex,
        type: 'stamp',
        color: annotationColor,
        strokeWidth: 2,
        xRatio: Math.max(0.02, Math.min(1 - w - 0.02, pt.x - w / 2)),
        yRatio: Math.max(0.02, Math.min(1 - h - 0.02, pt.y - h / 2)),
        widthRatio: w,
        heightRatio: h,
        stampText: activeStampText.trim() || 'APPROVED',
      });
      return;
    }
    if (activeAnnotationTool === 'checkmark') {
      const w = 0.055;
      const h = 0.04;
      onAddAnnotation({
        id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageIndex: effectivePageIndex,
        type: 'checkmark',
        color: annotationColor,
        strokeWidth: Math.max(2.5, annotationStroke),
        opacity: annotationOpacity,
        xRatio: Math.max(0.01, Math.min(1 - w - 0.01, pt.x - w / 2)),
        yRatio: Math.max(0.01, Math.min(1 - h - 0.01, pt.y - h / 2)),
        widthRatio: w,
        heightRatio: h,
      });
      return;
    }
    if (activeAnnotationTool === 'image') {
      if (pendingInsertImage && onPlaceInsertImageAt) {
        onPlaceInsertImageAt(effectivePageIndex, pt.x, pt.y);
      }
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart(pt);
    setDragCurrent(pt);
    if (activeAnnotationTool === 'pen') {
      setPenPoints([pt]);
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDrawingMode || !dragStart) return;
    const pt = getRelativePoint(e);
    setDragCurrent(pt);
    if (activeAnnotationTool === 'pen') {
      setPenPoints((prev) => [...prev, pt]);
    }
  };

  const handleOverlayPointerUp = () => {
    if (!isPointerDrawingMode || !dragStart || !dragCurrent) {
      setDragStart(null);
      setDragCurrent(null);
      setPenPoints([]);
      return;
    }

    const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    if (activeAnnotationTool === 'pen' && penPoints.length > 1) {
      onAddAnnotation({
        id,
        pageIndex: effectivePageIndex,
        type: 'pen',
        color: annotationColor,
        strokeWidth: annotationStroke,
        opacity: annotationOpacity,
        xRatio: 0,
        yRatio: 0,
        widthRatio: 1,
        heightRatio: 1,
        points: penPoints,
      });
    } else if (
      activeAnnotationTool === 'line' ||
      activeAnnotationTool === 'arrow' ||
      activeAnnotationTool === 'doubleArrow'
    ) {
      const dist = Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y);
      if (dist > 0.012) {
        onAddAnnotation({
          id,
          pageIndex: effectivePageIndex,
          type: activeAnnotationTool,
          color: annotationColor,
          strokeWidth: annotationStroke,
          dashed: annotationDashed,
          opacity: annotationOpacity,
          xRatio: Math.min(dragStart.x, dragCurrent.x),
          yRatio: Math.min(dragStart.y, dragCurrent.y),
          widthRatio: Math.abs(dragCurrent.x - dragStart.x),
          heightRatio: Math.abs(dragCurrent.y - dragStart.y),
          points: [dragStart, dragCurrent],
        });
      }
    } else if (
      activeAnnotationTool !== 'pen' &&
      activeAnnotationTool !== 'stamp' &&
      activeAnnotationTool !== 'checkmark' &&
      activeAnnotationTool !== 'note' &&
      activeAnnotationTool !== 'image'
    ) {
      const box = normalizeRect(dragStart.x, dragStart.y, dragCurrent.x, dragCurrent.y);
      if (box.widthRatio > 0.015 || box.heightRatio > 0.012) {
        onAddAnnotation({
          id,
          pageIndex: effectivePageIndex,
          type: activeAnnotationTool,
          color: activeAnnotationTool === 'whiteout' ? '#ffffff' : annotationColor,
          strokeWidth: annotationStroke,
          dashed: annotationDashed,
          opacity: annotationOpacity,
          ...box,
        });
      }
    }

    setDragStart(null);
    setDragCurrent(null);
    setPenPoints([]);
  };

  const startTextDrag = (
    e: React.PointerEvent<HTMLElement>,
    key: string,
    target: ExtractedTextItem | TextEditOverlay,
    kind: 'move' | 'resize',
  ) => {
    if (inlineEditingTextId === key) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setTextDrag({
      key,
      target,
      kind,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: target.xRatio,
      origY: target.yRatio,
      origW: target.widthRatio,
      origH: target.heightRatio,
      curX: target.xRatio,
      curY: target.yRatio,
      curW: target.widthRatio,
      moved: false,
    });
  };

  const moveTextDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!textDrag || pageSize.width === 0 || pageSize.height === 0) return;
    e.stopPropagation();
    const pxDist = Math.hypot(e.clientX - textDrag.startClientX, e.clientY - textDrag.startClientY);
    const hasMoved = textDrag.moved || pxDist > 4;
    if (!hasMoved) return;

    const dx = (e.clientX - textDrag.startClientX) / pageSize.width;
    const dy = (e.clientY - textDrag.startClientY) / pageSize.height;

    if (textDrag.kind === 'move') {
      const clamped = clampMovedTextBox(
        textDrag.origX + dx,
        textDrag.origY + dy,
        textDrag.origW,
        textDrag.origH,
        snapToGrid,
      );
      setTextDrag((prev) =>
        prev
          ? {
              ...prev,
              curX: clamped.xRatio,
              curY: clamped.yRatio,
              moved: true,
            }
          : null,
      );
    } else {
      const nextW = Math.max(0.06, Math.min(0.98 - textDrag.origX, textDrag.origW + dx));
      setTextDrag((prev) =>
        prev
          ? {
              ...prev,
              curW: nextW,
              moved: true,
            }
          : null,
      );
    }
  };

  const endTextDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!textDrag) return;
    e.stopPropagation();
    if (textDrag.moved) {
      onMoveOrResizeTextBlock(textDrag.target, {
        xRatio: textDrag.curX,
        yRatio: textDrag.curY,
        widthRatio: textDrag.curW,
      });
      onSelectTextBlock(textDrag.target);
    } else {
      if (e.detail >= 2) {
        onStartInlineEdit(textDrag.target);
      } else {
        onSelectTextBlock(textDrag.target);
      }
    }
    setTextDrag(null);
  };

  const startSigDrag = (e: React.PointerEvent<HTMLDivElement>, sig: PlacedSignature) => {
    if (mode !== 'sign') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSigDrag({
      id: sig.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: sig.xRatio,
      origY: sig.yRatio,
      widthRatio: sig.widthRatio,
      heightRatio: sig.heightRatio,
      curX: sig.xRatio,
      curY: sig.yRatio,
      moved: false,
    });
  };

  const moveSigDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sigDrag || pageSize.width === 0 || pageSize.height === 0) return;
    e.stopPropagation();
    const dx = (e.clientX - sigDrag.startClientX) / pageSize.width;
    const dy = (e.clientY - sigDrag.startClientY) / pageSize.height;
    const nextX = Math.max(0.01, Math.min(1 - sigDrag.widthRatio, sigDrag.origX + dx));
    const nextY = Math.max(0.01, Math.min(1 - sigDrag.heightRatio, sigDrag.origY + dy));
    setSigDrag((prev) =>
      prev ? {...prev, curX: nextX, curY: nextY, moved: true} : null,
    );
  };

  const endSigDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sigDrag) return;
    e.stopPropagation();
    if (sigDrag.moved) {
      onMoveSignature(sigDrag.id, sigDrag.curX, sigDrag.curY);
    }
    setSigDrag(null);
  };

  const startAnnDrag = (e: React.PointerEvent<HTMLDivElement>, ann: PdfAnnotation) => {
    if (!isPointerDrawingMode) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setAnnDrag({
      id: ann.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: ann.xRatio,
      origY: ann.yRatio,
      widthRatio: ann.widthRatio || 0.18,
      heightRatio: ann.heightRatio || 0.04,
      curX: ann.xRatio,
      curY: ann.yRatio,
      moved: false,
    });
  };

  const moveAnnDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!annDrag || pageSize.width === 0 || pageSize.height === 0) return;
    e.stopPropagation();
    const dx = (e.clientX - annDrag.startClientX) / pageSize.width;
    const dy = (e.clientY - annDrag.startClientY) / pageSize.height;
    const nextX = Math.max(0.01, Math.min(1 - annDrag.widthRatio, annDrag.origX + dx));
    const nextY = Math.max(0.01, Math.min(1 - annDrag.heightRatio, annDrag.origY + dy));
    setAnnDrag((prev) =>
      prev ? {...prev, curX: nextX, curY: nextY, moved: true} : null,
    );
  };

  const endAnnDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!annDrag) return;
    e.stopPropagation();
    if (annDrag.moved) {
      onMoveAnnotation(annDrag.id, annDrag.curX, annDrag.curY);
    }
    setAnnDrag(null);
  };

  const previewRect =
    dragStart &&
    dragCurrent &&
    activeAnnotationTool !== 'pen' &&
    activeAnnotationTool !== 'line' &&
    activeAnnotationTool !== 'arrow' &&
    activeAnnotationTool !== 'doubleArrow' &&
    activeAnnotationTool !== 'stamp' &&
    activeAnnotationTool !== 'checkmark' &&
    activeAnnotationTool !== 'note' &&
    activeAnnotationTool !== 'image'
      ? normalizeRect(dragStart.x, dragStart.y, dragCurrent.x, dragCurrent.y)
      : null;

  const renderFloatingActions = (
    blockY: number,
    target: ExtractedTextItem | TextEditOverlay,
  ) => (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`absolute start-0 z-30 flex items-center gap-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-1 shadow-xl ${
        blockY < 0.08 ? 'top-[calc(100%+6px)]' : 'bottom-[calc(100%+6px)]'
      }`}
    >
      <span
        className="inline-flex h-7 w-6 items-center justify-center text-slate-400"
        title="Drag box to move"
      >
        <Move className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => onStartInlineEdit(target)}
        aria-label={editLabels.editInline}
        className="inline-flex h-7 items-center gap-1 rounded-lg accent-bg px-2 text-[11px] font-semibold text-white whitespace-nowrap"
      >
        <Pencil className="h-3 w-3" />
        <span>{editLabels.editInline}</span>
      </button>
      <button
        type="button"
        onClick={() => onAdjustSelectedFontSize(-1)}
        aria-label="Decrease font size"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <Minus className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={() => onAdjustSelectedFontSize(1)}
        aria-label="Increase font size"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <Plus className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={onOpenInspectorForSelected}
        aria-label={editLabels.styleMore}
        className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
      >
        <SlidersHorizontal className="h-3 w-3" />
        <span className="hidden sm:inline">{editLabels.styleMore}</span>
      </button>
      <button
        type="button"
        onClick={onDuplicateSelectedText}
        aria-label={editLabels.duplicate}
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDeleteSelectedText}
        aria-label={editLabels.deleteOrReset}
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const renderArrowPoints = (p1: {x: number; y: number}, p2: {x: number; y: number}) => {
    const sx = p1.x * 100;
    const sy = p1.y * 100;
    const ex = p2.x * 100;
    const ey = p2.y * 100;
    const angle = Math.atan2(ey - sy, ex - sx);
    const headLen = 2.6;
    const a1 = angle + Math.PI * 0.82;
    const a2 = angle - Math.PI * 0.82;
    const revAngle = angle + Math.PI;
    const r1 = revAngle + Math.PI * 0.82;
    const r2 = revAngle - Math.PI * 0.82;
    return {
      sx,
      sy,
      ex,
      ey,
      hx1: ex + Math.cos(a1) * headLen,
      hy1: ey + Math.sin(a1) * headLen,
      hx2: ex + Math.cos(a2) * headLen,
      hy2: ey + Math.sin(a2) * headLen,
      rx1: sx + Math.cos(r1) * headLen,
      ry1: sy + Math.sin(r1) * headLen,
      rx2: sx + Math.cos(r2) * headLen,
      ry2: sy + Math.sin(r2) * headLen,
    };
  };

  const paperFilterClass =
    paperTheme === 'night'
      ? 'invert hue-rotate-180 contrast-90'
      : paperTheme === 'sepia'
      ? 'sepia-[.35] brightness-95'
      : '';

  return (
    <div className="flex flex-col items-center">
      <div
        ref={overlayRef}
        data-testid={`pdf-page-${displayPageNumber}`}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        style={{
          width: `${pageSize.width}px`,
          height: `${pageSize.height}px`,
          transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        }}
        className={`relative rounded-lg bg-white shadow-md ring-1 ring-slate-200 dark:ring-slate-700 select-none ${
          (mode === 'sign' && hasPendingSignature) ||
          (isPointerDrawingMode && activeAnnotationTool === 'image' && Boolean(pendingInsertImage))
            ? 'cursor-cell'
            : isPointerDrawingMode || (mode === 'editText' && isPlacingText)
            ? 'cursor-crosshair touch-none'
            : ''
        }`}
      >
        {/* Clipped Page Surface (Canvas + SVG Drawings) */}
        <div className="relative h-full w-full overflow-hidden rounded-lg">
          <canvas ref={canvasRef} className={`block ${paperFilterClass}`} />

          {/* Live Watermark Overlay */}
          {watermark && watermark.text.trim() && (
            <div className="pointer-events-none absolute inset-0 z-14 flex items-center justify-center overflow-hidden">
              <span
                className="font-bold uppercase tracking-widest select-none whitespace-nowrap -rotate-38"
                style={{
                  color: watermark.color || '#64748b',
                  opacity: watermark.opacity ?? 0.2,
                  fontSize: `${calculateCssFontSizePx(
                    watermark.fontSizePt || 44,
                    pageSize.width,
                    pageWidthPt,
                  )}px`,
                }}
              >
                {watermark.text}
              </span>
            </div>
          )}

          {/* Original-Position Cover Masks */}
          {pageTextEdits
            .filter((edit) => edit.coverBackground)
            .map((edit) => (
              <div
                key={`cover-${edit.id}`}
                style={{
                  left: `${(edit.coverXRatio ?? edit.xRatio) * 100}%`,
                  top: `${(edit.coverYRatio ?? edit.yRatio) * 100}%`,
                  width: `${Math.max((edit.coverWidthRatio ?? edit.widthRatio) * 100 + 0.5, 2)}%`,
                  height: `${Math.max((edit.coverHeightRatio ?? edit.heightRatio) * 100 + 0.3, 1.5)}%`,
                }}
                className="pointer-events-none absolute z-10 bg-white"
              />
            ))}

          {/* Search Match Highlights */}
          {extractedItems
            .filter((item) => highlightedItemIds.has(item.id))
            .map((item) => (
              <div
                key={`match-${item.id}`}
                style={{
                  left: `${item.xRatio * 100}%`,
                  top: `${item.yRatio * 100}%`,
                  width: `${item.widthRatio * 100}%`,
                  height: `${item.heightRatio * 100}%`,
                }}
                className="pointer-events-none absolute z-11 bg-amber-300/50 ring-2 ring-amber-500 rounded-xs"
              />
            ))}

          {/* Rendered Edited & Moved Text Overlays */}
          {pageTextEdits.map((edit) => {
            const dragActive =
              textDrag && (textDrag.key === edit.id || textDrag.key === edit.sourceItemId);
            const displayX = dragActive ? textDrag.curX : edit.xRatio;
            const displayY = dragActive ? textDrag.curY : edit.yRatio;
            const displayW = dragActive ? textDrag.curW : edit.widthRatio;
            const isInline =
              inlineEditingTextId === edit.id || inlineEditingTextId === edit.sourceItemId;

            if (isInline) return null;

            const fontSizePx = calculateCssFontSizePx(edit.fontSizePt, pageSize.width, pageWidthPt);
            return (
              <div
                key={`render-${edit.id}`}
                style={{
                  left: `${displayX * 100}%`,
                  top: `${displayY * 100}%`,
                  minWidth: `${displayW * 100}%`,
                  fontSize: `${fontSizePx}px`,
                  lineHeight: 1.2,
                  fontFamily: getFontFamilyCssStack(
                    edit.fontFamily,
                    edit.customFontName ||
                      (edit.fontFamily === 'original' ? edit.sourceFontName : undefined),
                    edit.fallbackFontFamily,
                    edit.loadedFontId,
                  ),
                  textAlign: edit.align ?? 'left',
                  textDecoration: edit.underline ? 'underline' : 'none',
                  color: edit.color,
                  opacity: edit.opacity ?? 1,
                  backgroundColor:
                    edit.backgroundColor && edit.backgroundColor !== 'transparent'
                      ? edit.backgroundColor
                      : undefined,
                  fontWeight: edit.bold ? 700 : 400,
                  fontStyle: edit.italic ? 'italic' : 'normal',
                }}
                className="pointer-events-none absolute z-12 whitespace-pre-wrap"
              >
                {edit.text}
              </div>
            );
          })}

          {/* Drag Ghost Preview for Unedited Original Text Block */}
          {textDrag &&
            textDrag.moved &&
            'originalText' in textDrag.target &&
            !('text' in textDrag.target) && (
              <>
                <div
                  style={{
                    left: `${textDrag.origX * 100}%`,
                    top: `${textDrag.origY * 100}%`,
                    width: `${textDrag.origW * 100}%`,
                    height: `${textDrag.origH * 100}%`,
                  }}
                  className="pointer-events-none absolute z-10 bg-white/95"
                />
                <div
                  style={{
                    left: `${textDrag.curX * 100}%`,
                    top: `${textDrag.curY * 100}%`,
                    minWidth: `${textDrag.curW * 100}%`,
                    fontSize: `${calculateCssFontSizePx(
                      textDrag.target.fontSizePt,
                      pageSize.width,
                      pageWidthPt,
                    )}px`,
                    lineHeight: 1.2,
                    fontFamily: getFontFamilyCssStack(
                      textDrag.target.fontName || textDrag.target.loadedFontId
                        ? 'original'
                        : textDrag.target.fontFamily,
                      textDrag.target.fontName,
                      textDrag.target.fontFamily,
                      textDrag.target.loadedFontId,
                    ),
                    color: textDrag.target.textColor ?? '#111827',
                    fontWeight: textDrag.target.isBold ? 700 : 400,
                    fontStyle: textDrag.target.isItalic ? 'italic' : 'normal',
                  }}
                  className="pointer-events-none absolute z-12 whitespace-pre-wrap opacity-90"
                >
                  {textDrag.target.originalText}
                </div>
              </>
            )}

          {/* Vector SVG Annotation & Drawing Layer */}
          <svg
            className="pointer-events-none absolute inset-0 z-15 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {pageAnnotations.map((ann) => {
              const opacity = ann.opacity ?? 1;
              const dash = ann.dashed ? '1.4 1.1' : undefined;

              if (ann.type === 'highlight') {
                return (
                  <rect
                    key={ann.id}
                    x={ann.xRatio * 100}
                    y={ann.yRatio * 100}
                    width={ann.widthRatio * 100}
                    height={ann.heightRatio * 100}
                    fill={ann.color}
                    fillOpacity={Math.min(0.6, opacity * 0.38)}
                  />
                );
              }
              if (ann.type === 'whiteout') {
                return (
                  <rect
                    key={ann.id}
                    x={ann.xRatio * 100}
                    y={ann.yRatio * 100}
                    width={ann.widthRatio * 100}
                    height={ann.heightRatio * 100}
                    fill="#ffffff"
                  />
                );
              }
              if (ann.type === 'rect') {
                return (
                  <rect
                    key={ann.id}
                    x={ann.xRatio * 100}
                    y={ann.yRatio * 100}
                    width={ann.widthRatio * 100}
                    height={ann.heightRatio * 100}
                    fill="none"
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeDasharray={dash}
                    strokeWidth={Math.max(0.35, ann.strokeWidth * 0.2)}
                  />
                );
              }
              if (ann.type === 'circle') {
                return (
                  <ellipse
                    key={ann.id}
                    cx={(ann.xRatio + ann.widthRatio / 2) * 100}
                    cy={(ann.yRatio + ann.heightRatio / 2) * 100}
                    rx={(ann.widthRatio * 100) / 2}
                    ry={(ann.heightRatio * 100) / 2}
                    fill="none"
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeDasharray={dash}
                    strokeWidth={Math.max(0.35, ann.strokeWidth * 0.2)}
                  />
                );
              }
              if (ann.type === 'line' && ann.points && ann.points.length >= 2) {
                const p1 = ann.points[0];
                const p2 = ann.points[ann.points.length - 1];
                return (
                  <line
                    key={ann.id}
                    x1={p1.x * 100}
                    y1={p1.y * 100}
                    x2={p2.x * 100}
                    y2={p2.y * 100}
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeDasharray={dash}
                    strokeWidth={Math.max(0.35, ann.strokeWidth * 0.22)}
                    strokeLinecap="round"
                  />
                );
              }
              if (
                (ann.type === 'arrow' || ann.type === 'doubleArrow') &&
                ann.points &&
                ann.points.length >= 2
              ) {
                const pts = renderArrowPoints(ann.points[0], ann.points[ann.points.length - 1]);
                const sw = Math.max(0.4, ann.strokeWidth * 0.22);
                return (
                  <g
                    key={ann.id}
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeWidth={sw}
                    strokeLinecap="round"
                  >
                    <line
                      x1={pts.sx}
                      y1={pts.sy}
                      x2={pts.ex}
                      y2={pts.ey}
                      strokeDasharray={dash}
                    />
                    <line x1={pts.ex} y1={pts.ey} x2={pts.hx1} y2={pts.hy1} />
                    <line x1={pts.ex} y1={pts.ey} x2={pts.hx2} y2={pts.hy2} />
                    {ann.type === 'doubleArrow' && (
                      <>
                        <line x1={pts.sx} y1={pts.sy} x2={pts.rx1} y2={pts.ry1} />
                        <line x1={pts.sx} y1={pts.sy} x2={pts.rx2} y2={pts.ry2} />
                      </>
                    )}
                  </g>
                );
              }
              if (ann.type === 'checkmark') {
                const cx = ann.xRatio * 100;
                const cy = ann.yRatio * 100;
                const cw = ann.widthRatio * 100;
                const ch = ann.heightRatio * 100;
                return (
                  <polyline
                    key={ann.id}
                    points={`${cx + cw * 0.12},${cy + ch * 0.55} ${cx + cw * 0.42},${
                      cy + ch * 0.84
                    } ${cx + cw * 0.9},${cy + ch * 0.15}`}
                    fill="none"
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeWidth={Math.max(0.45, ann.strokeWidth * 0.22)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              }
              if (ann.type === 'pen' && ann.points && ann.points.length > 1) {
                const pts = ann.points.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');
                return (
                  <polyline
                    key={ann.id}
                    points={pts}
                    fill="none"
                    stroke={ann.color}
                    strokeOpacity={opacity}
                    strokeWidth={Math.max(0.35, ann.strokeWidth * 0.22)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              }
              return null;
            })}

            {previewRect && activeAnnotationTool === 'circle' && (
              <ellipse
                cx={(previewRect.xRatio + previewRect.widthRatio / 2) * 100}
                cy={(previewRect.yRatio + previewRect.heightRatio / 2) * 100}
                rx={(previewRect.widthRatio * 100) / 2}
                ry={(previewRect.heightRatio * 100) / 2}
                fill="none"
                stroke={annotationColor}
                strokeWidth={0.4}
                strokeDasharray="1 1"
              />
            )}

            {previewRect && activeAnnotationTool !== 'circle' && (
              <rect
                x={previewRect.xRatio * 100}
                y={previewRect.yRatio * 100}
                width={previewRect.widthRatio * 100}
                height={previewRect.heightRatio * 100}
                fill={
                  activeAnnotationTool === 'highlight'
                    ? annotationColor
                    : activeAnnotationTool === 'whiteout'
                    ? '#ffffff'
                    : 'none'
                }
                fillOpacity={activeAnnotationTool === 'highlight' ? 0.35 : 1}
                stroke={activeAnnotationTool === 'rect' ? annotationColor : '#64748b'}
                strokeWidth={0.4}
                strokeDasharray="1 1"
              />
            )}

            {dragStart &&
              dragCurrent &&
              (activeAnnotationTool === 'line' ||
                activeAnnotationTool === 'arrow' ||
                activeAnnotationTool === 'doubleArrow') &&
              (() => {
                if (activeAnnotationTool === 'line') {
                  return (
                    <line
                      x1={dragStart.x * 100}
                      y1={dragStart.y * 100}
                      x2={dragCurrent.x * 100}
                      y2={dragCurrent.y * 100}
                      stroke={annotationColor}
                      strokeWidth={Math.max(0.35, annotationStroke * 0.22)}
                      strokeDasharray="1 1"
                    />
                  );
                }
                const pts = renderArrowPoints(dragStart, dragCurrent);
                return (
                  <g
                    stroke={annotationColor}
                    strokeWidth={Math.max(0.4, annotationStroke * 0.22)}
                    strokeDasharray="1 1"
                  >
                    <line x1={pts.sx} y1={pts.sy} x2={pts.ex} y2={pts.ey} />
                    <line x1={pts.ex} y1={pts.ey} x2={pts.hx1} y2={pts.hy1} />
                    <line x1={pts.ex} y1={pts.ey} x2={pts.hx2} y2={pts.hy2} />
                    {activeAnnotationTool === 'doubleArrow' && (
                      <>
                        <line x1={pts.sx} y1={pts.sy} x2={pts.rx1} y2={pts.ry1} />
                        <line x1={pts.sx} y1={pts.sy} x2={pts.rx2} y2={pts.ry2} />
                      </>
                    )}
                  </g>
                );
              })()}

            {penPoints.length > 1 && (
              <polyline
                points={penPoints.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                fill="none"
                stroke={annotationColor}
                strokeOpacity={annotationOpacity}
                strokeWidth={Math.max(0.35, annotationStroke * 0.22)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>

        {/* Interactive Free-Move & Inline Text Handles in Edit Text mode */}
        {mode === 'editText' && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {!isPlacingText &&
              uneditedExtractedItems.map((item) => {
                const isSelected = selectedTextId === item.id;
                const isInline = inlineEditingTextId === item.id;
                const dragActive = textDrag && textDrag.key === item.id;
                const displayX = dragActive ? textDrag.curX : item.xRatio;
                const displayY = dragActive ? textDrag.curY : item.yRatio;
                const displayW = dragActive ? textDrag.curW : item.widthRatio;
                const fontSizePx = calculateCssFontSizePx(
                  item.fontSizePt,
                  pageSize.width,
                  pageWidthPt,
                );

                return (
                  <div
                    key={item.id}
                    data-testid={`text-block-${item.id}`}
                    style={{
                      left: `${displayX * 100}%`,
                      top: `${displayY * 100}%`,
                      width: `${Math.max(displayW * 100, 4)}%`,
                      height: `${Math.max(item.heightRatio * 100, 1.6)}%`,
                    }}
                    className={`pointer-events-auto absolute rounded-xs transition-colors ${
                      isSelected || isInline
                        ? 'ring-2 ring-[var(--accent)] bg-blue-500/10'
                        : 'border border-dashed border-blue-500/65 bg-blue-400/10 hover:bg-blue-400/20'
                    }`}
                  >
                    {isInline ? (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="relative bg-white ring-2 ring-[var(--accent)] rounded-xs shadow-lg"
                      >
                        <textarea
                          autoFocus
                          rows={Math.max(1, inlineDraft.split('\n').length)}
                          value={inlineDraft}
                          onChange={(e) => setInlineDraft(e.target.value)}
                          onBlur={(e) => {
                            const nextTarget = e.relatedTarget as HTMLElement | null;
                            if (
                              nextTarget?.dataset?.inlineAction === 'cancel' ||
                              nextTarget?.dataset?.inlineAction === 'done'
                            ) {
                              return;
                            }
                            onCommitInlineText(item.id, inlineDraft);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              onCancelInlineEdit();
                            } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                              e.preventDefault();
                              onCommitInlineText(item.id, inlineDraft);
                            }
                          }}
                          aria-label={`Inline edit ${item.originalText}`}
                          style={{
                            fontSize: `${fontSizePx}px`,
                            lineHeight: 1.2,
                            fontFamily: getFontFamilyCssStack(
                              item.fontName || item.loadedFontId ? 'original' : item.fontFamily,
                              item.fontName,
                              item.fontFamily,
                              item.loadedFontId,
                            ),
                            color: item.textColor ?? '#111827',
                            fontWeight: item.isBold ? 700 : 400,
                            fontStyle: item.isItalic ? 'italic' : 'normal',
                          }}
                          className="w-full min-w-[140px] resize-none bg-transparent p-0 focus:outline-none"
                        />
                        <div className="absolute -bottom-8 end-0 z-30 flex items-center gap-1 rounded-lg bg-slate-900 px-1.5 py-1 shadow-md">
                          <button
                            type="button"
                            data-inline-action="done"
                            onClick={() => onCommitInlineText(item.id, inlineDraft)}
                            aria-label="Done editing text"
                            className="inline-flex h-6 items-center gap-1 rounded accent-bg px-2 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            data-inline-action="cancel"
                            onClick={onCancelInlineEdit}
                            aria-label="Cancel inline edit"
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onPointerDown={(e) => startTextDrag(e, item.id, item, 'move')}
                        onPointerMove={moveTextDrag}
                        onPointerUp={endTextDrag}
                        aria-label={`Edit text: ${item.originalText}`}
                        className="block h-full w-full cursor-move touch-none overflow-hidden text-[0px] leading-none"
                      >
                        <span className="sr-only">{item.originalText}</span>
                      </button>
                    )}

                    {isSelected && !isInline && (
                      <>
                        {renderFloatingActions(displayY, item)}
                        <div
                          role="slider"
                          aria-label="Resize text box width"
                          aria-valuenow={Math.round(displayW * 100)}
                          tabIndex={0}
                          onPointerDown={(e) => startTextDrag(e, item.id, item, 'resize')}
                          onPointerMove={moveTextDrag}
                          onPointerUp={endTextDrag}
                          className="absolute top-1/2 -end-1.5 h-4 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--accent)] ring-2 ring-white touch-none"
                        />
                      </>
                    )}
                  </div>
                );
              })}

            {!isPlacingText &&
              pageTextEdits.map((edit) => {
                const blockKey = edit.id;
                const isSelected =
                  selectedTextId === edit.id ||
                  (edit.sourceItemId && selectedTextId === edit.sourceItemId);
                const isInline =
                  inlineEditingTextId === edit.id ||
                  (edit.sourceItemId && inlineEditingTextId === edit.sourceItemId);
                const dragActive =
                  textDrag && (textDrag.key === edit.id || textDrag.key === edit.sourceItemId);
                const displayX = dragActive ? textDrag.curX : edit.xRatio;
                const displayY = dragActive ? textDrag.curY : edit.yRatio;
                const displayW = dragActive ? textDrag.curW : edit.widthRatio;
                const fontSizePx = calculateCssFontSizePx(
                  edit.fontSizePt,
                  pageSize.width,
                  pageWidthPt,
                );

                const lineCount = Math.max(1, edit.text.split('\n').length);
                const boxHeightPx = Math.max(
                  fontSizePx * 1.2 * lineCount,
                  edit.heightRatio * pageSize.height,
                );

                return (
                  <div
                    key={`handle-${edit.id}`}
                    data-testid={`text-edit-${edit.id}`}
                    style={{
                      left: `${displayX * 100}%`,
                      top: `${displayY * 100}%`,
                      minWidth: `${Math.max(displayW * 100, 6)}%`,
                      height: `${boxHeightPx}px`,
                    }}
                    className={`pointer-events-auto absolute rounded-xs transition-colors ${
                      isSelected || isInline
                        ? 'ring-2 ring-[var(--accent)] bg-blue-500/5'
                        : 'border border-emerald-500/80 bg-emerald-400/10 hover:bg-emerald-400/20'
                    }`}
                  >
                    {isInline ? (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="relative bg-white/95 ring-2 ring-[var(--accent)] rounded-xs shadow-lg"
                      >
                        <textarea
                          autoFocus
                          rows={Math.max(1, inlineDraft.split('\n').length)}
                          value={inlineDraft}
                          onChange={(e) => setInlineDraft(e.target.value)}
                          onBlur={(e) => {
                            const nextTarget = e.relatedTarget as HTMLElement | null;
                            if (
                              nextTarget?.dataset?.inlineAction === 'cancel' ||
                              nextTarget?.dataset?.inlineAction === 'done'
                            ) {
                              return;
                            }
                            onCommitInlineText(blockKey, inlineDraft);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              onCancelInlineEdit();
                            } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                              e.preventDefault();
                              onCommitInlineText(blockKey, inlineDraft);
                            }
                          }}
                          aria-label={`Inline edit ${edit.text}`}
                          style={{
                            fontSize: `${fontSizePx}px`,
                            lineHeight: 1.2,
                            fontFamily: getFontFamilyCssStack(
                              edit.fontFamily,
                              edit.customFontName ||
                                (edit.fontFamily === 'original' ? edit.sourceFontName : undefined),
                              edit.fallbackFontFamily,
                              edit.loadedFontId,
                            ),
                            textAlign: edit.align ?? 'left',
                            textDecoration: edit.underline ? 'underline' : 'none',
                            color: edit.color,
                            fontWeight: edit.bold ? 700 : 400,
                            fontStyle: edit.italic ? 'italic' : 'normal',
                          }}
                          className="w-full min-w-[140px] resize-none bg-transparent p-0 focus:outline-none"
                        />
                        <div className="absolute -bottom-8 end-0 z-30 flex items-center gap-1 rounded-lg bg-slate-900 px-1.5 py-1 shadow-md">
                          <button
                            type="button"
                            data-inline-action="done"
                            onClick={() => onCommitInlineText(blockKey, inlineDraft)}
                            aria-label="Done editing text"
                            className="inline-flex h-6 items-center gap-1 rounded accent-bg px-2 text-[11px] font-semibold text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            data-inline-action="cancel"
                            onClick={onCancelInlineEdit}
                            aria-label="Cancel inline edit"
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onPointerDown={(e) => startTextDrag(e, blockKey, edit, 'move')}
                        onPointerMove={moveTextDrag}
                        onPointerUp={endTextDrag}
                        aria-label={`Move or edit text: ${edit.text}`}
                        className="block h-full w-full cursor-move touch-none overflow-hidden text-[0px] leading-none"
                      >
                        <span className="sr-only">{edit.text}</span>
                      </button>
                    )}

                    {isSelected && !isInline && (
                      <>
                        {renderFloatingActions(displayY, edit)}
                        <div
                          role="slider"
                          aria-label="Resize text box width"
                          aria-valuenow={Math.round(displayW * 100)}
                          tabIndex={0}
                          onPointerDown={(e) => startTextDrag(e, blockKey, edit, 'resize')}
                          onPointerMove={moveTextDrag}
                          onPointerUp={endTextDrag}
                          className="absolute top-1/2 -end-1.5 h-4 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-[var(--accent)] ring-2 ring-white touch-none"
                        />
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        {/* Interactive Draggable Stamps */}
        {pageAnnotations
          .filter((a) => a.type === 'stamp' && a.stampText)
          .map((stamp) => {
            const isDragging = annDrag && annDrag.id === stamp.id;
            const x = isDragging ? annDrag.curX : stamp.xRatio;
            const y = isDragging ? annDrag.curY : stamp.yRatio;
            return (
              <div
                key={stamp.id}
                onPointerDown={(e) => startAnnDrag(e, stamp)}
                onPointerMove={moveAnnDrag}
                onPointerUp={endAnnDrag}
                style={{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${stamp.widthRatio * 100}%`,
                  height: `${stamp.heightRatio * 100}%`,
                  borderColor: stamp.color,
                  color: stamp.color,
                }}
                className={`absolute z-25 flex items-center justify-center rounded border-2 font-bold uppercase tracking-wider text-[10px] sm:text-xs bg-white/80 px-1.5 shadow-xs ${
                  isPointerDrawingMode ? 'cursor-move touch-none' : ''
                }`}
              >
                <span className="truncate pointer-events-none">{stamp.stampText}</span>
                {isPointerDrawingMode && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(stamp.id);
                    }}
                    aria-label={`Remove stamp ${stamp.stampText}`}
                    className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

        {/* Interactive Draggable Inserted Images */}
        {pageAnnotations
          .filter((a) => a.type === 'image' && a.imageDataUrl)
          .map((imgAnn) => {
            const isDragging = annDrag && annDrag.id === imgAnn.id;
            const x = isDragging ? annDrag.curX : imgAnn.xRatio;
            const y = isDragging ? annDrag.curY : imgAnn.yRatio;
            return (
              <div
                key={imgAnn.id}
                onPointerDown={(e) => startAnnDrag(e, imgAnn)}
                onPointerMove={moveAnnDrag}
                onPointerUp={endAnnDrag}
                style={{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${imgAnn.widthRatio * 100}%`,
                  height: `${imgAnn.heightRatio * 100}%`,
                  opacity: imgAnn.opacity ?? 1,
                }}
                className={`absolute z-25 rounded ${
                  isPointerDrawingMode
                    ? 'cursor-move touch-none ring-1 ring-[var(--accent)]/60'
                    : ''
                }`}
              >
                <img
                  src={imgAnn.imageDataUrl}
                  alt="Inserted page graphic"
                  className="h-full w-full object-fill pointer-events-none rounded-xs"
                />
                {isPointerDrawingMode && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(imgAnn.id);
                    }}
                    aria-label="Remove inserted image"
                    className="absolute -top-2 -end-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

        {/* Draggable Sticky Notes */}
        {pageAnnotations
          .filter((a) => a.type === 'note')
          .map((note) => {
            const isDragging = annDrag && annDrag.id === note.id;
            const x = isDragging ? annDrag.curX : note.xRatio;
            const y = isDragging ? annDrag.curY : note.yRatio;
            return (
              <div
                key={note.id}
                onPointerDown={(e) => startAnnDrag(e, note)}
                onPointerMove={moveAnnDrag}
                onPointerUp={endAnnDrag}
                style={{left: `${x * 100}%`, top: `${y * 100}%`}}
                className={`absolute z-25 flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-950 shadow-sm max-w-[190px] ${
                  isPointerDrawingMode ? 'cursor-move touch-none' : ''
                }`}
              >
                <MessageSquare className="h-3 w-3 shrink-0" />
                <span className="truncate pointer-events-none">{note.noteText}</span>
                {isPointerDrawingMode && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(note.id);
                    }}
                    aria-label="Remove note"
                    className="ms-1 text-amber-800 hover:text-red-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

        {/* Placed Signatures (drag-to-move in Sign mode) */}
        {pageSignatures.map((sig) => {
          const isDragging = sigDrag && sigDrag.id === sig.id;
          const x = isDragging ? sigDrag.curX : sig.xRatio;
          const y = isDragging ? sigDrag.curY : sig.yRatio;
          return (
            <div
              key={sig.id}
              onPointerDown={(e) => startSigDrag(e, sig)}
              onPointerMove={moveSigDrag}
              onPointerUp={endSigDrag}
              style={{
                left: `${x * 100}%`,
                top: `${y * 100}%`,
                width: `${sig.widthRatio * 100}%`,
              }}
              className={`absolute z-25 group ${
                mode === 'sign' ? 'cursor-move touch-none ring-1 ring-[var(--accent)]/60 rounded' : ''
              }`}
            >
              <img
                src={sig.dataUrl}
                alt={`Signature by ${sig.signerName}`}
                className="w-full h-auto object-contain pointer-events-none"
              />
              {sig.includeVerificationStamp && (
                <p className="text-[8px] leading-tight text-slate-600 bg-white/85 px-1 rounded-xs truncate">
                  {sig.signerName}
                  {sig.signerTitle ? ` (${sig.signerTitle})` : ''} · {sig.signedAtIso.slice(0, 10)}
                </p>
              )}
              {mode === 'sign' && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSignature(sig.id);
                  }}
                  aria-label={`Remove signature by ${sig.signerName}`}
                  className="absolute -top-2 -end-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center gap-3">
        <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
          {displayPageNumber} / {totalPages}
        </span>
        {totalPages > 1 && (
          <button
            type="button"
            onClick={onDeleteThisPage}
            aria-label={`${deletePageLabel} ${displayPageNumber}`}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{deletePageLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};
