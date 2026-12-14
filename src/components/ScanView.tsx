import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crop,
  Eye,
  FilePlus2,
  Flashlight,
  Grid3x3,
  ImagePlus,
  RefreshCw,
  RotateCw,
  ScanLine,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {
  ScanFilter,
  ScannedPage,
  ScanPaperSize,
  ScanQuad,
  ScanQuality,
} from '../types/pdf';
import {
  createSampleScanDataUrl,
  processScannedImageAdvanced,
  scannedPagesToPdf,
} from '../utils/pdfEngine';
import {getFullFrameQuad, rotateNormalizedQuad} from '../utils/scannerEngine';
import {ScanCropModal} from './ScanCropModal';

interface ScanViewProps {
  t: TranslationStrings;
  onPdfCreated: (name: string, bytes: Uint8Array, sha256: string, pageCount: number) => void;
}

export const ScanView: React.FC<ScanViewProps> = ({t, onPdfCreated}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const timerIdRef = useRef<number | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [streamDims, setStreamDims] = useState<{w: number; h: number} | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [zoomRange, setZoomRange] = useState<{min: number; max: number; step: number} | null>(null);
  const [zoomValue, setZoomValue] = useState(1);
  const [focusPulse, setFocusPulse] = useState(false);
  const [showGridGuide, setShowGridGuide] = useState(true);
  const [steadyTimerEnabled, setSteadyTimerEnabled] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [autoReviewCrop, setAutoReviewCrop] = useState(false);
  const [cameraStartTrigger, setCameraStartTrigger] = useState(0);

  const [scannedPages, setScannedPages] = useState<ScannedPage[]>([]);
  const [activeFilter, setActiveFilter] = useState<ScanFilter>('document_bw');
  const [scanQuality, setScanQuality] = useState<ScanQuality>('4k');
  const [paperSize, setPaperSize] = useState<ScanPaperSize>('a4');
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(14);
  const [sharpness, setSharpness] = useState(38);
  const [trimPercent, setTrimPercent] = useState(0);

  const [editingCropPageId, setEditingCropPageId] = useState<string | null>(null);
  const [comparingOriginalId, setComparingOriginalId] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [docName, setDocName] = useState(
    `${t.scanDocumentName}_${new Date().toISOString().slice(0, 10)}`,
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Sync Android APK runtime CAMERA permission before requesting WebView stream
  useEffect(() => {
    const onPermEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{granted?: boolean}>).detail;
      if (detail?.granted) {
        setCameraStartTrigger((n) => n + 1);
      }
    };
    window.addEventListener('rpdf-camera-permission', onPermEvent);
    return () => window.removeEventListener('rpdf-camera-permission', onPermEvent);
  }, []);

  useEffect(() => {
    let active = true;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }

    const startCamera = async () => {
      const androidBridge = (
        window as unknown as {
          AndroidPdfBridge?: {
            hasCameraPermission?: () => boolean;
            requestCameraPermission?: () => void;
          };
        }
      ).AndroidPdfBridge;

      if (androidBridge?.hasCameraPermission && !androidBridge.hasCameraPermission()) {
        androidBridge.requestCameraPermission?.();
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) setCameraFailed(true);
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: {ideal: facingMode},
              width: {ideal: 4096, min: 1280},
              height: {ideal: 2160, min: 720},
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {facingMode: {ideal: facingMode}},
            audio: false,
          });
        }

        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            width?: {max?: number};
            height?: {max?: number};
            focusMode?: string[];
            torch?: boolean;
            zoom?: {min: number; max: number; step?: number};
          };
          setTorchAvailable(Boolean(caps.torch));
          setTorchEnabled(false);

          if (caps.zoom && caps.zoom.max > caps.zoom.min) {
            setZoomRange({
              min: caps.zoom.min,
              max: Math.min(4, caps.zoom.max),
              step: caps.zoom.step || 0.1,
            });
            setZoomValue(caps.zoom.min);
          } else {
            setZoomRange(null);
          }

          const nextConstraints: MediaTrackConstraints = {};
          if (caps.width?.max && caps.height?.max) {
            nextConstraints.width = {ideal: caps.width.max};
            nextConstraints.height = {ideal: caps.height.max};
          }
          if (caps.focusMode?.includes('continuous')) {
            (nextConstraints as Record<string, unknown>).focusMode = 'continuous';
          }
          if (Object.keys(nextConstraints).length > 0) {
            await videoTrack.applyConstraints(nextConstraints).catch(() => undefined);
          }
        } else {
          setTorchAvailable(false);
          setTorchEnabled(false);
          setZoomRange(null);
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
          if (videoRef.current.videoWidth > 0) {
            setStreamDims({
              w: videoRef.current.videoWidth,
              h: videoRef.current.videoHeight,
            });
          }
        }
        setCameraReady(true);
        setCameraFailed(false);
      } catch {
        if (active) {
          setCameraReady(false);
          setCameraFailed(true);
          setTorchAvailable(false);
          setTorchEnabled(false);
          setZoomRange(null);
        }
      }
    };

    void startCamera();
    return () => {
      active = false;
      if (timerIdRef.current) {
        window.clearInterval(timerIdRef.current);
        timerIdRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode, cameraStartTrigger]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchAvailable) return;
    const next = !torchEnabled;
    try {
      await track.applyConstraints({
        advanced: [{torch: next} as MediaTrackConstraintSet],
      });
      setTorchEnabled(next);
    } catch {
      // Hardware may disallow torch in current camera state
    }
  };

  const handleZoomChange = async (nextZoom: number) => {
    setZoomValue(nextZoom);
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !zoomRange) return;
    try {
      await track.applyConstraints({
        advanced: [{zoom: nextZoom} as MediaTrackConstraintSet],
      });
    } catch {
      // Ignore unsupported dynamic zoom
    }
  };

  const handleTapToFocus = async () => {
    if (!cameraReady) return;
    setFocusPulse(true);
    window.setTimeout(() => setFocusPulse(false), 650);
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || typeof track.getCapabilities !== 'function') return;
    const caps = track.getCapabilities() as MediaTrackCapabilities & {focusMode?: string[]};
    if (caps.focusMode?.includes('single-shot')) {
      await track
        .applyConstraints({advanced: [{focusMode: 'single-shot'} as MediaTrackConstraintSet]})
        .catch(() => undefined);
    }
    if (caps.focusMode?.includes('continuous')) {
      window.setTimeout(() => {
        void track
          .applyConstraints({advanced: [{focusMode: 'continuous'} as MediaTrackConstraintSet]})
          .catch(() => undefined);
      }, 450);
    }
  };

  const reprocessAll = async (
    pages: ScannedPage[],
    nextFilter: ScanFilter,
    nextBrightness: number,
    nextContrast: number,
    nextTrim: number,
    nextQuality: ScanQuality,
    nextPaper: ScanPaperSize,
    nextSharpness: number,
  ) => {
    setIsProcessingImage(true);
    try {
      const updated = await Promise.all(
        pages.map(async (p) => {
          const cornersToUse =
            nextTrim > 0 && !p.autoDetected && !p.corners
              ? getFullFrameQuad(nextTrim)
              : p.corners;
          const res = await processScannedImageAdvanced(p.originalDataUrl, {
            filter: nextFilter,
            rotationDeg: p.rotation,
            brightness: nextBrightness,
            contrast: nextContrast,
            sharpen: nextSharpness / 100,
            trimPercent: nextTrim,
            quality: nextQuality,
            paperSize: nextPaper,
            corners: cornersToUse,
            autoDetectCorners: !cornersToUse,
          });
          return {
            ...p,
            filter: nextFilter,
            quality: nextQuality,
            paperSize: nextPaper,
            brightness: nextBrightness,
            contrast: nextContrast,
            sharpen: nextSharpness,
            trimPercent: nextTrim,
            corners: res.corners,
            outputWidth: res.outputWidth,
            outputHeight: res.outputHeight,
            processedDataUrl: res.dataUrl,
          };
        }),
      );
      setScannedPages(updated);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const addRawDataUrl = useCallback(
    async (rawUrl: string, openCropAfter = false) => {
      setIsProcessingImage(true);
      try {
        const res = await processScannedImageAdvanced(rawUrl, {
          filter: activeFilter,
          rotationDeg: 0,
          brightness,
          contrast,
          sharpen: sharpness / 100,
          trimPercent,
          quality: scanQuality,
          paperSize,
          autoDetectCorners: trimPercent === 0,
        });
        const id = `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newPage: ScannedPage = {
          id,
          originalDataUrl: rawUrl,
          processedDataUrl: res.dataUrl,
          filter: activeFilter,
          quality: scanQuality,
          paperSize,
          rotation: 0,
          brightness,
          contrast,
          sharpen: sharpness,
          trimPercent,
          corners: res.corners,
          autoDetected: res.autoDetected,
          sourceWidth: res.sourceWidth,
          sourceHeight: res.sourceHeight,
          outputWidth: res.outputWidth,
          outputHeight: res.outputHeight,
        };
        setScannedPages((prev) => [...prev, newPage]);
        if (openCropAfter) {
          setEditingCropPageId(id);
        }
      } finally {
        setIsProcessingImage(false);
      }
    },
    [activeFilter, brightness, contrast, paperSize, scanQuality, sharpness, trimPercent],
  );

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Failed to read captured photo'));
      };
      reader.onerror = () => reject(new Error('Failed to read captured photo'));
      reader.readAsDataURL(blob);
    });

  const performHardwareCapture = useCallback(async () => {
    const video = videoRef.current;
    if (!cameraReady) return;

    // 1. Prefer native full-sensor still capture with explicit max PhotoCapabilities dimensions
    const track = streamRef.current?.getVideoTracks()[0];
    const ImageCaptureCtor = (
      window as unknown as {
        ImageCapture?: new (track: MediaStreamTrack) => {
          getPhotoCapabilities?: () => Promise<{
            imageWidth?: {max?: number; min?: number};
            imageHeight?: {max?: number; min?: number};
          }>;
          takePhoto: (settings?: Record<string, unknown>) => Promise<Blob>;
        };
      }
    ).ImageCapture;

    if (track && ImageCaptureCtor) {
      try {
        const capturer = new ImageCaptureCtor(track);
        let photoSettings: Record<string, unknown> | undefined;
        if (typeof capturer.getPhotoCapabilities === 'function') {
          const pCaps = await capturer.getPhotoCapabilities().catch(() => null);
          if (pCaps?.imageWidth?.max && pCaps?.imageHeight?.max) {
            photoSettings = {
              imageWidth: pCaps.imageWidth.max,
              imageHeight: pCaps.imageHeight.max,
            };
          }
        }
        const photoBlob = await capturer.takePhoto(photoSettings);
        if (photoBlob && photoBlob.size > 0) {
          const dataUrl = await blobToDataUrl(photoBlob);
          await addRawDataUrl(dataUrl, autoReviewCrop);
          return;
        }
      } catch {
        // Fallback smoothly to full-resolution video frame capture
      }
    }

    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL('image/jpeg', 0.98);
    canvas.width = 0;
    canvas.height = 0;
    await addRawDataUrl(out, autoReviewCrop);
  }, [addRawDataUrl, autoReviewCrop, cameraReady]);

  const handleCaptureClick = () => {
    if (!cameraReady || countdownSec !== null) return;
    if (!steadyTimerEnabled) {
      void performHardwareCapture();
      return;
    }
    setCountdownSec(2);
    if (timerIdRef.current) window.clearInterval(timerIdRef.current);
    timerIdRef.current = window.setInterval(() => {
      setCountdownSec((prev) => {
        if (prev === null || prev <= 1) {
          if (timerIdRef.current) {
            window.clearInterval(timerIdRef.current);
            timerIdRef.current = null;
          }
          void performHardwareCapture();
          return null;
        }
        return prev - 1;
      });
    }, 850);
  };

  const handleSampleScan = async () => {
    const sampleUrl = await createSampleScanDataUrl();
    if (sampleUrl) await addRawDataUrl(sampleUrl, false);
  };

  const handleImportImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    openCropForSingle = false,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);
    const shouldCropFirst = openCropForSingle || (autoReviewCrop && fileArr.length === 1);
    fileArr.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          void addRawDataUrl(reader.result, shouldCropFirst && idx === 0);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleFilterChange = async (filter: ScanFilter) => {
    setActiveFilter(filter);
    if (scannedPages.length > 0) {
      await reprocessAll(
        scannedPages,
        filter,
        brightness,
        contrast,
        trimPercent,
        scanQuality,
        paperSize,
        sharpness,
      );
    }
  };

  const handleQualityChange = async (quality: ScanQuality) => {
    setScanQuality(quality);
    if (scannedPages.length > 0) {
      await reprocessAll(
        scannedPages,
        activeFilter,
        brightness,
        contrast,
        trimPercent,
        quality,
        paperSize,
        sharpness,
      );
    }
  };

  const handlePaperSizeChange = async (nextPaper: ScanPaperSize) => {
    setPaperSize(nextPaper);
    if (scannedPages.length > 0) {
      await reprocessAll(
        scannedPages,
        activeFilter,
        brightness,
        contrast,
        trimPercent,
        scanQuality,
        nextPaper,
        sharpness,
      );
    }
  };

  const handleRotatePage = async (id: string) => {
    setIsProcessingImage(true);
    try {
      const updated = await Promise.all(
        scannedPages.map(async (p) => {
          if (p.id !== id) return p;
          const nextRot = (p.rotation + 90) % 360;
          const nextCorners = p.corners ? rotateNormalizedQuad(p.corners, 90) : undefined;
          const res = await processScannedImageAdvanced(p.originalDataUrl, {
            filter: p.filter,
            rotationDeg: nextRot,
            brightness: p.brightness ?? brightness,
            contrast: p.contrast ?? contrast,
            sharpen: (p.sharpen ?? sharpness) / 100,
            trimPercent: p.trimPercent ?? trimPercent,
            quality: p.quality ?? scanQuality,
            paperSize: p.paperSize ?? paperSize,
            corners: nextCorners,
            autoDetectCorners: !nextCorners,
          });
          return {
            ...p,
            rotation: nextRot,
            corners: res.corners,
            outputWidth: res.outputWidth,
            outputHeight: res.outputHeight,
            processedDataUrl: res.dataUrl,
          };
        }),
      );
      setScannedPages(updated);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleConfirmCropModal = async (payload: {
    corners: ScanQuad;
    rotation: number;
    filter: ScanFilter;
  }) => {
    if (!editingCropPageId) return;
    const target = scannedPages.find((p) => p.id === editingCropPageId);
    if (!target) {
      setEditingCropPageId(null);
      return;
    }
    setIsProcessingImage(true);
    try {
      const res = await processScannedImageAdvanced(target.originalDataUrl, {
        filter: payload.filter,
        rotationDeg: payload.rotation,
        brightness: target.brightness ?? brightness,
        contrast: target.contrast ?? contrast,
        sharpen: (target.sharpen ?? sharpness) / 100,
        trimPercent: 0,
        quality: target.quality ?? scanQuality,
        paperSize: target.paperSize ?? paperSize,
        corners: payload.corners,
        autoDetectCorners: false,
      });
      setScannedPages((prev) =>
        prev.map((p) =>
          p.id === target.id
            ? {
                ...p,
                corners: payload.corners,
                rotation: payload.rotation,
                filter: payload.filter,
                outputWidth: res.outputWidth,
                outputHeight: res.outputHeight,
                processedDataUrl: res.dataUrl,
              }
            : p,
        ),
      );
      setEditingCropPageId(null);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleMovePage = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= scannedPages.length) return;
    setScannedPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemovePage = (id: string) => {
    setScannedPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveAsPdf = async () => {
    if (scannedPages.length === 0 || isGenerating) return;
    setIsGenerating(true);
    try {
      const cleanName =
        (docName.trim() || t.scanDocumentName).replace(/\.pdf$/i, '') + '.pdf';
      const {bytes, sha256, pageCount} = await scannedPagesToPdf(
        scannedPages,
        cleanName,
        paperSize,
      );
      onPdfCreated(cleanName, bytes, sha256, pageCount);
      setScannedPages([]);
    } finally {
      setIsGenerating(false);
    }
  };

  const filterButtons: Array<{id: ScanFilter; label: string}> = [
    {id: 'document_bw', label: t.filterDocumentBw},
    {id: 'magic_color', label: t.filterMagicColor},
    {id: 'whiteboard', label: t.filterWhiteboard},
    {id: 'grayscale', label: t.filterGrayscale},
    {id: 'original', label: t.filterOriginal},
  ];

  const paperSizes: Array<{id: ScanPaperSize; label: string}> = [
    {id: 'a4', label: t.paperA4},
    {id: 'auto', label: t.paperAuto},
    {id: 'letter', label: t.paperLetter},
    {id: 'legal', label: t.paperLegal},
  ];

  const editingCropPage = editingCropPageId
    ? scannedPages.find((p) => p.id === editingCropPageId) ?? null
    : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-24">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleImportImage(e, false)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleImportImage(e, true)}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.scanTitle}
          </h2>
          <p className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
            {paperSize.toUpperCase()} ·{' '}
            {scanQuality === '4k'
              ? '3840px 4K'
              : scanQuality === 'hd'
              ? '2480px HD'
              : '1654px Compact'}
            {streamDims ? ` · ${streamDims.w}×${streamDims.h}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {torchAvailable && (
            <button
              type="button"
              onClick={() => void handleToggleTorch()}
              aria-pressed={torchEnabled}
              aria-label={t.flashToggle}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                torchEnabled
                  ? 'border-[var(--accent-primary)] accent-bg text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Flashlight className="h-4 w-4" aria-hidden="true" />
              <span>{t.flashToggle}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t.switchCamera}</span>
          </button>
          <button
            type="button"
            onClick={() => nativeCameraInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 accent-text" aria-hidden="true" />
            <span>{t.nativeCameraBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{t.importPhoto}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSampleScan()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t.useSampleScan}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* 4K Live Camera Viewfinder & Image Lab */}
        <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950">
          <div className="relative aspect-[3/4] sm:aspect-[4/3] w-full flex items-center justify-center bg-slate-900 overflow-hidden">
            <video
              ref={videoRef}
              playsInline
              muted
              onLoadedMetadata={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0) {
                  setStreamDims({
                    w: videoRef.current.videoWidth,
                    h: videoRef.current.videoHeight,
                  });
                }
              }}
              onClick={() => void handleTapToFocus()}
              title={t.tapToFocusHint}
              className={`h-full w-full object-cover cursor-pointer ${cameraReady ? 'block' : 'hidden'}`}
            />

            {!cameraReady && (
              <div className="px-6 py-8 text-center">
                <ScanLine className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-slate-100">
                  {cameraFailed ? t.cameraUnavailableTitle : t.scanTitle}
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-xs text-slate-400">
                  {t.cameraUnavailableDesc}
                </p>
              </div>
            )}

            {/* A4 Framing & Rule-of-Thirds Overlay */}
            {showGridGuide && (
              <div className="pointer-events-none absolute inset-4 sm:inset-6 flex items-center justify-center">
                <div className="h-full aspect-[210/297] max-w-full border border-sky-400/50 rounded-md relative">
                  <span className="absolute -top-0.5 -start-0.5 h-4 w-4 border-t-2 border-s-2 border-sky-400" />
                  <span className="absolute -top-0.5 -end-0.5 h-4 w-4 border-t-2 border-e-2 border-sky-400" />
                  <span className="absolute -bottom-0.5 -start-0.5 h-4 w-4 border-b-2 border-s-2 border-sky-400" />
                  <span className="absolute -bottom-0.5 -end-0.5 h-4 w-4 border-b-2 border-e-2 border-sky-400" />
                  <div className="grid h-full w-full grid-cols-3 grid-rows-3">
                    {Array.from({length: 9}).map((_, idx) => (
                      <div key={idx} className="border border-white/10" />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {focusPulse && (
              <div className="pointer-events-none absolute h-16 w-16 rounded-full border-2 border-amber-400 animate-ping" />
            )}

            {countdownSec !== null && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
                <span className="text-6xl font-bold tabular-nums text-white drop-shadow-lg">
                  {countdownSec}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3 bg-slate-900 px-4 py-3 border-t border-slate-800">
            {/* Capture Action & Quick toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowGridGuide((g) => !g)}
                  aria-pressed={showGridGuide}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                    showGridGuide
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Grid3x3 className="h-3.5 w-3.5" />
                  <span>{t.gridGuideBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSteadyTimerEnabled((s) => !s)}
                  aria-pressed={steadyTimerEnabled}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                    steadyTimerEnabled
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  <span>{t.steadyTimerBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAutoReviewCrop((r) => !r)}
                  aria-pressed={autoReviewCrop}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                    autoReviewCrop
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Crop className="h-3.5 w-3.5" />
                  <span>{t.autoCropToggle}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!cameraReady || countdownSec !== null || isProcessingImage}
                onClick={handleCaptureClick}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl accent-bg px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 transition-opacity whitespace-nowrap"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{t.capturePage}</span>
              </button>
            </div>

            {/* Hardware Camera Zoom when available */}
            {zoomRange && (
              <label className="flex items-center gap-2 text-xs text-slate-300 pt-1 border-t border-slate-800">
                <span className="w-20 shrink-0">{t.cameraZoomLabel}</span>
                <input
                  type="range"
                  min={zoomRange.min}
                  max={zoomRange.max}
                  step={zoomRange.step}
                  value={zoomValue}
                  onChange={(e) => void handleZoomChange(Number(e.target.value))}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <span className="w-10 text-end tabular-nums text-slate-400">
                  {zoomValue.toFixed(1)}×
                </span>
              </label>
            )}

            {/* Filter Presets Strip */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800">
              {filterButtons.map((fb) => (
                <button
                  key={fb.id}
                  type="button"
                  onClick={() => void handleFilterChange(fb.id)}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeFilter === fb.id
                      ? 'accent-bg text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {fb.label}
                </button>
              ))}
            </div>

            {/* Brightness, Contrast, Sharpness & Edge Trim controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-1 border-t border-slate-800">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="w-20 shrink-0">{t.brightnessLabel}</span>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={5}
                  value={brightness}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setBrightness(val);
                    if (scannedPages.length > 0) {
                      void reprocessAll(
                        scannedPages,
                        activeFilter,
                        val,
                        contrast,
                        trimPercent,
                        scanQuality,
                        paperSize,
                        sharpness,
                      );
                    }
                  }}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <span className="w-8 text-end tabular-nums text-slate-400">{brightness}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="w-20 shrink-0">{t.contrastLabel}</span>
                <input
                  type="range"
                  min={-40}
                  max={60}
                  step={5}
                  value={contrast}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setContrast(val);
                    if (scannedPages.length > 0) {
                      void reprocessAll(
                        scannedPages,
                        activeFilter,
                        brightness,
                        val,
                        trimPercent,
                        scanQuality,
                        paperSize,
                        sharpness,
                      );
                    }
                  }}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <span className="w-8 text-end tabular-nums text-slate-400">{contrast}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="w-20 shrink-0">{t.sharpnessLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  value={sharpness}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSharpness(val);
                    if (scannedPages.length > 0) {
                      void reprocessAll(
                        scannedPages,
                        activeFilter,
                        brightness,
                        contrast,
                        trimPercent,
                        scanQuality,
                        paperSize,
                        val,
                      );
                    }
                  }}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <span className="w-8 text-end tabular-nums text-slate-400">{sharpness}%</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <span className="w-20 shrink-0">{t.trimEdgesLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={2}
                  value={trimPercent}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setTrimPercent(val);
                    if (scannedPages.length > 0) {
                      void reprocessAll(
                        scannedPages,
                        activeFilter,
                        brightness,
                        contrast,
                        val,
                        scanQuality,
                        paperSize,
                        sharpness,
                      );
                    }
                  }}
                  className="flex-1 accent-[var(--accent-primary)]"
                />
                <span className="w-8 text-end tabular-nums text-slate-400">{trimPercent}%</span>
              </label>
            </div>
          </div>
        </div>

        {/* Scanned Queue & Save as 4K A4 PDF */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.scannedPagesCount} ({scannedPages.length})
            </h3>
            {scannedPages.length > 0 && (
              <button
                type="button"
                onClick={() => setScannedPages([])}
                className="min-h-[36px] rounded-lg px-2.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                {t.clearAllScans}
              </button>
            )}
          </div>

          {scannedPages.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.cameraUnavailableDesc}
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-2 gap-3 max-h-[380px] overflow-y-auto p-0.5">
                {scannedPages.map((page, index) => {
                  const showOrig = comparingOriginalId === page.id;
                  return (
                    <div
                      key={page.id}
                      className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    >
                      <button
                        type="button"
                        onClick={() => setEditingCropPageId(page.id)}
                        aria-label={`${t.cropCornersBtn} ${index + 1}`}
                        className="relative block w-full bg-white focus:outline-none"
                      >
                        <img
                          src={showOrig ? page.originalDataUrl : page.processedDataUrl}
                          alt={`${t.scannedPagesCount} ${index + 1}`}
                          className="aspect-[210/297] w-full object-contain bg-white"
                        />
                      </button>

                      <div className="px-2 pt-1.5 text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400 truncate">
                        #{index + 1}
                        {page.outputWidth && page.outputHeight
                          ? ` · ${page.outputWidth}×${page.outputHeight}`
                          : ''}
                      </div>

                      <div className="flex items-center justify-between px-1 py-1">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMovePage(index, -1)}
                            aria-label={`${t.moveLeft} ${index + 1}`}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          >
                            <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                          </button>
                          <button
                            type="button"
                            disabled={index === scannedPages.length - 1}
                            onClick={() => handleMovePage(index, 1)}
                            aria-label={`${t.moveRight} ${index + 1}`}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          >
                            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                          </button>
                          <button
                            type="button"
                            onPointerDown={() => setComparingOriginalId(page.id)}
                            onPointerUp={() => setComparingOriginalId(null)}
                            onPointerLeave={() => setComparingOriginalId(null)}
                            aria-label={t.compareOriginalBtn}
                            title={t.compareOriginalBtn}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setEditingCropPageId(page.id)}
                            aria-label={`${t.cropCornersBtn} ${index + 1}`}
                            title={t.cropCornersBtn}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg accent-text hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <Crop className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRotatePage(page.id)}
                            aria-label={`${t.rotatePage} ${index + 1}`}
                            title={t.rotatePage}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePage(page.id)}
                            aria-label={`${t.removePage} ${index + 1}`}
                            title={t.removePage}
                            className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t.scanQualityLabel}
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
                    {(
                      [
                        {id: '4k', label: t.scanQuality4k},
                        {id: 'hd', label: t.scanQualityHd},
                        {id: 'standard', label: t.scanQualityStandard},
                      ] as const
                    ).map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => void handleQualityChange(q.id)}
                        className={`min-h-[30px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                          scanQuality === q.id
                            ? 'accent-bg text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {t.paperSizeLabel}
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
                    {paperSizes.map((ps) => (
                      <button
                        key={ps.id}
                        type="button"
                        onClick={() => void handlePaperSizeChange(ps.id)}
                        className={`min-h-[30px] rounded-md px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          paperSize === ps.id
                            ? 'accent-bg text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {ps.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  aria-label={t.scanDocumentName}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  disabled={isGenerating || isProcessingImage}
                  onClick={() => void handleSaveAsPdf()}
                  className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl accent-bg px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-50"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.saveAsPdf}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {editingCropPage && (
        <ScanCropModal
          t={t}
          originalDataUrl={editingCropPage.originalDataUrl}
          initialCorners={editingCropPage.corners ?? getFullFrameQuad(0)}
          initialRotation={editingCropPage.rotation}
          initialFilter={editingCropPage.filter}
          onClose={() => setEditingCropPageId(null)}
          onConfirm={handleConfirmCropModal}
        />
      )}
    </div>
  );
};
