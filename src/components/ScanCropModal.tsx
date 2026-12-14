import React, {useEffect, useRef, useState} from 'react';
import {Check, Maximize2, RotateCw, Scan, X} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {ScanCornerPoint, ScanFilter, ScanQuad} from '../types/pdf';
import {analyzeScannedImage} from '../utils/pdfEngine';
import {
  clampCornerPoint,
  getFullFrameQuad,
  rotateNormalizedQuad,
} from '../utils/scannerEngine';

interface ScanCropModalProps {
  t: TranslationStrings;
  originalDataUrl: string;
  initialCorners: ScanQuad;
  initialRotation: number;
  initialFilter: ScanFilter;
  onClose: () => void;
  onConfirm: (payload: {
    corners: ScanQuad;
    rotation: number;
    filter: ScanFilter;
  }) => Promise<void> | void;
}

export const ScanCropModal: React.FC<ScanCropModalProps> = ({
  t,
  originalDataUrl,
  initialCorners,
  initialRotation,
  initialFilter,
  onClose,
  onConfirm,
}) => {
  const [corners, setCorners] = useState<ScanQuad>(initialCorners);
  const [rotation, setRotation] = useState<number>(initialRotation);
  const [filter, setFilter] = useState<ScanFilter>(initialFilter);
  const [activeCornerIdx, setActiveCornerIdx] = useState<number | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  const [rotatedPreviewUrl, setRotatedPreviewUrl] = useState<string>('');
  const [imgDims, setImgDims] = useState<{w: number; h: number}>({w: 1200, h: 1600});

  const stageRef = useRef<HTMLDivElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);

  // Render rotated lightweight stage preview (max 1400px) so dragging handles + loupe zoom stay 60fps
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      const normRot = ((rotation % 360) + 360) % 360;
      const swap = normRot % 180 !== 0;
      const rawW = swap ? img.height : img.width;
      const rawH = swap ? img.width : img.height;
      const scale = Math.min(1, 1400 / Math.max(rawW, rawH));
      const w = Math.max(32, Math.round(rawW * scale));
      const h = Math.max(32, Math.round(rawH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((normRot * Math.PI) / 180);
      const dw = swap ? h : w;
      const dh = swap ? w : h;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      previewCanvasRef.current = canvas;
      setImgDims({w: rawW, h: rawH});
      setRotatedPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.src = originalDataUrl;
    return () => {
      active = false;
      if (previewCanvasRef.current) {
        previewCanvasRef.current.width = 0;
        previewCanvasRef.current.height = 0;
        previewCanvasRef.current = null;
      }
    };
  }, [originalDataUrl, rotation]);

  // Draw crisp 3.2x zoom corner loupe while user drags any corner handle
  useEffect(() => {
    if (activeCornerIdx === null) return;
    const loupe = loupeCanvasRef.current;
    const srcCanvas = previewCanvasRef.current;
    if (!loupe || !srcCanvas || srcCanvas.width === 0) return;

    const lCtx = loupe.getContext('2d');
    if (!lCtx) return;
    const pt = corners[activeCornerIdx];
    const cx = pt.x * srcCanvas.width;
    const cy = pt.y * srcCanvas.height;
    const sampleRadius = Math.max(28, Math.round(Math.min(srcCanvas.width, srcCanvas.height) * 0.085));

    lCtx.fillStyle = '#0f172a';
    lCtx.fillRect(0, 0, loupe.width, loupe.height);
    lCtx.imageSmoothingEnabled = true;
    lCtx.imageSmoothingQuality = 'high';
    lCtx.drawImage(
      srcCanvas,
      cx - sampleRadius,
      cy - sampleRadius,
      sampleRadius * 2,
      sampleRadius * 2,
      0,
      0,
      loupe.width,
      loupe.height,
    );

    // Crosshair reticle
    const mid = loupe.width / 2;
    lCtx.strokeStyle = 'rgba(255,255,255,0.85)';
    lCtx.lineWidth = 1.5;
    lCtx.beginPath();
    lCtx.moveTo(mid - 16, mid);
    lCtx.lineTo(mid + 16, mid);
    lCtx.moveTo(mid, mid - 16);
    lCtx.lineTo(mid, mid + 16);
    lCtx.stroke();

    lCtx.strokeStyle = '#38bdf8';
    lCtx.lineWidth = 2;
    lCtx.beginPath();
    lCtx.arc(mid, mid, 6, 0, Math.PI * 2);
    lCtx.stroke();
  }, [activeCornerIdx, corners]);

  const updateCornerFromPointer = (clientX: number, clientY: number, idx: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawPt: ScanCornerPoint = clampCornerPoint({
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    });

    setCorners((prev) => {
      const next: ScanQuad = [prev[0], prev[1], prev[2], prev[3]];
      next[idx] = rawPt;
      return next;
    });
  };

  const handleAutoDetect = async () => {
    setIsDetecting(true);
    try {
      const res = await analyzeScannedImage(originalDataUrl, rotation);
      setCorners(res.quad);
    } finally {
      setIsDetecting(false);
    }
  };

  const handleRotate90 = () => {
    setRotation((prev) => (prev + 90) % 360);
    setCorners((prev) => rotateNormalizedQuad(prev, 90));
  };

  const handleApply = async () => {
    if (isApplying) return;
    setIsApplying(true);
    try {
      await onConfirm({corners, rotation, filter});
    } finally {
      setIsApplying(false);
    }
  };

  const filterButtons: Array<{id: ScanFilter; label: string}> = [
    {id: 'document_bw', label: t.filterDocumentBw},
    {id: 'magic_color', label: t.filterMagicColor},
    {id: 'whiteboard', label: t.filterWhiteboard},
    {id: 'grayscale', label: t.filterGrayscale},
    {id: 'original', label: t.filterOriginal},
  ];

  const polyPointsStr = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');
  const activePoint = activeCornerIdx !== null ? corners[activeCornerIdx] : null;
  const loupeOnRight = activePoint ? activePoint.x < 0.5 : true;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label={t.cropModalTitle}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2.5 pt-safe">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-white">{t.cropModalTitle}</h3>
          <p className="text-[11px] font-medium tabular-nums text-slate-400">
            {imgDims.w} × {imgDims.h} px · {t.paperA4}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 shrink-0"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Interactive Crop Stage */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden p-4 sm:p-6 bg-slate-950 select-none">
        {rotatedPreviewUrl && (
          <div
            ref={stageRef}
            className="relative max-h-full max-w-full shadow-2xl"
            style={{aspectRatio: `${imgDims.w} / ${imgDims.h}`}}
          >
            <img
              src={rotatedPreviewUrl}
              alt={t.cropModalTitle}
              draggable={false}
              className="block h-full w-full max-h-[62vh] object-contain pointer-events-none select-none"
            />

            {/* Dark outer mask + Quad Border + Rule-of-thirds interior lines */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <mask id="scan-crop-cutout">
                  <rect x="0" y="0" width="100" height="100" fill="white" />
                  <polygon points={polyPointsStr} fill="black" />
                </mask>
              </defs>
              <rect
                x="0"
                y="0"
                width="100"
                height="100"
                fill="rgba(2, 6, 23, 0.56)"
                mask="url(#scan-crop-cutout)"
              />
              <polygon
                points={polyPointsStr}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.65"
                strokeLinejoin="round"
              />
              {/* 1/3 & 2/3 interior perspective grid guides */}
              {[1 / 3, 2 / 3].map((tRatio, i) => {
                const topX = corners[0].x + (corners[1].x - corners[0].x) * tRatio;
                const topY = corners[0].y + (corners[1].y - corners[0].y) * tRatio;
                const botX = corners[3].x + (corners[2].x - corners[3].x) * tRatio;
                const botY = corners[3].y + (corners[2].y - corners[3].y) * tRatio;
                const leftX = corners[0].x + (corners[3].x - corners[0].x) * tRatio;
                const leftY = corners[0].y + (corners[3].y - corners[0].y) * tRatio;
                const rightX = corners[1].x + (corners[2].x - corners[1].x) * tRatio;
                const rightY = corners[1].y + (corners[2].y - corners[1].y) * tRatio;
                return (
                  <g key={i} stroke="rgba(56, 189, 248, 0.35)" strokeWidth="0.3">
                    <line
                      x1={topX * 100}
                      y1={topY * 100}
                      x2={botX * 100}
                      y2={botY * 100}
                    />
                    <line
                      x1={leftX * 100}
                      y1={leftY * 100}
                      x2={rightX * 100}
                      y2={rightY * 100}
                    />
                  </g>
                );
              })}
            </svg>

            {/* 4 Draggable Touch Corner Handles (>=44px hitbox) */}
            {corners.map((corner, idx) => (
              <div
                key={idx}
                role="slider"
                tabIndex={0}
                aria-label={`Corner ${idx + 1}`}
                aria-valuenow={Math.round(corner.x * 100)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setActiveCornerIdx(idx);
                  updateCornerFromPointer(e.clientX, e.clientY, idx);
                }}
                onPointerMove={(e) => {
                  if (activeCornerIdx !== idx) return;
                  e.stopPropagation();
                  updateCornerFromPointer(e.clientX, e.clientY, idx);
                }}
                onPointerUp={(e) => {
                  if (activeCornerIdx === idx) {
                    e.stopPropagation();
                    setActiveCornerIdx(null);
                  }
                }}
                onPointerCancel={() => setActiveCornerIdx(null)}
                style={{
                  left: `${corner.x * 100}%`,
                  top: `${corner.y * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing z-20"
              >
                <span
                  className={`h-5 w-5 rounded-full border-2 shadow-md transition-transform ${
                    activeCornerIdx === idx
                      ? 'scale-125 border-white bg-sky-400'
                      : 'border-white bg-sky-500/90'
                  }`}
                />
              </div>
            ))}
          </div>
        )}

        {/* Precision Magnifier Loupe during corner drag */}
        {activeCornerIdx !== null && (
          <div
            className={`pointer-events-none absolute top-4 z-30 overflow-hidden rounded-2xl border-2 border-sky-400 bg-slate-900 shadow-2xl ${
              loupeOnRight ? 'end-4' : 'start-4'
            }`}
          >
            <canvas ref={loupeCanvasRef} width={116} height={116} className="block h-28 w-28" />
          </div>
        )}
      </div>

      {/* Bottom Tool Controls */}
      <div className="border-t border-slate-800 bg-slate-900 px-3 py-3 space-y-3 pb-safe">
        {/* Filter Quick Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {filterButtons.map((fb) => (
            <button
              key={fb.id}
              type="button"
              onClick={() => setFilter(fb.id)}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === fb.id
                  ? 'accent-bg text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {fb.label}
            </button>
          ))}
        </div>

        {/* Geometry & Confirm Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isDetecting}
              onClick={() => void handleAutoDetect()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
            >
              <Scan className="h-4 w-4 text-sky-400" />
              <span>{t.autoDetectBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setCorners(getFullFrameQuad(0))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
            >
              <Maximize2 className="h-4 w-4 text-slate-300" />
              <span>{t.fullFrameBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleRotate90}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCw className="h-4 w-4 text-slate-300" />
              <span>{t.rotatePage}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isApplying}
            onClick={() => void handleApply()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl accent-bg px-4 text-sm font-semibold text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Check className="h-4 w-4" />
            <span>{t.applyCropBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
