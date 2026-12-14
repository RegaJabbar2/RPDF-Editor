import React, {useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  Combine,
  FilePlus,
  FileText,
  FolderPlus,
  Trash2,
} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {StoredPdfFile} from '../types/pdf';
import {combineMultiplePdfs, loadPdfForViewing} from '../utils/pdfEngine';
import {formatFileSize, parsePageRanges} from '../utils/pdfGeometry';

interface CombineItem {
  id: string;
  name: string;
  data: ArrayBuffer;
  pageCount: number;
  sizeBytes: number;
  pageRange: string;
}

interface CombinePdfsViewProps {
  t: TranslationStrings;
  libraryFiles: StoredPdfFile[];
  onCombinedCreated: (
    name: string,
    bytes: Uint8Array,
    sha256: string,
    pageCount: number,
  ) => void;
}

export const CombinePdfsView: React.FC<CombinePdfsViewProps> = ({
  t,
  libraryFiles,
  onCombinedCreated,
}) => {
  const deviceInputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<CombineItem[]>([]);
  const [outputName, setOutputName] = useState(
    `${t.combinedFileName}_${new Date().toISOString().slice(0, 10)}`,
  );
  const [addPageNumbers, setAddPageNumbers] = useState(false);
  const [normalizeToA4, setNormalizeToA4] = useState(false);
  const [interleave, setInterleave] = useState(false);
  const [isCombining, setIsCombining] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddDeviceFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected || selected.length === 0) return;
    const added: CombineItem[] = [];
    for (const file of Array.from(selected)) {
      const buf = await file.arrayBuffer();
      const parsed = await loadPdfForViewing(buf);
      added.push({
        id: `comb-dev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        data: buf,
        pageCount: parsed.pageCount,
        sizeBytes: buf.byteLength,
        pageRange: '',
      });
    }
    setQueue((prev) => [...prev, ...added]);
    setErrorMsg(null);
    e.target.value = '';
  };

  const handleAddFromLibrary = (file: StoredPdfFile) => {
    setQueue((prev) => [
      ...prev,
      {
        id: `comb-lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        data: file.data,
        pageCount: file.pageCount,
        sizeBytes: file.sizeBytes,
        pageRange: '',
      },
    ]);
    setErrorMsg(null);
  };

  const moveItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= queue.length) return;
    setQueue((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const sortQueueAlphabetically = () => {
    setQueue((prev) => [...prev].sort((a, b) => a.name.localeCompare(b.name)));
  };

  const reverseQueueOrder = () => {
    setQueue((prev) => [...prev].reverse());
  };

  const updateRange = (id: string, pageRange: string) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? {...item, pageRange} : item)),
    );
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCombine = async () => {
    if (queue.length < 2) {
      setErrorMsg(t.needTwoFiles);
      return;
    }
    if (isCombining) return;
    setIsCombining(true);
    setErrorMsg(null);
    try {
      const cleanName =
        (outputName.trim() || t.combinedFileName).replace(/\.pdf$/i, '') + '.pdf';
      const {bytes, pageCount, sha256} = await combineMultiplePdfs(
        queue.map((q) => ({
          name: q.name,
          bytes: q.data,
          pageIndices: parsePageRanges(q.pageRange, q.pageCount),
        })),
        cleanName,
        {addPageNumbers, normalizeToA4, interleave},
      );
      onCombinedCreated(cleanName, bytes, sha256, pageCount);
      setQueue([]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.needTwoFiles);
    } finally {
      setIsCombining(false);
    }
  };

  const totalSelectedPages = queue.reduce(
    (acc, item) => acc + parsePageRanges(item.pageRange, item.pageCount).length,
    0,
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-24 space-y-6">
      <input
        ref={deviceInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={(e) => void handleAddDeviceFiles(e)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.combineTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.combineSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => deviceInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl accent-bg px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          <span>{t.addFromDevice}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Selected Queue to Combine */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.selectedForCombine} ({queue.length})
            </h3>
            <div className="flex items-center gap-2">
              {queue.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={sortQueueAlphabetically}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    <span>{t.sortQueueAz}</span>
                  </button>
                  <button
                    type="button"
                    onClick={reverseQueueOrder}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>{t.reverseQueueBtn}</span>
                  </button>
                </>
              )}
              {queue.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueue([])}
                  className="inline-flex min-h-[32px] items-center rounded-lg px-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
                >
                  {t.clearQueue}
                </button>
              )}
              <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                {totalSelectedPages}{' '}
                {totalSelectedPages === 1 ? t.pageLabel : t.pagesLabel}
              </span>
            </div>
          </div>

          {queue.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.needTwoFiles}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {queue.map((item, idx) => {
                const chosenCount = parsePageRanges(
                  item.pageRange,
                  item.pageCount,
                ).length;
                return (
                  <li key={item.id} className="py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg accent-soft-bg accent-text text-xs font-bold tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {chosenCount}/{item.pageCount}{' '}
                            {item.pageCount === 1 ? t.pageLabel : t.pagesLabel} ·{' '}
                            {formatFileSize(item.sizeBytes)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          aria-label={`${t.combineMoveUp} ${item.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === queue.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          aria-label={`${t.combineMoveDown} ${item.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`${t.combineRemove} ${item.name}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ps-10">
                      <label
                        htmlFor={`range-${item.id}`}
                        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                      >
                        {t.pageRangeLabel}:
                      </label>
                      <input
                        id={`range-${item.id}`}
                        type="text"
                        value={item.pageRange}
                        onChange={(e) => updateRange(item.id, e.target.value)}
                        placeholder={t.pageRangePlaceholder}
                        className="min-h-[34px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
            <input
              type="text"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              aria-label={t.combinedFileName}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addPageNumbers}
                  onChange={(e) => setAddPageNumbers(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                />
                <span>{t.addPageNumbers}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={normalizeToA4}
                  onChange={(e) => setNormalizeToA4(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                />
                <span>{t.normalizeA4}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={interleave}
                  onChange={(e) => setInterleave(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                />
                <span>{t.interleavePages}</span>
              </label>
            </div>
            {errorMsg && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
                {errorMsg}
              </p>
            )}
            <button
              type="button"
              disabled={isCombining || queue.length < 2}
              onClick={() => void handleCombine()}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl accent-bg px-4 py-3 text-sm font-semibold text-white disabled:opacity-40 transition-opacity"
            >
              <Combine className="h-4 w-4" aria-hidden="true" />
              <span>{t.combineAction}</span>
            </button>
          </div>
        </section>

        {/* Quick Pick from Recent PDFs */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            {t.addFromLibrary}
          </h3>

          {libraryFiles.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.noLibraryFilesToCombine}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800 max-h-[360px] overflow-y-auto">
              {libraryFiles.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {file.pageCount}{' '}
                        {file.pageCount === 1 ? t.pageLabel : t.pagesLabel}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddFromLibrary(file)}
                    aria-label={`${t.addFromLibrary}: ${file.name}`}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <FilePlus className="h-3.5 w-3.5" />
                    <span>+</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
