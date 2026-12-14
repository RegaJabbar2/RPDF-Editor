import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bold,
  BookOpen,
  Brush,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Circle,
  Columns2,
  Copy,
  Download,
  Droplets,
  Eraser,
  FileDown,
  FileImage,
  FileText,
  Grid,
  Highlighter,
  ImagePlus,
  Info,
  Italic,
  Layers,
  MessageSquare,
  Minus,
  MousePointerClick,
  Pen,
  PenTool,
  Plus,
  Redo2,
  Replace,
  Rows3,
  Save,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Stamp,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {
  AnnotationTool,
  BlankPageTemplate,
  EditorMode,
  EditorStateSnapshot,
  ExtractedTextItem,
  PaperTheme,
  PdfAnnotation,
  PdfMetadataInfo,
  PlacedSignature,
  SavedSignature,
  StoredPdfFile,
  TextEditOverlay,
  TextFontFamily,
  ViewLayoutMode,
  WatermarkConfig,
} from '../types/pdf';
import {
  extractPagesToPdf,
  loadPdfForViewing,
  mergeAnotherPdf,
  type ParsedPdfResult,
  readPdfMetadata,
  renderPdfBytesPageToPngBlob,
  savePdfWithEdits,
} from '../utils/pdfEngine';
import {
  clampMovedTextBox,
  cloneSnapshot,
  createInitialPageOps,
  createOverlayFromExtracted,
  deletePageAtPosition,
  duplicatePageAtPosition,
  findAndReplaceTextOverlays,
  formatShortHexHash,
  insertBlankPageAfter,
  mergeTextOverlay,
  movePageInOrder,
  reversePageOrder,
  rotateAllPagesInOrder,
  rotatePageAtPosition,
  searchExtractedText,
} from '../utils/pdfGeometry';
import {PageOrganizerPanel} from './PageOrganizerPanel';
import {PdfPageCanvas} from './PdfPageCanvas';
import {SaveAsModal} from './SaveAsModal';
import {SignatureModal} from './SignatureModal';
import {TextEditModal} from './TextEditModal';

interface PdfEditorWorkspaceProps {
  t: TranslationStrings;
  file: StoredPdfFile;
  savedSignatures: SavedSignature[];
  defaultSignerName?: string;
  requirePinToSign: boolean;
  signingPinHash: string | null;
  onBack: () => void;
  onSaveDocument: (updated: StoredPdfFile) => Promise<boolean | void>;
  onSaveAsDocument: (newCopy: StoredPdfFile) => Promise<boolean | void>;
  onSaveSignatureForReuse: (label: string, dataUrl: string) => Promise<void>;
  onDeleteSignature: (id: string) => void;
}

export const PdfEditorWorkspace: React.FC<PdfEditorWorkspaceProps> = ({
  t,
  file,
  savedSignatures,
  defaultSignerName = '',
  requirePinToSign,
  signingPinHash,
  onBack,
  onSaveDocument,
  onSaveAsDocument,
  onSaveSignatureForReuse,
  onDeleteSignature,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pagePosRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const insertImageInputRef = useRef<HTMLInputElement>(null);

  const [parsed, setParsed] = useState<ParsedPdfResult | null>(null);
  const [workingBytes, setWorkingBytes] = useState<ArrayBuffer>(file.data);
  const [currentSha256, setCurrentSha256] = useState<string | undefined>(file.sha256);
  const [isSignedDoc, setIsSignedDoc] = useState<boolean>(file.isSigned);

  const [mode, setMode] = useState<EditorMode>('read');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 800,
  );
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('default');
  const [viewLayout, setViewLayout] = useState<ViewLayoutMode>('scroll');
  const [currentPagePos, setCurrentPagePos] = useState<number>(0);
  const [pageJumpInput, setPageJumpInput] = useState<string>('1');

  const [history, setHistory] = useState<EditorStateSnapshot[]>([
    {
      textEdits: [],
      annotations: [],
      signatures: [],
      pageOps: createInitialPageOps(file.pageCount),
      watermark: null,
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const currentSnapshot = history[historyIndex];
  const snapshotRef = useRef<EditorStateSnapshot>(currentSnapshot);
  snapshotRef.current = currentSnapshot;
  const [detectedPdfFonts, setDetectedPdfFonts] = useState<string[]>([]);

  const [editingTextDraft, setEditingTextDraft] = useState<TextEditOverlay | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [inlineEditingTextId, setInlineEditingTextId] = useState<string | null>(null);
  const [isPlacingText, setIsPlacingText] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceWith, setReplaceWith] = useState('');
  const [matchCase, setMatchCase] = useState(false);

  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [showSaveAsModal, setShowSaveAsModal] = useState(false);
  const [showWatermarkModal, setShowWatermarkModal] = useState(false);
  const [showPropertiesModal, setShowPropertiesModal] = useState(false);

  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pendingSignature, setPendingSignature] = useState<{
    dataUrl: string;
    signerName: string;
    signerTitle?: string;
    widthRatio: number;
    includeVerificationStamp: boolean;
  } | null>(null);

  const [activeAnnotationTool, setActiveAnnotationTool] =
    useState<AnnotationTool>('highlight');
  const [annotationColor, setAnnotationColor] = useState('#facc15');
  const [annotationStroke, setAnnotationStroke] = useState(3);
  const [annotationDashed, setAnnotationDashed] = useState(false);
  const [annotationOpacity, setAnnotationOpacity] = useState(1);
  const [activeStampText, setActiveStampText] = useState('APPROVED');
  const [pendingNoteCoords, setPendingNoteCoords] = useState<{
    pageIndex: number;
    xRatio: number;
    yRatio: number;
  } | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [pendingInsertImage, setPendingInsertImage] = useState<{
    dataUrl: string;
    aspect: number;
  } | null>(null);

  const [wmDraft, setWmDraft] = useState<WatermarkConfig>({
    text: 'CONFIDENTIAL',
    color: '#64748b',
    opacity: 0.2,
    fontSizePt: 44,
  });
  const [metadata, setMetadata] = useState<PdfMetadataInfo>({
    title: file.name,
    author: '',
    subject: '',
    keywords: '',
  });
  const [metadataDirty, setMetadataDirty] = useState(false);

  const [showOrganizer, setShowOrganizer] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  useEffect(() => {
    setWorkingBytes(file.data);
    setCurrentSha256(file.sha256);
    setIsSignedDoc(file.isSigned);
    setMetadataDirty(false);
    setCurrentPagePos(0);
    setPageJumpInput('1');
    setHistory([
      {
        textEdits: [],
        annotations: [],
        signatures: [],
        pageOps: createInitialPageOps(file.pageCount),
        watermark: null,
      },
    ]);
    setHistoryIndex(0);
    void readPdfMetadata(file.data).then((m) => {
      setMetadata({
        title: m.title || file.name,
        author: m.author || '',
        subject: m.subject || '',
        keywords: m.keywords || '',
      });
    });
  }, [file.id]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let active = true;
    void loadPdfForViewing(workingBytes).then((res) => {
      if (!active) return;
      setParsed(res);
      setDetectedPdfFonts(res.detectedFonts);
      setHistory((prev) => {
        const first = prev[0];
        if (first && first.pageOps.pageOrder.length !== res.pageCount && prev.length === 1) {
          return [{...first, pageOps: createInitialPageOps(res.pageCount)}];
        }
        return prev;
      });
    });
    return () => {
      active = false;
    };
  }, [workingBytes]);

  useEffect(() => {
    const maxPos = Math.max(0, currentSnapshot.pageOps.pageOrder.length - 1);
    if (currentPagePos > maxPos) {
      setCurrentPagePos(maxPos);
      setPageJumpInput(String(maxPos + 1));
    } else {
      setPageJumpInput(String(currentPagePos + 1));
    }
  }, [currentPagePos, currentSnapshot.pageOps.pageOrder.length]);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const commitSnapshot = (updater: (prev: EditorStateSnapshot) => EditorStateSnapshot) => {
    setHistory((prev) => {
      const base = cloneSnapshot(prev[historyIndex]);
      const next = updater(base);
      snapshotRef.current = next;
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, next];
    });
    setHistoryIndex((idx) => idx + 1);
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const allExtractedItems = useMemo(
    () => (parsed ? parsed.pages.flatMap((p) => p.textItems) : []),
    [parsed],
  );

  const searchMatches = useMemo(
    () => searchExtractedText(allExtractedItems, currentSnapshot.textEdits, searchQuery),
    [allExtractedItems, currentSnapshot.textEdits, searchQuery],
  );

  const highlightedItemIds = useMemo(() => {
    const ids = new Set<string>();
    for (const m of searchMatches) ids.add(m.itemId);
    return ids;
  }, [searchMatches]);

  const jumpToPagePos = (pos: number) => {
    const maxPos = Math.max(0, currentSnapshot.pageOps.pageOrder.length - 1);
    const target = Math.max(0, Math.min(maxPos, pos));
    setCurrentPagePos(target);
    setPageJumpInput(String(target + 1));
    const el = pagePosRefs.current[target];
    if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  useEffect(() => {
    if (searchMatches.length > 0 && searchMatches[activeMatchIdx]) {
      const pageIdx = searchMatches[activeMatchIdx].pageIndex;
      const matchPos = currentSnapshot.pageOps.pageOrder.findIndex((orig) => orig === pageIdx);
      if (matchPos >= 0) {
        setCurrentPagePos(matchPos);
        const el = pagePosRefs.current[matchPos];
        if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'});
      }
    }
  }, [activeMatchIdx, searchMatches, currentSnapshot.pageOps.pageOrder]);

  const renderWidthPx = useMemo(() => {
    const base = Math.min(760, Math.max(300, viewportWidth - 32));
    return Math.round(base * zoomScale);
  }, [viewportWidth, zoomScale]);

  const hasUnsavedEdits =
    currentSnapshot.textEdits.length > 0 ||
    currentSnapshot.annotations.length > 0 ||
    currentSnapshot.signatures.length > 0 ||
    Boolean(currentSnapshot.watermark?.text?.trim()) ||
    metadataDirty ||
    Object.keys(currentSnapshot.pageOps.rotations).length > 0 ||
    currentSnapshot.pageOps.pageOrder.some((v, idx) => v !== idx);

  const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
      binary += String.fromCharCode(...slice);
    }
    return btoa(binary);
  };

  const triggerDownload = (bytes: Uint8Array, filename: string) => {
    const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    const androidBridge = (
      window as unknown as {
        AndroidPdfBridge?: {
          savePdfBase64?: (b64: string, name: string) => boolean;
          sharePdfBase64?: (b64: string, name: string) => boolean;
        };
      }
    ).AndroidPdfBridge;

    if (androidBridge?.savePdfBase64) {
      const ok = androidBridge.savePdfBase64(uint8ArrayToBase64(bytes), safeName);
      if (ok) {
        showToast(`${t.savedNotice}: Downloads/RPDF-Editor/${safeName}`);
        return;
      }
    }

    const blob = new Blob([bytes.slice().buffer], {type: 'application/pdf'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const flushPendingInlineEdit = async () => {
    if (inlineEditingTextId) {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && typeof activeEl.blur === 'function') {
        activeEl.blur();
      }
      await new Promise<void>((resolve) => window.setTimeout(resolve, 60));
    }
  };

  const handleSaveToLibrary = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await flushPendingInlineEdit();
      const snap = snapshotRef.current;
      const {bytes, sha256, pageCount} = await savePdfWithEdits({
        originalBytes: workingBytes,
        textEdits: snap.textEdits,
        annotations: snap.annotations,
        signatures: snap.signatures,
        pageOps: snap.pageOps,
        watermark: snap.watermark,
        metadata,
        title: file.name,
      });

      const nextBuffer = bytes.slice().buffer;
      const nextSigned = isSignedDoc || snap.signatures.length > 0;
      const updatedFile: StoredPdfFile = {
        ...file,
        data: nextBuffer,
        pageCount,
        sizeBytes: bytes.byteLength,
        updatedAt: Date.now(),
        lastOpenedAt: Date.now(),
        isSigned: nextSigned,
        sha256,
      };

      const savedOk = await onSaveDocument(updatedFile);
      if (savedOk === false) {
        throw new Error('Failed to save PDF');
      }
      setWorkingBytes(nextBuffer);
      setCurrentSha256(sha256);
      setIsSignedDoc(nextSigned);
      setMetadataDirty(false);
      setSelectedTextId(null);
      setInlineEditingTextId(null);
      setHistory([
        {
          textEdits: [],
          annotations: [],
          signatures: [],
          pageOps: createInitialPageOps(pageCount),
          watermark: null,
        },
      ]);
      setHistoryIndex(0);
      showToast(t.savedNotice);
    } catch {
      showToast(t.saveFailedNotice);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmSaveAs = async (options: {
    newName: string;
    saveToLibrary: boolean;
    downloadFile: boolean;
    includePageNumbers: boolean;
  }) => {
    await flushPendingInlineEdit();
    const snap = snapshotRef.current;
    const {bytes, sha256, pageCount} = await savePdfWithEdits({
      originalBytes: workingBytes,
      textEdits: snap.textEdits,
      annotations: snap.annotations,
      signatures: snap.signatures,
      pageOps: snap.pageOps,
      watermark: snap.watermark,
      metadata,
      title: options.newName,
      addPageNumbers: options.includePageNumbers,
    });

    if (options.saveToLibrary) {
      const now = Date.now();
      const nextSigned = isSignedDoc || snap.signatures.length > 0;
      const newCopy: StoredPdfFile = {
        id: `pdf-copy-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: options.newName,
        data: bytes.slice().buffer,
        pageCount,
        sizeBytes: bytes.byteLength,
        lastOpenedAt: now,
        updatedAt: now,
        isSigned: nextSigned,
        sha256,
      };
      const savedOk = await onSaveAsDocument(newCopy);
      if (savedOk === false) {
        throw new Error('Failed to save PDF copy');
      }
    }

    if (options.downloadFile) {
      triggerDownload(bytes, options.newName);
    }

    setShowSaveAsModal(false);
    showToast(t.savedAsNotice);
  };

  const buildExportBytes = async (): Promise<Uint8Array> => {
    await flushPendingInlineEdit();
    const snap = snapshotRef.current;
    const snapDirty =
      snap.textEdits.length > 0 ||
      snap.annotations.length > 0 ||
      snap.signatures.length > 0 ||
      Boolean(snap.watermark?.text?.trim()) ||
      metadataDirty ||
      Object.keys(snap.pageOps.rotations).length > 0 ||
      snap.pageOps.pageOrder.some((v, idx) => v !== idx);
    if (!snapDirty) {
      return new Uint8Array(workingBytes.slice(0));
    }
    const {bytes} = await savePdfWithEdits({
      originalBytes: workingBytes,
      textEdits: snap.textEdits,
      annotations: snap.annotations,
      signatures: snap.signatures,
      pageOps: snap.pageOps,
      watermark: snap.watermark,
      metadata,
      title: file.name,
    });
    return bytes;
  };

  const handleExportDownload = async () => {
    try {
      const bytes = await buildExportBytes();
      triggerDownload(bytes, file.name);
    } catch {
      showToast(t.saveFailedNotice);
    }
  };

  const handleExportCurrentPagePng = async () => {
    try {
      const bytes = await buildExportBytes();
      const snap = snapshotRef.current;
      const page1Based = Math.max(
        1,
        Math.min(snap.pageOps.pageOrder.length, currentPagePos + 1),
      );
      const blob = await renderPdfBytesPageToPngBlob(bytes, page1Based);
      if (!blob) return;
      const baseName = file.name.replace(/\.pdf$/i, '');
      const pngName = `${baseName}_page_${page1Based}.png`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = pngName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(t.pngExportedNotice);
    } catch {
      showToast(t.saveFailedNotice);
    }
  };

  const handleSharePdf = async () => {
    const bytes = await buildExportBytes();
    const androidBridge = (
      window as unknown as {
        AndroidPdfBridge?: {
          sharePdfBase64?: (b64: string, name: string) => boolean;
        };
      }
    ).AndroidPdfBridge;

    if (androidBridge?.sharePdfBase64) {
      const ok = androidBridge.sharePdfBase64(uint8ArrayToBase64(bytes), file.name);
      if (ok) return;
    }

    const pdfFile = new File([bytes.slice().buffer], file.name, {type: 'application/pdf'});
    if (navigator.share && navigator.canShare?.({files: [pdfFile]})) {
      await navigator
        .share({
          title: file.name,
          files: [pdfFile],
        })
        .catch(() => undefined);
    } else {
      await handleExportDownload();
    }
  };

  const resolveOverlayFromSelection = (
    itemOrEdit: ExtractedTextItem | TextEditOverlay,
  ): TextEditOverlay => {
    if ('originalText' in itemOrEdit && !('text' in itemOrEdit)) {
      const existing = currentSnapshot.textEdits.find(
        (e) => e.sourceItemId === itemOrEdit.id,
      );
      return existing ?? createOverlayFromExtracted(itemOrEdit);
    }
    return itemOrEdit as TextEditOverlay;
  };

  const getSelectedOverlay = (): TextEditOverlay | null => {
    if (!selectedTextId) return null;
    const existing = currentSnapshot.textEdits.find(
      (e) => e.id === selectedTextId || e.sourceItemId === selectedTextId,
    );
    if (existing) return existing;
    const extracted = allExtractedItems.find((it) => it.id === selectedTextId);
    return extracted ? createOverlayFromExtracted(extracted) : null;
  };

  const selectedOverlay = useMemo(() => {
    if (!selectedTextId) return null;
    const existing = currentSnapshot.textEdits.find(
      (e) => e.id === selectedTextId || e.sourceItemId === selectedTextId,
    );
    if (existing) return existing;
    const extracted = allExtractedItems.find((it) => it.id === selectedTextId);
    return extracted ? createOverlayFromExtracted(extracted) : null;
  }, [selectedTextId, currentSnapshot.textEdits, allExtractedItems]);

  const updateSelectedOverlay = (
    updater: (curr: TextEditOverlay) => TextEditOverlay,
  ) => {
    const curr = getSelectedOverlay();
    if (!curr) return;
    const updated = updater(curr);
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: mergeTextOverlay(prev.textEdits, updated),
    }));
    setSelectedTextId(updated.id);
  };

  useEffect(() => {
    if (mode !== 'editText' || !selectedTextId || inlineEditingTextId || editingTextDraft) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const step = e.shiftKey ? 0.02 : 0.004;
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateSelectedOverlay((curr) => {
          const clamped = clampMovedTextBox(
            curr.xRatio + dx,
            curr.yRatio + dy,
            curr.widthRatio,
            curr.heightRatio,
            snapToGrid,
          );
          return {...curr, xRatio: clamped.xRatio, yRatio: clamped.yRatio};
        });
      } else if (e.key === 'Escape') {
        setSelectedTextId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSelectTextBlock = (item: ExtractedTextItem | TextEditOverlay | null) => {
    if (!item) {
      setSelectedTextId(null);
      setInlineEditingTextId(null);
      return;
    }
    setSelectedTextId(item.id);
    if (inlineEditingTextId && inlineEditingTextId !== item.id) {
      setInlineEditingTextId(null);
    }
  };

  const handleStartInlineEdit = (item: ExtractedTextItem | TextEditOverlay) => {
    setSelectedTextId(item.id);
    setInlineEditingTextId(item.id);
  };

  const handleCommitInlineText = (blockId: string, nextText: string) => {
    const existing = currentSnapshot.textEdits.find(
      (e) => e.id === blockId || e.sourceItemId === blockId,
    );
    let targetOverlay: TextEditOverlay | null = existing ?? null;
    if (!targetOverlay) {
      const extracted = allExtractedItems.find((it) => it.id === blockId);
      if (extracted) targetOverlay = createOverlayFromExtracted(extracted);
    }
    if (!targetOverlay) {
      setInlineEditingTextId(null);
      return;
    }
    const updated: TextEditOverlay = {
      ...targetOverlay,
      text: nextText,
    };
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: mergeTextOverlay(prev.textEdits, updated),
    }));
    setSelectedTextId(updated.id);
    setInlineEditingTextId(null);
  };

  const handleMoveOrResizeTextBlock = (
    itemOrEdit: ExtractedTextItem | TextEditOverlay,
    nextRect: {xRatio: number; yRatio: number; widthRatio?: number},
  ) => {
    const base = resolveOverlayFromSelection(itemOrEdit);
    const clamped = clampMovedTextBox(
      nextRect.xRatio,
      nextRect.yRatio,
      nextRect.widthRatio ?? base.widthRatio,
      base.heightRatio,
      snapToGrid,
    );
    const updated: TextEditOverlay = {
      ...base,
      xRatio: clamped.xRatio,
      yRatio: clamped.yRatio,
      widthRatio: nextRect.widthRatio ?? base.widthRatio,
    };
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: mergeTextOverlay(prev.textEdits, updated),
    }));
    setSelectedTextId(updated.id);
  };

  const handlePlaceNewTextAt = (pageIndex: number, xRatio: number, yRatio: number) => {
    const clamped = clampMovedTextBox(xRatio, yRatio, 0.28, 0.032, snapToGrid);
    const id = `new-txt-${Date.now()}`;
    const newBlock: TextEditOverlay = {
      id,
      pageIndex,
      text: 'New Text',
      originalText: '',
      xRatio: clamped.xRatio,
      yRatio: clamped.yRatio,
      widthRatio: 0.28,
      heightRatio: 0.032,
      fontSizePt: 13,
      fontFamily: 'sans',
      align: 'left',
      color: '#111827',
      backgroundColor: 'transparent',
      opacity: 1,
      bold: false,
      italic: false,
      underline: false,
      isNew: true,
      coverBackground: false,
    };
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: [...prev.textEdits, newBlock],
    }));
    setIsPlacingText(false);
    setSelectedTextId(id);
    setInlineEditingTextId(id);
  };

  const handleAddNewTextBlock = () => {
    const currOrig = currentSnapshot.pageOps.pageOrder[currentPagePos];
    const targetPageIndex = currOrig !== undefined && currOrig >= 0 ? currOrig : 0;
    handlePlaceNewTextAt(targetPageIndex, 0.14, 0.16);
  };

  const handleAddDateStamp = () => {
    const currOrig = currentSnapshot.pageOps.pageOrder[currentPagePos];
    const targetPageIndex = currOrig !== undefined && currOrig >= 0 ? currOrig : 0;
    const todayStr = new Date().toISOString().slice(0, 10);
    const id = `date-txt-${Date.now()}`;
    const dateOverlay: TextEditOverlay = {
      id,
      pageIndex: targetPageIndex,
      text: `Date: ${todayStr}`,
      originalText: '',
      xRatio: 0.14,
      yRatio: 0.78,
      widthRatio: 0.26,
      heightRatio: 0.03,
      fontSizePt: 11,
      fontFamily: 'sans',
      align: 'left',
      color: '#1e293b',
      backgroundColor: 'transparent',
      opacity: 1,
      bold: true,
      italic: false,
      underline: false,
      isNew: true,
      coverBackground: false,
    };
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: [...prev.textEdits, dateOverlay],
    }));
    setSelectedTextId(id);
    setMode('editText');
    showToast(todayStr);
  };

  const handleRunFindReplace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!findQuery.trim()) return;
    const {nextEdits, replacedCount} = findAndReplaceTextOverlays(
      allExtractedItems,
      currentSnapshot.textEdits,
      findQuery,
      replaceWith,
      matchCase,
    );
    if (replacedCount > 0) {
      commitSnapshot((prev) => ({
        ...prev,
        textEdits: nextEdits,
      }));
    }
    showToast(`${t.replacedCountNotice} ${replacedCount}`);
  };

  const handleDuplicateSelectedText = () => {
    const curr = getSelectedOverlay();
    if (!curr) return;
    const clamped = clampMovedTextBox(
      curr.xRatio + 0.03,
      curr.yRatio + 0.035,
      curr.widthRatio,
      curr.heightRatio,
      snapToGrid,
    );
    const dupId = `new-txt-${Date.now()}`;
    const copy: TextEditOverlay = {
      ...curr,
      id: dupId,
      sourceItemId: undefined,
      coverXRatio: undefined,
      coverYRatio: undefined,
      coverWidthRatio: undefined,
      coverHeightRatio: undefined,
      xRatio: clamped.xRatio,
      yRatio: clamped.yRatio,
      isNew: true,
      coverBackground: false,
    };
    commitSnapshot((prev) => ({
      ...prev,
      textEdits: [...prev.textEdits, copy],
    }));
    setSelectedTextId(dupId);
    setInlineEditingTextId(null);
  };

  const handleDeleteSelectedText = () => {
    if (!selectedTextId) return;
    const existing = currentSnapshot.textEdits.find(
      (e) => e.id === selectedTextId || e.sourceItemId === selectedTextId,
    );
    if (existing) {
      commitSnapshot((prev) => ({
        ...prev,
        textEdits: prev.textEdits.filter((e) => e.id !== existing.id),
      }));
      setSelectedTextId(null);
      setInlineEditingTextId(null);
      return;
    }
    const extracted = allExtractedItems.find((it) => it.id === selectedTextId);
    if (extracted) {
      const blanked: TextEditOverlay = {
        ...createOverlayFromExtracted(extracted),
        text: '',
      };
      commitSnapshot((prev) => ({
        ...prev,
        textEdits: mergeTextOverlay(prev.textEdits, blanked),
      }));
      setSelectedTextId(null);
    }
  };

  const handlePlaceSignatureAt = (pageIndex: number, xRatio: number, yRatio: number) => {
    if (!pendingSignature) return;
    const widthRatio = pendingSignature.widthRatio || 0.28;
    const heightRatio = Number((widthRatio * 0.34).toFixed(4));
    const clampedX = Math.max(0.02, Math.min(1 - widthRatio, xRatio - widthRatio / 2));
    const clampedY = Math.max(0.02, Math.min(1 - heightRatio, yRatio - heightRatio / 2));
    const sig: PlacedSignature = {
      id: `psig-${Date.now()}`,
      pageIndex,
      dataUrl: pendingSignature.dataUrl,
      signerName: pendingSignature.signerName,
      signerTitle: pendingSignature.signerTitle,
      signedAtIso: new Date().toISOString(),
      xRatio: clampedX,
      yRatio: clampedY,
      widthRatio,
      heightRatio,
      includeVerificationStamp: pendingSignature.includeVerificationStamp,
    };
    commitSnapshot((prev) => ({
      ...prev,
      signatures: [...prev.signatures, sig],
    }));
    setPendingSignature(null);
    showToast(t.signatureAppliedNotice);
  };

  const handleInsertImageFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    try {
      const rawUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Invalid image'));
        reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
        reader.readAsDataURL(chosen);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image load failed'));
        el.src = rawUrl;
      });
      const maxDim = 2200;
      let outUrl = rawUrl;
      const w = img.naturalWidth || img.width || 400;
      const h = img.naturalHeight || img.height || 300;
      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(16, Math.round(w * scale));
        canvas.height = Math.max(16, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          outUrl =
            chosen.type === 'image/png'
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL('image/jpeg', 0.92);
        }
        canvas.width = 0;
        canvas.height = 0;
      }
      setPendingInsertImage({
        dataUrl: outUrl,
        aspect: Math.max(0.15, Math.min(6, w / Math.max(1, h))),
      });
      setMode('annotate');
      setActiveAnnotationTool('image');
      showToast(t.tapToStampHint);
    } catch {
      showToast(t.saveFailedNotice);
    }
  };

  const handlePlaceInsertImageAt = (
    pageIndex: number,
    xRatio: number,
    yRatio: number,
  ) => {
    if (!pendingInsertImage) return;
    const pageMeta = parsed?.pages[pageIndex];
    const pageW = pageMeta?.widthPt ?? 595.28;
    const pageH = pageMeta?.heightPt ?? 841.89;
    const pageAspect = pageW / Math.max(1, pageH);
    const widthRatio = 0.28;
    const heightRatio = Math.min(
      0.55,
      Math.max(0.05, Number(((widthRatio * pageAspect) / pendingInsertImage.aspect).toFixed(4))),
    );
    const clampedX = Math.max(0.02, Math.min(1 - widthRatio - 0.02, xRatio - widthRatio / 2));
    const clampedY = Math.max(0.02, Math.min(1 - heightRatio - 0.02, yRatio - heightRatio / 2));

    commitSnapshot((prev) => ({
      ...prev,
      annotations: [
        ...prev.annotations,
        {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          pageIndex,
          type: 'image',
          color: '#111827',
          strokeWidth: 1,
          opacity: annotationOpacity,
          xRatio: clampedX,
          yRatio: clampedY,
          widthRatio,
          heightRatio,
          imageDataUrl: pendingInsertImage.dataUrl,
        },
      ],
    }));
    setPendingInsertImage(null);
  };

  const saveActionRef = useRef<() => Promise<void>>(async () => {});
  saveActionRef.current = handleSaveToLibrary;

  useEffect(() => {
    const onGlobalShortcut = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const inField =
        targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveActionRef.current();
        return;
      }
      if (mod && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowSearch(true);
        return;
      }
      if (!inField && mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        setHistoryIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (
        !inField &&
        mod &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        setHistoryIndex((i) => Math.min(history.length - 1, i + 1));
        return;
      }
      if (e.key === 'Escape') {
        setPendingInsertImage(null);
        setPendingSignature(null);
        setIsPlacingText(false);
      }
    };
    window.addEventListener('keydown', onGlobalShortcut);
    return () => window.removeEventListener('keydown', onGlobalShortcut);
  }, [history.length]);

  const handleMergePdfFile = async (extraFile: File) => {
    const extraBuf = await extraFile.arrayBuffer();
    const {bytes, pageCount, sha256} = await mergeAnotherPdf(workingBytes, extraBuf);
    const nextBuffer = bytes.slice().buffer;
    setWorkingBytes(nextBuffer);
    setCurrentSha256(sha256);
    setHistory([
      {
        textEdits: [],
        annotations: [],
        signatures: [],
        pageOps: createInitialPageOps(pageCount),
        watermark: null,
      },
    ]);
    setHistoryIndex(0);
  };

  const handleExtractPages = async (positions: number[]) => {
    if (positions.length === 0) return;
    const baseName = file.name.replace(/\.pdf$/i, '');
    const extractedName = `${baseName}_Extracted.pdf`;
    const {bytes, sha256, pageCount} = await extractPagesToPdf(
      workingBytes,
      positions,
      currentSnapshot.pageOps,
      extractedName,
    );
    const now = Date.now();
    const newCopy: StoredPdfFile = {
      id: `pdf-ext-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: extractedName,
      data: bytes.slice().buffer,
      pageCount,
      sizeBytes: bytes.byteLength,
      lastOpenedAt: now,
      updatedAt: now,
      isSigned: false,
      sha256,
    };
    setShowOrganizer(false);
    await onSaveAsDocument(newCopy);
    showToast(t.extractedNotice);
  };

  const handleDeletePagePos = (pos: number) => {
    if (currentSnapshot.pageOps.pageOrder.length <= 1) {
      showToast(t.cannotDeleteLastPage);
      return;
    }
    commitSnapshot((prev) => ({
      ...prev,
      pageOps: deletePageAtPosition(prev.pageOps, pos),
    }));
  };

  const drawTools: Array<{id: AnnotationTool; label: string; icon: React.ReactNode}> = [
    {id: 'pen', label: t.toolPen, icon: <Pen className="h-4 w-4" />},
    {id: 'line', label: t.toolLine, icon: <Minus className="h-4 w-4" />},
    {id: 'arrow', label: t.toolArrow, icon: <ArrowUpRight className="h-4 w-4" />},
    {id: 'doubleArrow', label: t.toolDoubleArrow, icon: <ArrowLeftRight className="h-4 w-4" />},
    {id: 'rect', label: t.toolRect, icon: <Square className="h-4 w-4" />},
    {id: 'circle', label: t.toolCircle, icon: <Circle className="h-4 w-4" />},
    {id: 'whiteout', label: t.toolWhiteout, icon: <Eraser className="h-4 w-4" />},
  ];

  const annotationTools: Array<{id: AnnotationTool; label: string; icon: React.ReactNode}> = [
    {id: 'highlight', label: t.toolHighlight, icon: <Highlighter className="h-4 w-4" />},
    {id: 'note', label: t.toolNote, icon: <MessageSquare className="h-4 w-4" />},
    {id: 'checkmark', label: t.toolCheckmark, icon: <CheckSquare className="h-4 w-4" />},
    {id: 'stamp', label: t.toolStamp, icon: <Stamp className="h-4 w-4" />},
    {id: 'image', label: t.toolInsertImage, icon: <ImagePlus className="h-4 w-4" />},
    {id: 'arrow', label: t.toolArrow, icon: <ArrowUpRight className="h-4 w-4" />},
    {id: 'rect', label: t.toolRect, icon: <Square className="h-4 w-4" />},
    {id: 'whiteout', label: t.toolWhiteout, icon: <Eraser className="h-4 w-4" />},
  ];

  const stampPresets = [t.stampApproved, t.stampConfidential, t.stampDraft, t.stampReviewed];
  const totalDisplayedPages = currentSnapshot.pageOps.pageOrder.length;

  const paperThemeOptions: Array<{id: PaperTheme; label: string}> = [
    {id: 'default', label: t.paperDefault},
    {id: 'sepia', label: t.paperSepia},
    {id: 'night', label: t.paperNight},
  ];

  const renderedEntries =
    viewLayout === 'single'
      ? [
          {
            origIdx:
              currentSnapshot.pageOps.pageOrder[currentPagePos] ??
              currentSnapshot.pageOps.pageOrder[0],
            pos: Math.min(currentPagePos, Math.max(0, totalDisplayedPages - 1)),
          },
        ]
      : currentSnapshot.pageOps.pageOrder.map((origIdx, pos) => ({origIdx, pos}));

  return (
    <div className="flex h-dvh flex-col bg-slate-100 dark:bg-slate-950">
      <input
        ref={insertImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => void handleInsertImageFileSelected(e)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
      {/* Top Contextual Toolbar */}
      <header className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 pt-safe">
        <div className="flex h-14 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label={t.back}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100 max-w-[100px] sm:max-w-[240px]">
                {file.name}
              </h1>
              {(isSignedDoc || currentSha256) && (
                <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {isSignedDoc && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-medium">
                      <ShieldCheck className="h-3 w-3" />
                      {t.signedBadge}
                    </span>
                  )}
                  {currentSha256 && (
                    <span className="hidden md:inline font-mono">
                      {isSignedDoc ? '· ' : ''}
                      {formatShortHexHash(currentSha256, 8)}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => setHistoryIndex((i) => Math.max(0, i - 1))}
              aria-label={t.undo}
              className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={() => setHistoryIndex((i) => Math.min(history.length - 1, i + 1))}
              aria-label={t.redo}
              className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleSaveToLibrary()}
              disabled={isSaving}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl accent-bg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t.save}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSaveAsModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>{t.saveAs}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Read Mode Utility Bar (Search, Paper Theme, Page Jump, Layout, Watermark, Properties, PNG, PDF, Share) */}
      {mode === 'read' && (
        <div className="flex items-center justify-between gap-2 overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3 py-1.5">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearch((s) => !s)}
              aria-pressed={showSearch}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium whitespace-nowrap ${
                showSearch
                  ? 'accent-soft-bg accent-text'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>{t.searchInPdf}</span>
            </button>

            <div
              role="group"
              aria-label={t.paperThemeLabel}
              className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5"
            >
              {paperThemeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaperTheme(opt.id)}
                  className={`min-h-[30px] rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    paperTheme === opt.id
                      ? 'accent-bg text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setViewLayout((v) => (v === 'scroll' ? 'single' : 'scroll'))}
              aria-pressed={viewLayout === 'single'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium whitespace-nowrap ${
                viewLayout === 'single'
                  ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {viewLayout === 'single' ? (
                <Columns2 className="h-3.5 w-3.5" />
              ) : (
                <Rows3 className="h-3.5 w-3.5" />
              )}
              <span>{viewLayout === 'single' ? t.singlePageMode : t.scrollMode}</span>
            </button>

            {totalDisplayedPages > 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = Number.parseInt(pageJumpInput, 10);
                  if (!Number.isNaN(num)) jumpToPagePos(num - 1);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-0.5"
              >
                <button
                  type="button"
                  disabled={currentPagePos <= 0}
                  onClick={() => jumpToPagePos(currentPagePos - 1)}
                  aria-label={t.prevMatch}
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 disabled:opacity-30"
                >
                  <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={totalDisplayedPages}
                  value={pageJumpInput}
                  onChange={(e) => setPageJumpInput(e.target.value)}
                  onBlur={() => {
                    const num = Number.parseInt(pageJumpInput, 10);
                    if (!Number.isNaN(num)) jumpToPagePos(num - 1);
                  }}
                  aria-label={t.goToPageLabel}
                  className="w-10 bg-transparent text-center text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100 focus:outline-none"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pe-0.5">
                  / {totalDisplayedPages}
                </span>
                <button
                  type="button"
                  disabled={currentPagePos >= totalDisplayedPages - 1}
                  onClick={() => jumpToPagePos(currentPagePos + 1)}
                  aria-label={t.nextMatch}
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 disabled:opacity-30"
                >
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                if (currentSnapshot.watermark) {
                  setWmDraft(currentSnapshot.watermark);
                }
                setShowWatermarkModal(true);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium whitespace-nowrap ${
                currentSnapshot.watermark?.text
                  ? 'accent-soft-bg accent-text'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>{t.watermarkButton}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPropertiesModal(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Info className="h-3.5 w-3.5" />
              <span>{t.propertiesButton}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportCurrentPagePng()}
              aria-label={t.exportPng}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileImage className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t.exportPng}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportDownload()}
              aria-label={t.exportPdf}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.exportPdf}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSharePdf()}
              aria-label={t.sharePdf}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.sharePdf}</span>
            </button>
          </div>
        </div>
      )}

      {/* Expandable Search Bar */}
      {showSearch && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveMatchIdx(0);
            }}
            placeholder={t.searchPlaceholder}
            autoFocus
            className="min-h-[40px] flex-1 min-w-[180px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
          />
          <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {searchQuery.trim()
              ? searchMatches.length === 0
                ? t.noMatches
                : `${activeMatchIdx + 1} / ${searchMatches.length} ${t.matchesFound}`
              : ''}
          </span>
          {searchMatches.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setActiveMatchIdx(
                    (i) => (i - 1 + searchMatches.length) % searchMatches.length,
                  )
                }
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {t.prevMatch}
              </button>
              <button
                type="button"
                onClick={() => setActiveMatchIdx((i) => (i + 1) % searchMatches.length)}
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {t.nextMatch}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setShowSearch(false);
              setSearchQuery('');
            }}
            aria-label={t.close}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Contextual Edit Text Sub-bar */}
      {mode === 'editText' && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3 py-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {selectedOverlay ? (
              <div className="flex flex-wrap items-center gap-1.5 w-full justify-between">
                <div className="flex flex-wrap items-center gap-1">
                  <select
                    value={
                      selectedOverlay.customFontName &&
                      selectedOverlay.fontFamily === 'original' &&
                      detectedPdfFonts.includes(selectedOverlay.customFontName)
                        ? `pdf:${selectedOverlay.customFontName}`
                        : selectedOverlay.fontFamily ?? 'sans'
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.startsWith('pdf:')) {
                        updateSelectedOverlay((curr) => ({
                          ...curr,
                          fontFamily: 'original',
                          customFontName: val.slice(4),
                        }));
                      } else {
                        updateSelectedOverlay((curr) => ({
                          ...curr,
                          fontFamily: val as TextFontFamily,
                          customFontName: undefined,
                        }));
                      }
                    }}
                    aria-label={t.fontFamily}
                    className="min-h-[34px] max-w-[165px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs font-medium text-slate-800 dark:text-slate-100"
                  >
                    {(selectedOverlay.sourceFontName || selectedOverlay.fallbackFontFamily) && (
                      <option value="original">
                        {t.fontOriginal}
                        {selectedOverlay.sourceFontName
                          ? ` (${selectedOverlay.sourceFontName})`
                          : ''}
                      </option>
                    )}
                    <option value="sans">{t.fontSans}</option>
                    <option value="serif">{t.fontSerif}</option>
                    <option value="mono">{t.fontMono}</option>
                    <option value="calibri">{t.fontCalibri}</option>
                    <option value="cambria">{t.fontCambria}</option>
                    <option value="georgia">{t.fontGeorgia}</option>
                    <option value="garamond">{t.fontGaramond}</option>
                    <option value="palatino">{t.fontPalatino}</option>
                    <option value="trebuchet">{t.fontTrebuchet}</option>
                    <option value="verdana">{t.fontVerdana}</option>
                    <option value="tahoma">{t.fontTahoma}</option>
                    <option value="roboto">{t.fontRoboto}</option>
                    <option value="opensans">{t.fontOpenSans}</option>
                    <option value="lato">{t.fontLato}</option>
                    <option value="montserrat">{t.fontMontserrat}</option>
                    <option value="merriweather">{t.fontMerriweather}</option>
                    <option value="poppins">{t.fontPoppins}</option>
                    <option value="plusjakarta">{t.fontPlusJakarta}</option>
                    <option value="notoserif">{t.fontNotoSerif}</option>
                    <option value="arabic">{t.fontArabic}</option>
                    <option value="amiri">{t.fontAmiri}</option>
                    {detectedPdfFonts.length > 0 && (
                      <optgroup label={t.pdfFontsGroupLabel}>
                        {detectedPdfFonts.map((fn) => (
                          <option key={fn} value={`pdf:${fn}`}>
                            {fn}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>

                  <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedOverlay((curr) => ({
                          ...curr,
                          fontSizePt: Math.max(7, Number((curr.fontSizePt - 1).toFixed(1))),
                        }))
                      }
                      aria-label="Decrease font size toolbar"
                      className="h-8 w-7 inline-flex items-center justify-center text-slate-700 dark:text-slate-200"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                      {selectedOverlay.fontSizePt}pt
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedOverlay((curr) => ({
                          ...curr,
                          fontSizePt: Math.min(72, Number((curr.fontSizePt + 1).toFixed(1))),
                        }))
                      }
                      aria-label="Increase font size toolbar"
                      className="h-8 w-7 inline-flex items-center justify-center text-slate-700 dark:text-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedOverlay((curr) => ({...curr, bold: !curr.bold}))
                    }
                    aria-label={t.bold}
                    aria-pressed={selectedOverlay.bold}
                    className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border ${
                      selectedOverlay.bold
                        ? 'accent-bg border-transparent text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedOverlay((curr) => ({...curr, italic: !curr.italic}))
                    }
                    aria-label={t.italic}
                    aria-pressed={selectedOverlay.italic}
                    className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border ${
                      selectedOverlay.italic
                        ? 'accent-bg border-transparent text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedOverlay((curr) => ({
                        ...curr,
                        underline: !curr.underline,
                      }))
                    }
                    aria-label={t.underline}
                    aria-pressed={Boolean(selectedOverlay.underline)}
                    className={`h-8 w-8 inline-flex items-center justify-center rounded-lg border ${
                      selectedOverlay.underline
                        ? 'accent-bg border-transparent text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>

                  <div className="hidden sm:inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5">
                    {(
                      [
                        {id: 'left', icon: <AlignLeft className="h-3.5 w-3.5" />, label: t.alignLeft},
                        {
                          id: 'center',
                          icon: <AlignCenter className="h-3.5 w-3.5" />,
                          label: t.alignCenter,
                        },
                        {id: 'right', icon: <AlignRight className="h-3.5 w-3.5" />, label: t.alignRight},
                      ] as const
                    ).map((al) => (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() =>
                          updateSelectedOverlay((curr) => ({...curr, align: al.id}))
                        }
                        aria-label={al.label}
                        className={`h-7 w-7 inline-flex items-center justify-center rounded ${
                          (selectedOverlay.align ?? 'left') === al.id
                            ? 'accent-bg text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {al.icon}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 ps-1">
                    {['#111827', '#1d4ed8', '#b91c1c', '#047857'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          updateSelectedOverlay((curr) => ({...curr, color: col}))
                        }
                        aria-label={`${t.textColor} ${col}`}
                        className={`h-5 w-5 rounded-full border-2 ${
                          selectedOverlay.color === col
                            ? 'border-slate-900 dark:border-white scale-110'
                            : 'border-transparent'
                        }`}
                        style={{backgroundColor: col}}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedOverlay((curr) => ({
                        ...curr,
                        xRatio: Math.max(0.02, Number(((1 - curr.widthRatio) / 2).toFixed(4))),
                      }))
                    }
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    <AlignCenter className="h-3.5 w-3.5" />
                    <span>{t.centerHorizLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnapToGrid((s) => !s)}
                    aria-pressed={snapToGrid}
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                      snapToGrid
                        ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Grid className="h-3.5 w-3.5" />
                    <span>{t.snapToGridLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTextDraft(selectedOverlay)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>{t.textStyleMore}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateSelectedText}
                    aria-label={t.duplicateText}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNewTextBlock}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg accent-bg px-2.5 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.addNewText}</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.editTextHint} ({allExtractedItems.length} {t.editableBlocksCount})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowFindReplace((f) => !f)}
                    aria-pressed={showFindReplace}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      showFindReplace
                        ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Replace className="h-3.5 w-3.5" />
                    <span>{t.findReplaceBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnapToGrid((s) => !s)}
                    aria-pressed={snapToGrid}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      snapToGrid
                        ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Grid className="h-3.5 w-3.5" />
                    <span>{t.snapToGridLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlacingText((p) => !p)}
                    aria-pressed={isPlacingText}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isPlacingText
                        ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <MousePointerClick className="h-3.5 w-3.5" />
                    <span>{t.tapPageToAddText}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNewTextBlock}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl accent-bg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.addNewText}</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {showFindReplace && (
            <form
              onSubmit={handleRunFindReplace}
              className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder={t.findTextLabel}
                aria-label={t.findTextLabel}
                className="min-h-[36px] flex-1 min-w-[130px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={replaceWith}
                onChange={(e) => setReplaceWith(e.target.value)}
                placeholder={t.replaceWithLabel}
                aria-label={t.replaceWithLabel}
                className="min-h-[36px] flex-1 min-w-[130px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={matchCase}
                  onChange={(e) => setMatchCase(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[var(--accent-primary)]"
                />
                <span>{t.matchCaseLabel}</span>
              </label>
              <button
                type="submit"
                disabled={!findQuery.trim()}
                className="min-h-[36px] rounded-lg accent-bg px-3 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
              >
                {t.replaceAllBtn}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Draw Mode Sub-bar */}
      {mode === 'draw' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {drawTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveAnnotationTool(tool.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeAnnotationTool === tool.id
                    ? 'accent-bg text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['#111827', '#dc2626', '#2563eb', '#059669', '#d97706'].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setAnnotationColor(col)}
                aria-label={`Draw color ${col}`}
                className={`h-6 w-6 rounded-full border-2 ${
                  annotationColor === col
                    ? 'border-slate-900 dark:border-white scale-110'
                    : 'border-transparent'
                }`}
                style={{backgroundColor: col}}
              />
            ))}
            <input
              type="color"
              value={annotationColor}
              onChange={(e) => setAnnotationColor(e.target.value)}
              aria-label="Custom draw color"
              className="h-7 w-7 cursor-pointer rounded border border-slate-200 dark:border-slate-700 bg-transparent p-0"
            />
            <select
              value={annotationStroke}
              onChange={(e) => setAnnotationStroke(Number(e.target.value))}
              aria-label={t.strokeSize}
              className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value={2}>2px</option>
              <option value={3}>3px</option>
              <option value={6}>6px</option>
              <option value={10}>10px</option>
            </select>
            <button
              type="button"
              onClick={() => setAnnotationDashed((d) => !d)}
              aria-pressed={annotationDashed}
              className={`inline-flex min-h-[34px] items-center rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap ${
                annotationDashed
                  ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {t.dashedStrokeLabel}
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>{Math.round(annotationOpacity * 100)}%</span>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.1}
                value={annotationOpacity}
                onChange={(e) => setAnnotationOpacity(Number(e.target.value))}
                aria-label={t.opacityLabel}
                className="w-16 accent-[var(--accent-primary)]"
              />
            </label>
            {currentSnapshot.annotations.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  commitSnapshot((prev) => ({
                    ...prev,
                    annotations: [],
                  }))
                }
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/50 px-2.5 text-xs font-medium text-red-600 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.clearDrawings}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sign Mode Sub-bar */}
      {mode === 'sign' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 py-2">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {pendingSignature ? t.tapPageToPlaceSignature : t.signDocumentTitle}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddDateStamp}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{t.addDateStampBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSignatureModal(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl accent-bg px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{t.signDocumentTitle}</span>
            </button>
          </div>
        </div>
      )}

      {/* Annotate Mode Sub-bar */}
      {mode === 'annotate' && (
        <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {annotationTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveAnnotationTool(tool.id);
                    if (tool.id === 'image') {
                      insertImageInputRef.current?.click();
                      return;
                    }
                    if (tool.id === 'highlight') setAnnotationColor('#facc15');
                    else if (tool.id === 'rect' || tool.id === 'stamp') setAnnotationColor('#dc2626');
                    else if (tool.id === 'checkmark') setAnnotationColor('#059669');
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeAnnotationTool === tool.id
                      ? 'accent-bg text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tool.icon}
                  <span>{tool.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {['#facc15', '#dc2626', '#2563eb', '#059669'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setAnnotationColor(col)}
                  aria-label={`Annotation color ${col}`}
                  className={`h-6 w-6 rounded-full border-2 ${
                    annotationColor === col
                      ? 'border-slate-900 dark:border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{backgroundColor: col}}
                />
              ))}
              <input
                type="color"
                value={annotationColor}
                onChange={(e) => setAnnotationColor(e.target.value)}
                aria-label="Custom annotation color"
                className="h-7 w-7 cursor-pointer rounded border border-slate-200 dark:border-slate-700 bg-transparent p-0"
              />
            </div>
          </div>

          {activeAnnotationTool === 'stamp' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              {stampPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setActiveStampText(preset)}
                  className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold tracking-wide transition-colors ${
                    activeStampText === preset
                      ? 'accent-bg text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                type="text"
                value={activeStampText}
                onChange={(e) => setActiveStampText(e.target.value)}
                placeholder={t.stampCustomPlaceholder}
                aria-label={t.toolStamp}
                className="min-h-[32px] w-36 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.tapToStampHint}
              </span>
            </div>
          )}

          {activeAnnotationTool === 'image' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {pendingInsertImage ? t.tapToStampHint : t.toolInsertImage}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => insertImageInputRef.current?.click()}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg accent-bg px-3 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{t.toolInsertImage}</span>
                </button>
                {pendingInsertImage && (
                  <button
                    type="button"
                    onClick={() => setPendingInsertImage(null)}
                    className="inline-flex min-h-[32px] items-center rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    {t.close}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main PDF Scroll Viewport */}
      <div
        ref={scrollContainerRef}
        className="relative flex-1 overflow-y-auto overflow-x-auto px-3 py-5"
      >
        <div className="mx-auto flex flex-col items-center gap-6 pb-8">
          {!parsed ? (
            <div className="py-20 text-sm text-slate-500 dark:text-slate-400">
              Loading PDF...
            </div>
          ) : (
            renderedEntries.map(({origIdx, pos}) => {
              const pageInfo = origIdx >= 0 ? parsed.pages[origIdx] : undefined;
              return (
                <div
                  key={`page-pos-${pos}-${origIdx}`}
                  ref={(el) => {
                    pagePosRefs.current[pos] = el;
                  }}
                >
                  <PdfPageCanvas
                    pdfProxy={parsed.pdfProxy}
                    sourcePageIndex={origIdx}
                    blankTemplate={currentSnapshot.pageOps.pageTemplates?.[pos] ?? 'blank'}
                    displayPageNumber={pos + 1}
                    totalPages={totalDisplayedPages}
                    pageWidthPt={pageInfo?.widthPt ?? 595.28}
                    rotationDeg={currentSnapshot.pageOps.rotations[pos] ?? 0}
                    renderWidthPx={renderWidthPx}
                    paperTheme={paperTheme}
                    mode={mode}
                    snapToGrid={snapToGrid}
                    activeAnnotationTool={activeAnnotationTool}
                    annotationColor={annotationColor}
                    annotationStroke={annotationStroke}
                    annotationDashed={annotationDashed}
                    annotationOpacity={annotationOpacity}
                    activeStampText={activeStampText}
                    watermark={currentSnapshot.watermark}
                    extractedItems={pageInfo?.textItems ?? []}
                    textEdits={currentSnapshot.textEdits}
                    annotations={currentSnapshot.annotations}
                    signatures={currentSnapshot.signatures}
                    hasPendingSignature={Boolean(pendingSignature)}
                    pendingInsertImage={pendingInsertImage}
                    highlightedItemIds={highlightedItemIds}
                    deletePageLabel={t.deletePageShort}
                    selectedTextId={selectedTextId}
                    inlineEditingTextId={inlineEditingTextId}
                    isPlacingText={isPlacingText}
                    editLabels={{
                      editInline: t.editInline,
                      styleMore: t.textStyleMore,
                      duplicate: t.duplicateText,
                      deleteOrReset: t.deleteTextBlock,
                    }}
                    onSelectTextBlock={handleSelectTextBlock}
                    onStartInlineEdit={handleStartInlineEdit}
                    onCommitInlineText={handleCommitInlineText}
                    onCancelInlineEdit={() => setInlineEditingTextId(null)}
                    onMoveOrResizeTextBlock={handleMoveOrResizeTextBlock}
                    onAdjustSelectedFontSize={(deltaPt) =>
                      updateSelectedOverlay((curr) => ({
                        ...curr,
                        fontSizePt: Math.max(
                          7,
                          Math.min(72, Number((curr.fontSizePt + deltaPt).toFixed(1))),
                        ),
                      }))
                    }
                    onOpenInspectorForSelected={() => {
                      const curr = getSelectedOverlay();
                      if (curr) setEditingTextDraft(curr);
                    }}
                    onDuplicateSelectedText={handleDuplicateSelectedText}
                    onDeleteSelectedText={handleDeleteSelectedText}
                    onPlaceNewTextAt={handlePlaceNewTextAt}
                    onAddAnnotation={(ann: PdfAnnotation) => {
                      commitSnapshot((prev) => ({
                        ...prev,
                        annotations: [...prev.annotations, ann],
                      }));
                    }}
                    onMoveAnnotation={(id, xRatio, yRatio) => {
                      commitSnapshot((prev) => ({
                        ...prev,
                        annotations: prev.annotations.map((a) =>
                          a.id === id ? {...a, xRatio, yRatio} : a,
                        ),
                      }));
                    }}
                    onDeleteAnnotation={(id: string) => {
                      commitSnapshot((prev) => ({
                        ...prev,
                        annotations: prev.annotations.filter((a) => a.id !== id),
                      }));
                    }}
                    onPlaceInsertImageAt={handlePlaceInsertImageAt}
                    onPlaceSignatureAt={handlePlaceSignatureAt}
                    onMoveSignature={(id, xRatio, yRatio) => {
                      commitSnapshot((prev) => ({
                        ...prev,
                        signatures: prev.signatures.map((s) =>
                          s.id === id ? {...s, xRatio, yRatio} : s,
                        ),
                      }));
                    }}
                    onDeleteSignature={(id: string) => {
                      commitSnapshot((prev) => ({
                        ...prev,
                        signatures: prev.signatures.filter((s) => s.id !== id),
                      }));
                    }}
                    onRequestNoteText={(pageIndex, xRatio, yRatio) => {
                      setPendingNoteCoords({pageIndex, xRatio, yRatio});
                      setNoteDraft('');
                    }}
                    onDeleteThisPage={() => handleDeletePagePos(pos)}
                  />
                </div>
              );
            })
          )}

          {parsed && viewLayout === 'single' && totalDisplayedPages > 1 && (
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={currentPagePos <= 0}
                onClick={() => jumpToPagePos(currentPagePos - 1)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                <span>{t.prevMatch}</span>
              </button>
              <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {currentPagePos + 1} / {totalDisplayedPages}
              </span>
              <button
                type="button"
                disabled={currentPagePos >= totalDisplayedPages - 1}
                onClick={() => jumpToPagePos(currentPagePos + 1)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-30"
              >
                <span>{t.nextMatch}</span>
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>

        {/* Floating Zoom Control */}
        <div className="fixed bottom-20 end-4 z-30 flex items-center gap-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-1 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label={t.zoomOut}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomScale(1)}
            aria-label={t.fitWidth}
            className="min-h-[40px] px-2 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200"
          >
            {Math.round(zoomScale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            aria-label={t.zoomIn}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>

        {statusToast && (
          <div
            role="status"
            className="fixed top-[calc(env(safe-area-inset-top,0px)+4rem)] start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-40 flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 shadow-lg"
          >
            <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
            <span>{statusToast}</span>
          </div>
        )}
      </div>

      {/* Bottom Editor Dock */}
      <nav
        aria-label="PDF Editor tools"
        className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pb-safe"
      >
        <div className="grid h-16 grid-cols-6">
        <button
          type="button"
          onClick={() => {
            setMode('read');
            setPendingSignature(null);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            mode === 'read' ? 'accent-text font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modeRead}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('editText');
            setPendingSignature(null);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            mode === 'editText'
              ? 'accent-text font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Type className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modeEditText}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('draw');
            setActiveAnnotationTool('pen');
            setAnnotationColor('#dc2626');
            setPendingSignature(null);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            mode === 'draw' ? 'accent-text font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Brush className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modeDraw}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('sign');
            setShowSignatureModal(true);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            mode === 'sign' ? 'accent-text font-semibold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <PenTool className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modeSign}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('annotate');
            setActiveAnnotationTool('highlight');
            setAnnotationColor('#facc15');
            setPendingSignature(null);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            mode === 'annotate'
              ? 'accent-text font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Highlighter className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modeAnnotate}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowOrganizer(true);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors ${
            showOrganizer
              ? 'accent-text font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Layers className="h-5 w-5" />
          <span className="truncate max-w-full px-0.5">{t.modePages}</span>
        </button>
        </div>
      </nav>

      {/* Modals */}
      {showSaveAsModal && (
        <SaveAsModal
          t={t}
          currentName={file.name}
          onClose={() => setShowSaveAsModal(false)}
          onConfirmSaveAs={handleConfirmSaveAs}
        />
      )}

      {showWatermarkModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.watermarkTitle}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitSnapshot((prev) => ({
                ...prev,
                watermark: wmDraft.text.trim() ? {...wmDraft} : null,
              }));
              setShowWatermarkModal(false);
            }}
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.watermarkTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowWatermarkModal(false)}
                aria-label={t.close}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.watermarkTextLabel}
              </label>
              <input
                type="text"
                value={wmDraft.text}
                onChange={(e) => setWmDraft((d) => ({...d, text: e.target.value}))}
                placeholder={t.watermarkPlaceholder}
                autoFocus
                className="min-h-[44px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.watermarkOpacityLabel} ({Math.round(wmDraft.opacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.08}
                  max={0.45}
                  step={0.02}
                  value={wmDraft.opacity}
                  onChange={(e) =>
                    setWmDraft((d) => ({...d, opacity: Number(e.target.value)}))
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.watermarkSizeLabel} ({wmDraft.fontSizePt}pt)
                </label>
                <input
                  type="range"
                  min={22}
                  max={72}
                  step={2}
                  value={wmDraft.fontSizePt}
                  onChange={(e) =>
                    setWmDraft((d) => ({...d, fontSizePt: Number(e.target.value)}))
                  }
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {['#64748b', '#dc2626', '#2563eb', '#059669'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setWmDraft((d) => ({...d, color: col}))}
                  aria-label={`Watermark color ${col}`}
                  className={`h-7 w-7 rounded-full border-2 ${
                    wmDraft.color === col
                      ? 'border-slate-900 dark:border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{backgroundColor: col}}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  commitSnapshot((prev) => ({...prev, watermark: null}));
                  setShowWatermarkModal(false);
                }}
                className="min-h-[42px] rounded-xl border border-red-200 dark:border-red-900/50 px-3 text-xs font-semibold text-red-600 dark:text-red-400"
              >
                {t.removeWatermark}
              </button>
              <button
                type="submit"
                className="min-h-[42px] flex-1 rounded-xl accent-bg px-4 text-xs font-semibold text-white"
              >
                {t.applyWatermark}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPropertiesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.propertiesTitle}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMetadataDirty(true);
              setShowPropertiesModal(false);
              showToast(t.propertiesSavedNotice);
            }}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.propertiesTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowPropertiesModal(false)}
                aria-label={t.close}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.docTitleLabel}
              </label>
              <input
                type="text"
                value={metadata.title}
                onChange={(e) => setMetadata((m) => ({...m, title: e.target.value}))}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.docAuthorLabel}
              </label>
              <input
                type="text"
                value={metadata.author}
                onChange={(e) => setMetadata((m) => ({...m, author: e.target.value}))}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.docSubjectLabel}
              </label>
              <input
                type="text"
                value={metadata.subject}
                onChange={(e) => setMetadata((m) => ({...m, subject: e.target.value}))}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.docKeywordsLabel}
              </label>
              <input
                type="text"
                value={metadata.keywords}
                onChange={(e) => setMetadata((m) => ({...m, keywords: e.target.value}))}
                className="min-h-[40px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            {currentSha256 && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-3 py-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 break-all">
                {t.documentHashLabel}: {currentSha256}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPropertiesModal(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.close}
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl accent-bg px-4 text-xs font-semibold text-white"
              >
                {t.saveProperties}
              </button>
            </div>
          </form>
        </div>
      )}

      {editingTextDraft && (
        <TextEditModal
          t={t}
          draft={editingTextDraft}
          detectedFonts={detectedPdfFonts}
          onClose={() => setEditingTextDraft(null)}
          onApply={(updated) => {
            commitSnapshot((prev) => ({
              ...prev,
              textEdits: mergeTextOverlay(prev.textEdits, updated),
            }));
            setSelectedTextId(updated.id);
            setEditingTextDraft(null);
          }}
          onDuplicate={(item) => {
            const clamped = clampMovedTextBox(
              item.xRatio + 0.03,
              item.yRatio + 0.035,
              item.widthRatio,
              item.heightRatio,
              snapToGrid,
            );
            const dupId = `new-txt-${Date.now()}`;
            const copy: TextEditOverlay = {
              ...item,
              id: dupId,
              sourceItemId: undefined,
              coverXRatio: undefined,
              coverYRatio: undefined,
              coverWidthRatio: undefined,
              coverHeightRatio: undefined,
              xRatio: clamped.xRatio,
              yRatio: clamped.yRatio,
              isNew: true,
              coverBackground: false,
            };
            commitSnapshot((prev) => ({
              ...prev,
              textEdits: [...prev.textEdits, copy],
            }));
            setSelectedTextId(dupId);
            setEditingTextDraft(null);
          }}
          onRevertOrDelete={(id) => {
            commitSnapshot((prev) => ({
              ...prev,
              textEdits: prev.textEdits.filter((e) => e.id !== id),
            }));
            setSelectedTextId(null);
            setEditingTextDraft(null);
          }}
        />
      )}

      {showSignatureModal && (
        <SignatureModal
          t={t}
          savedSignatures={savedSignatures}
          defaultSignerName={defaultSignerName}
          requirePin={requirePinToSign}
          signingPinHash={signingPinHash}
          pinUnlocked={pinUnlocked}
          onUnlockPin={() => setPinUnlocked(true)}
          onDeleteSignature={onDeleteSignature}
          onClose={() => setShowSignatureModal(false)}
          onConfirmSignature={async (payload) => {
            if (payload.saveForReuse) {
              await onSaveSignatureForReuse(payload.signerName, payload.dataUrl);
            }
            setPendingSignature({
              dataUrl: payload.dataUrl,
              signerName: payload.signerName,
              signerTitle: payload.signerTitle,
              widthRatio: payload.widthRatio,
              includeVerificationStamp: payload.includeVerificationStamp,
            });
            setShowSignatureModal(false);
            setMode('sign');
          }}
        />
      )}

      {showOrganizer && (
        <PageOrganizerPanel
          t={t}
          pdfProxy={parsed?.pdfProxy ?? null}
          pageOps={currentSnapshot.pageOps}
          onMovePage={(fromPos, toPos) => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: movePageInOrder(prev.pageOps, fromPos, toPos),
            }));
          }}
          onRotatePage={(pos, deltaDegrees = 90) => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: rotatePageAtPosition(prev.pageOps, pos, deltaDegrees),
            }));
          }}
          onRotateAll={() => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: rotateAllPagesInOrder(prev.pageOps, 90),
            }));
          }}
          onReverseOrder={() => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: reversePageOrder(prev.pageOps),
            }));
          }}
          onDuplicatePage={(pos) => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: duplicatePageAtPosition(prev.pageOps, pos),
            }));
          }}
          onInsertBlankAfter={(pos, template: BlankPageTemplate) => {
            commitSnapshot((prev) => ({
              ...prev,
              pageOps: insertBlankPageAfter(prev.pageOps, pos, template),
            }));
          }}
          onDeletePage={(pos) => handleDeletePagePos(pos)}
          onExtractPages={(positions) => void handleExtractPages(positions)}
          onMergePdfFile={(f) => {
            void handleMergePdfFile(f);
            setShowOrganizer(false);
          }}
          onClose={() => setShowOrganizer(false)}
        />
      )}

      {pendingNoteCoords && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t.toolNote}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (noteDraft.trim()) {
                commitSnapshot((prev) => ({
                  ...prev,
                  annotations: [
                    ...prev.annotations,
                    {
                      id: `note-${Date.now()}`,
                      pageIndex: pendingNoteCoords.pageIndex,
                      type: 'note',
                      color: '#facc15',
                      strokeWidth: 2,
                      xRatio: pendingNoteCoords.xRatio,
                      yRatio: pendingNoteCoords.yRatio,
                      widthRatio: 0.2,
                      heightRatio: 0.04,
                      noteText: noteDraft.trim(),
                    },
                  ],
                }));
              }
              setPendingNoteCoords(null);
            }}
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 accent-text" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.notePrompt}
              </h3>
            </div>
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              autoFocus
              className="min-h-[44px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingNoteCoords(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.close}
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl accent-bg px-4 text-xs font-semibold text-white"
              >
                {t.applyEdit}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
