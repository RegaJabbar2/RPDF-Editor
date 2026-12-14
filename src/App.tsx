import {useEffect, useRef, useState} from 'react';
import {Combine, FileText, ScanLine, Settings} from 'lucide-react';
import {CombinePdfsView} from './components/CombinePdfsView';
import {PdfEditorWorkspace} from './components/PdfEditorWorkspace';
import {PdfFilesView} from './components/PdfFilesView';
import {ScanView} from './components/ScanView';
import {SettingsView} from './components/SettingsView';
import {getTranslations, isRtlLanguage} from './i18n/translations';
import type {AppSettings, AppTab, SavedSignature, StoredPdfFile} from './types/pdf';
import {
  clearAllSignatures,
  clearAllStoredPdfs,
  deleteSavedSignature,
  deleteStoredPdf,
  deleteStoredPdfs,
  listSavedSignatures,
  listStoredPdfs,
  loadSettings,
  markInitialSampleSeeded,
  saveSettings,
  saveSignatureItem,
  saveStoredPdf,
  wasInitialSampleSeeded,
} from './utils/offlineStorage';
import {
  computeSha256Hex,
  createBlankPdfDocument,
  createSampleEditablePdf,
  loadPdfForViewing,
} from './utils/pdfEngine';

const APP_ICON_URL =
  '/assets/aistudio/Gemini_Generated_Image_26m46o26m46o26m4_0bee538e.jpeg';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<AppTab>('files');
  const [files, setFiles] = useState<StoredPdfFile[]>([]);
  const [savedSignatures, setSavedSignatures] = useState<SavedSignature[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  const [activePdf, setActivePdf] = useState<StoredPdfFile | null>(null);

  const deletedIdsRef = useRef<Set<string>>(new Set());
  const clearEpochRef = useRef(0);

  const t = getTranslations(settings.language);
  const isRtl = isRtlLanguage(settings.language);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.darkMode);
    root.setAttribute('data-theme', settings.colorTheme);
    root.dir = isRtl ? 'rtl' : 'ltr';
    root.lang = settings.language;
    saveSettings(settings);
    const androidBridge = (
      window as unknown as {
        AndroidPdfBridge?: {
          setSystemDarkMode?: (dark: boolean) => void;
        };
      }
    ).AndroidPdfBridge;
    androidBridge?.setSystemDarkMode?.(settings.darkMode);
  }, [settings, isRtl]);

  const addSampleDocument = async (): Promise<StoredPdfFile> => {
    const sample = await createSampleEditablePdf();
    const buffer = sample.bytes.slice().buffer;
    const now = Date.now();
    const item: StoredPdfFile = {
      id: `pdf-sample-${now}-${Math.random().toString(36).slice(2, 5)}`,
      name: 'Sample_Service_Agreement.pdf',
      data: buffer,
      pageCount: sample.pageCount,
      sizeBytes: sample.bytes.byteLength,
      lastOpenedAt: now,
      updatedAt: now,
      isSigned: false,
      isFavorite: false,
      sha256: sample.sha256,
    };
    await markInitialSampleSeeded();
    await saveStoredPdf(item, {isNew: true});
    setFiles((prev) => [item, ...prev.filter((f) => f.id !== item.id)]);
    return item;
  };

  useEffect(() => {
    let active = true;
    const initEpoch = clearEpochRef.current;
    const init = async () => {
      try {
        const [storedPdfs, sigs, alreadySeeded] = await Promise.all([
          listStoredPdfs(),
          listSavedSignatures(),
          wasInitialSampleSeeded(),
        ]);
        if (!active || clearEpochRef.current !== initEpoch) return;

        const cleanStored = storedPdfs.filter((f) => !deletedIdsRef.current.has(f.id));

        if (cleanStored.length === 0 && !alreadySeeded) {
          await markInitialSampleSeeded();
          const sample = await createSampleEditablePdf();
          if (!active || clearEpochRef.current !== initEpoch) return;
          const buffer = sample.bytes.slice().buffer;
          const now = Date.now();
          const sampleDoc: StoredPdfFile = {
            id: 'pdf-sample-initial',
            name: 'Sample_Service_Agreement.pdf',
            data: buffer,
            pageCount: sample.pageCount,
            sizeBytes: sample.bytes.byteLength,
            lastOpenedAt: now,
            updatedAt: now,
            isSigned: false,
            isFavorite: false,
            sha256: sample.sha256,
          };
          if (!deletedIdsRef.current.has(sampleDoc.id)) {
            await saveStoredPdf(sampleDoc, {isNew: true});
            if (active && clearEpochRef.current === initEpoch) setFiles([sampleDoc]);
          }
        } else {
          setFiles(cleanStored);
        }
        if (active) setSavedSignatures(sigs);
      } finally {
        if (active) setIsLoadingFiles(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({...prev, ...partial}));
  };

  const openPdfBufferInEditor = async (fileName: string, buffer: ArrayBuffer) => {
    const [parsed, sha256] = await Promise.all([
      loadPdfForViewing(buffer),
      computeSha256Hex(buffer),
    ]);
    const now = Date.now();
    const safeName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    const item: StoredPdfFile = {
      id: `pdf-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: safeName,
      data: buffer,
      pageCount: parsed.pageCount,
      sizeBytes: buffer.byteLength,
      lastOpenedAt: now,
      updatedAt: now,
      isSigned: false,
      isFavorite: false,
      sha256,
    };
    await markInitialSampleSeeded();
    await saveStoredPdf(item, {isNew: true});
    setFiles((prev) => [item, ...prev.filter((f) => f.id !== item.id)]);
    setActiveTab('files');
    setActivePdf(item);
  };

  const handleOpenLocalFile = async (rawFile: File) => {
    const buffer = await rawFile.arrayBuffer();
    await openPdfBufferInEditor(rawFile.name, buffer);
  };

  useEffect(() => {
    const consumeAndroidExternalPdf = async () => {
      const bridge = (
        window as unknown as {
          AndroidPdfBridge?: {
            consumePendingOpenedPdf?: () => string;
          };
        }
      ).AndroidPdfBridge;
      const rawJson = bridge?.consumePendingOpenedPdf?.();
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson) as {name?: string; base64?: string};
        if (!parsed.base64) return;
        const bin = atob(parsed.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        await openPdfBufferInEditor(parsed.name || 'Opened_Document.pdf', bytes.buffer);
      } catch {
        // Ignore malformed external payload safely
      }
    };

    void consumeAndroidExternalPdf();
    const retryTimer = window.setTimeout(() => void consumeAndroidExternalPdf(), 450);
    const onExternalPdf = () => {
      void consumeAndroidExternalPdf();
    };
    window.addEventListener('rpdf-open-external', onExternalPdf);

    // PWA File Handling API ("Open with RPDF-Editor" on Android/Desktop)
    const launchQueue = (
      window as unknown as {
        launchQueue?: {
          setConsumer?: (
            cb: (params: {files?: Array<{getFile: () => Promise<File>}>}) => void,
          ) => void;
        };
      }
    ).launchQueue;
    launchQueue?.setConsumer?.(async (launchParams) => {
      if (!launchParams?.files || launchParams.files.length === 0) return;
      for (const handle of launchParams.files) {
        try {
          const f = await handle.getFile();
          if (f && (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))) {
            await handleOpenLocalFile(f);
            break;
          }
        } catch {
          // Ignore unreadable handle
        }
      }
    });

    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
      }
    };
    const onDrop = (e: DragEvent) => {
      const dropped = Array.from(e.dataTransfer?.files ?? []).find(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
      );
      if (dropped) {
        e.preventDefault();
        void handleOpenLocalFile(dropped);
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);

    return () => {
      window.clearTimeout(retryTimer);
      window.removeEventListener('rpdf-open-external', onExternalPdf);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  const handleCreateBlankPdf = async () => {
    const blank = await createBlankPdfDocument('blank', `Document_${new Date().toISOString().slice(0, 10)}.pdf`);
    const now = Date.now();
    const item: StoredPdfFile = {
      id: `pdf-blank-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: `Document_${new Date().toISOString().slice(0, 10)}.pdf`,
      data: blank.bytes.slice().buffer,
      pageCount: blank.pageCount,
      sizeBytes: blank.bytes.byteLength,
      lastOpenedAt: now,
      updatedAt: now,
      isSigned: false,
      isFavorite: false,
      sha256: blank.sha256,
    };
    await markInitialSampleSeeded();
    await saveStoredPdf(item, {isNew: true});
    setFiles((prev) => [item, ...prev]);
    setActivePdf(item);
  };

  const handleSelectRecentPdf = async (file: StoredPdfFile) => {
    if (deletedIdsRef.current.has(file.id)) return;
    const epoch = clearEpochRef.current;
    const touched: StoredPdfFile = {...file, lastOpenedAt: Date.now()};
    setFiles((prev) =>
      prev.some((f) => f.id === file.id)
        ? [touched, ...prev.filter((f) => f.id !== file.id)].sort(
            (a, b) => b.lastOpenedAt - a.lastOpenedAt,
          )
        : prev,
    );
    setActivePdf(touched);
    if (clearEpochRef.current === epoch && !deletedIdsRef.current.has(file.id)) {
      await saveStoredPdf(touched, {isNew: false});
    }
  };

  const handleDeletePdf = async (id: string) => {
    deletedIdsRef.current.add(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setActivePdf((curr) => (curr?.id === id ? null : curr));
    await markInitialSampleSeeded();
    await deleteStoredPdf(id);
  };

  const handleDeleteMultiplePdfs = async (ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    for (const id of ids) deletedIdsRef.current.add(id);
    setFiles((prev) => prev.filter((f) => !idSet.has(f.id)));
    setActivePdf((curr) => (curr && idSet.has(curr.id) ? null : curr));
    await markInitialSampleSeeded();
    await deleteStoredPdfs(ids);
  };

  const handleClearAllPdfs = async () => {
    clearEpochRef.current += 1;
    setFiles((prev) => {
      for (const f of prev) deletedIdsRef.current.add(f.id);
      return [];
    });
    setActivePdf(null);
    await clearAllStoredPdfs();
  };

  const handleRenamePdf = async (id: string, nextName: string) => {
    if (deletedIdsRef.current.has(id)) return;
    const target = files.find((f) => f.id === id);
    if (!target) return;
    const updated: StoredPdfFile = {...target, name: nextName, updatedAt: Date.now()};
    setFiles((prev) => prev.map((f) => (f.id === id ? updated : f)));
    if (!deletedIdsRef.current.has(id)) {
      await saveStoredPdf(updated, {isNew: false});
    }
  };

  const handleToggleFavoritePdf = async (id: string) => {
    if (deletedIdsRef.current.has(id)) return;
    const target = files.find((f) => f.id === id);
    if (!target) return;
    const updated: StoredPdfFile = {
      ...target,
      isFavorite: !target.isFavorite,
      updatedAt: Date.now(),
    };
    setFiles((prev) => prev.map((f) => (f.id === id ? updated : f)));
    if (!deletedIdsRef.current.has(id)) {
      await saveStoredPdf(updated, {isNew: false});
    }
  };

  const handleDuplicatePdf = async (source: StoredPdfFile) => {
    const now = Date.now();
    const baseName = source.name.replace(/\.pdf$/i, '');
    const copy: StoredPdfFile = {
      ...source,
      id: `pdf-dup-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${baseName}_Copy.pdf`,
      data: source.data.slice(0),
      lastOpenedAt: now,
      updatedAt: now,
    };
    await saveStoredPdf(copy, {isNew: true});
    setFiles((prev) => [copy, ...prev]);
  };

  const handleExportStoredPdf = (file: StoredPdfFile) => {
    const safeName = file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`;
    const bytes = new Uint8Array(file.data.slice(0));
    const androidBridge = (
      window as unknown as {
        AndroidPdfBridge?: {
          savePdfBase64?: (b64: string, name: string) => boolean;
        };
      }
    ).AndroidPdfBridge;

    if (androidBridge?.savePdfBase64) {
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
        binary += String.fromCharCode(...slice);
      }
      if (androidBridge.savePdfBase64(btoa(binary), safeName)) return;
    }

    const blob = new Blob([bytes.buffer], {type: 'application/pdf'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleGeneratedPdfCreated = async (
    name: string,
    bytes: Uint8Array,
    sha256: string,
    pageCount: number,
  ) => {
    const now = Date.now();
    const item: StoredPdfFile = {
      id: `gen-pdf-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      data: bytes.slice().buffer,
      pageCount,
      sizeBytes: bytes.byteLength,
      lastOpenedAt: now,
      updatedAt: now,
      isSigned: false,
      isFavorite: false,
      sha256,
    };
    await markInitialSampleSeeded();
    await saveStoredPdf(item, {isNew: true});
    setFiles((prev) => [item, ...prev]);
    setActiveTab('files');
    setActivePdf(item);
  };

  const handleSaveDocumentFromEditor = async (updated: StoredPdfFile): Promise<boolean> => {
    if (deletedIdsRef.current.has(updated.id)) return false;
    const ok = await saveStoredPdf(updated, {isNew: false});
    if (!ok) return false;
    setFiles((prev) =>
      [updated, ...prev.filter((f) => f.id !== updated.id)].sort(
        (a, b) => b.lastOpenedAt - a.lastOpenedAt,
      ),
    );
    setActivePdf(updated);
    return true;
  };

  const handleSaveAsDocumentFromEditor = async (newCopy: StoredPdfFile): Promise<boolean> => {
    const ok = await saveStoredPdf(newCopy, {isNew: true});
    if (!ok) return false;
    setFiles((prev) =>
      [newCopy, ...prev].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt),
    );
    setActivePdf(newCopy);
    return true;
  };

  const handleSaveSignatureForReuse = async (label: string, dataUrl: string) => {
    const sig: SavedSignature = {
      id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      dataUrl,
      createdAt: Date.now(),
    };
    await saveSignatureItem(sig);
    setSavedSignatures((prev) => [sig, ...prev]);
  };

  const handleDeleteSavedSignature = async (id: string) => {
    setSavedSignatures((prev) => prev.filter((s) => s.id !== id));
    await deleteSavedSignature(id);
  };

  const handleClearSignatures = async () => {
    await clearAllSignatures();
    setSavedSignatures([]);
  };

  if (activePdf) {
    return (
      <PdfEditorWorkspace
        t={t}
        file={activePdf}
        savedSignatures={savedSignatures}
        defaultSignerName={settings.defaultSignerName ?? ''}
        requirePinToSign={settings.requirePinToSign}
        signingPinHash={settings.signingPinHash}
        onBack={() => setActivePdf(null)}
        onSaveDocument={handleSaveDocumentFromEditor}
        onSaveAsDocument={handleSaveAsDocumentFromEditor}
        onSaveSignatureForReuse={handleSaveSignatureForReuse}
        onDeleteSignature={handleDeleteSavedSignature}
      />
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#f6f7f9] dark:bg-[#0f1216] text-slate-900 dark:text-slate-100">
      {/* Compact Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src={APP_ICON_URL}
              alt={t.appName}
              className="h-8 w-8 rounded-lg object-cover shadow-xs"
            />
            <span className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              {t.appName}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {t.versionLabel}
          </span>
        </div>
      </header>

      {/* Main Screen Content */}
      <main className="flex-1">
        {activeTab === 'files' && (
          <PdfFilesView
            t={t}
            files={files}
            isLoading={isLoadingFiles}
            onOpenLocalFile={(f) => void handleOpenLocalFile(f)}
            onCreateBlankPdf={() => void handleCreateBlankPdf()}
            onSelectPdf={(f) => void handleSelectRecentPdf(f)}
            onToggleFavorite={(id) => void handleToggleFavoritePdf(id)}
            onDeletePdf={(id) => void handleDeletePdf(id)}
            onDeleteMultiplePdfs={(ids) => void handleDeleteMultiplePdfs(ids)}
            onClearAllPdfs={() => void handleClearAllPdfs()}
            onRenamePdf={(id, nextName) => void handleRenamePdf(id, nextName)}
            onDuplicatePdf={(file) => void handleDuplicatePdf(file)}
            onExportPdf={handleExportStoredPdf}
            onLoadSamplePdf={() => void addSampleDocument()}
          />
        )}

        {activeTab === 'combine' && (
          <CombinePdfsView
            t={t}
            libraryFiles={files}
            onCombinedCreated={(n, b, h, c) =>
              void handleGeneratedPdfCreated(n, b, h, c)
            }
          />
        )}

        {activeTab === 'scan' && (
          <ScanView
            t={t}
            onPdfCreated={(n, b, h, c) => void handleGeneratedPdfCreated(n, b, h, c)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            t={t}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClearSignatures={handleClearSignatures}
            onClearAllRecentPdfs={handleClearAllPdfs}
            onAddSamplePdf={async () => {
              await addSampleDocument();
            }}
          />
        )}
      </main>

      {/* Fixed Bottom 4-Option Navigation Bar */}
      <nav
        dir="ltr"
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-4 items-center px-1 sm:px-2">
          {/* Bottom Left: Pdf Files */}
          <button
            type="button"
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={() => setActiveTab('files')}
            aria-current={activeTab === 'files' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors ${
              activeTab === 'files'
                ? 'accent-text font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="text-[10px] sm:text-[11px] leading-tight text-center truncate max-w-full">
              {t.navPdfFiles}
            </span>
          </button>

          {/* Bottom 2nd: Combine PDF Files */}
          <button
            type="button"
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={() => setActiveTab('combine')}
            aria-current={activeTab === 'combine' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors ${
              activeTab === 'combine'
                ? 'accent-text font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Combine className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="text-[10px] sm:text-[11px] leading-tight text-center truncate max-w-full">
              {t.navCombine}
            </span>
          </button>

          {/* Bottom 3rd: Scan */}
          <button
            type="button"
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={() => setActiveTab('scan')}
            aria-current={activeTab === 'scan' ? 'page' : undefined}
            className="flex flex-col items-center justify-center px-1"
          >
            <span
              className={`flex h-11 items-center justify-center gap-1.5 rounded-2xl px-3.5 sm:px-5 transition-transform active:scale-95 ${
                activeTab === 'scan'
                  ? 'accent-bg text-white shadow-md'
                  : 'accent-soft-bg accent-text hover:opacity-90'
              }`}
            >
              <ScanLine className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">
                {t.navScan}
              </span>
            </span>
          </button>

          {/* Bottom Right: Settings */}
          <button
            type="button"
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={() => setActiveTab('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors ${
              activeTab === 'settings'
                ? 'accent-text font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="text-[10px] sm:text-[11px] leading-tight text-center truncate max-w-full">
              {t.navSettings}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
