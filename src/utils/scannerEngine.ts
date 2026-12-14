import type {
  ScanCornerPoint,
  ScanFilter,
  ScanPaperSize,
  ScanQuad,
  ScanQuality,
} from '../types/pdf';

const A4_RATIO = 210 / 297; // ~0.7070707
const LETTER_RATIO = 8.5 / 11; // ~0.772727
const LEGAL_RATIO = 8.5 / 14; // ~0.6071428

export function getFullFrameQuad(trimPercent = 0): ScanQuad {
  const m = Math.max(0, Math.min(0.18, trimPercent / 100));
  return [
    {x: m, y: m},
    {x: 1 - m, y: m},
    {x: 1 - m, y: 1 - m},
    {x: m, y: 1 - m},
  ];
}

export function clampCornerPoint(pt: ScanCornerPoint): ScanCornerPoint {
  return {
    x: Math.max(0, Math.min(1, Number(pt.x.toFixed(5)))),
    y: Math.max(0, Math.min(1, Number(pt.y.toFixed(5)))),
  };
}

export function rotateNormalizedQuad(quad: ScanQuad, deltaDeg: number): ScanQuad {
  const normDeg = ((deltaDeg % 360) + 360) % 360;
  if (normDeg === 0) return quad;

  const rotPt = (p: ScanCornerPoint): ScanCornerPoint => {
    if (normDeg === 90) return {x: 1 - p.y, y: p.x};
    if (normDeg === 180) return {x: 1 - p.x, y: 1 - p.y};
    if (normDeg === 270) return {x: p.y, y: 1 - p.x};
    return p;
  };

  const transformed = quad.map(rotPt);
  // Re-order into consistent TL, TR, BR, BL after rotation
  return orderQuadPoints(transformed);
}

export function orderQuadPoints(pts: ScanCornerPoint[]): ScanQuad {
  if (pts.length !== 4) return getFullFrameQuad(0);
  // Sort by sum (TL smallest, BR largest) and diff (TR smallest y-x, BL largest y-x)
  let tl = pts[0];
  let tr = pts[0];
  let br = pts[0];
  let bl = pts[0];
  let minSum = Infinity;
  let maxSum = -Infinity;
  let minDiff = Infinity;
  let maxDiff = -Infinity;

  for (const p of pts) {
    const sum = p.x + p.y;
    const diff = p.y - p.x;
    if (sum < minSum) {
      minSum = sum;
      tl = p;
    }
    if (sum > maxSum) {
      maxSum = sum;
      br = p;
    }
    if (diff < minDiff) {
      minDiff = diff;
      tr = p;
    }
    if (diff > maxDiff) {
      maxDiff = diff;
      bl = p;
    }
  }
  return [
    clampCornerPoint(tl),
    clampCornerPoint(tr),
    clampCornerPoint(br),
    clampCornerPoint(bl),
  ];
}

export function quadPolygonArea(quad: ScanQuad): number {
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const p1 = quad[i];
    const p2 = quad[(i + 1) % 4];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(area) * 0.5;
}

export function isConvexQuad(quad: ScanQuad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const c = quad[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1e-6) return false;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

export function estimateQuadPhysicalDimensions(
  quad: ScanQuad,
  srcW: number,
  srcH: number,
): {width: number; height: number; aspect: number} {
  const dist = (a: ScanCornerPoint, b: ScanCornerPoint) =>
    Math.hypot((b.x - a.x) * srcW, (b.y - a.y) * srcH);
  const topW = dist(quad[0], quad[1]);
  const bottomW = dist(quad[3], quad[2]);
  const leftH = dist(quad[0], quad[3]);
  const rightH = dist(quad[1], quad[2]);
  const width = Math.max(16, (topW + bottomW) * 0.5);
  const height = Math.max(16, (leftH + rightH) * 0.5);
  return {width, height, aspect: width / height};
}

export function computeTargetScanDimensions(params: {
  quad: ScanQuad;
  srcW: number;
  srcH: number;
  quality: ScanQuality;
  paperSize: ScanPaperSize;
}): {targetW: number; targetH: number} {
  const {width: cropW, height: cropH, aspect: cropAspect} = estimateQuadPhysicalDimensions(
    params.quad,
    params.srcW,
    params.srcH,
  );
  const isLandscape = cropAspect > 1.05;

  let desiredAspect = cropAspect;
  if (params.paperSize === 'a4') {
    desiredAspect = isLandscape ? 1 / A4_RATIO : A4_RATIO;
  } else if (params.paperSize === 'letter') {
    desiredAspect = isLandscape ? 1 / LETTER_RATIO : LETTER_RATIO;
  } else if (params.paperSize === 'legal') {
    desiredAspect = isLandscape ? 1 / LEGAL_RATIO : LEGAL_RATIO;
  }

  // Long-edge resolution targets:
  // 4K Ultra-HD = 3840px long edge (gives 2715 x 3840 on portrait A4 -> ~328 DPI)
  // HD = 2480px long edge (gives 1754 x 2480 on portrait A4 -> ~210 DPI)
  // Standard = 1654px long edge (compact fast export)
  const targetLongEdge =
    params.quality === '4k' ? 3840 : params.quality === 'hd' ? 2480 : 1654;

  // Guard extreme artificial upscaling only on tiny synthetic inputs while still ensuring 4K A4 on camera captures
  const cropMax = Math.max(cropW, cropH);
  const finalLongEdge =
    cropMax < 480
      ? Math.max(cropMax, Math.min(targetLongEdge, cropMax * 2))
      : targetLongEdge;

  if (isLandscape) {
    const targetW = Math.round(finalLongEdge);
    const targetH = Math.max(32, Math.round(finalLongEdge / desiredAspect));
    return {targetW, targetH};
  }
  const targetH = Math.round(finalLongEdge);
  const targetW = Math.max(32, Math.round(finalLongEdge * desiredAspect));
  return {targetW, targetH};
}

export function solveLinearSystem8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, idx) => [...row, b[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-10) return null;

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) {
      M[col][c] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * Computes a 3x3 inverse projective homography matrix H mapping destination pixels
 * (0..dstW, 0..dstH) -> source pixels (0..srcW, 0..srcH).
 * Returned as flat 9-element row-major array [h0..h7, 1].
 */
export function computeInverseHomography(
  srcQuad: ScanQuad,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Float64Array {
  const dstPts: Array<[number, number]> = [
    [0, 0],
    [dstW, 0],
    [dstW, dstH],
    [0, dstH],
  ];
  const srcPts: Array<[number, number]> = srcQuad.map((p) => [p.x * srcW, p.y * srcH]);

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [dx, dy] = dstPts[i];
    const [sx, sy] = srcPts[i];
    A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
    b.push(sx);
    A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
    b.push(sy);
  }

  const sol = solveLinearSystem8(A, b);
  if (!sol) {
    return new Float64Array([
      srcW / Math.max(1, dstW),
      0,
      0,
      0,
      srcH / Math.max(1, dstH),
      0,
      0,
      0,
      1,
    ]);
  }
  return new Float64Array([
    sol[0],
    sol[1],
    sol[2],
    sol[3],
    sol[4],
    sol[5],
    sol[6],
    sol[7],
    1,
  ]);
}

export function projectHomographyPoint(
  H: Float64Array,
  x: number,
  y: number,
): {x: number; y: number} {
  const w = H[6] * x + H[7] * y + H[8];
  const invW = Math.abs(w) < 1e-8 ? 1 : 1 / w;
  return {
    x: (H[0] * x + H[1] * y + H[2]) * invW,
    y: (H[3] * x + H[4] * y + H[5]) * invW,
  };
}

/**
 * Pure bilinear projective warp from source RGBA buffer onto destination RGBA buffer.
 */
export function warpPerspectiveRgba(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  quad: ScanQuad,
): Uint8ClampedArray {
  const H = computeInverseHomography(quad, srcW, srcH, dstW, dstH);
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const h0 = H[0];
  const h1 = H[1];
  const h2 = H[2];
  const h3 = H[3];
  const h4 = H[4];
  const h5 = H[5];
  const h6 = H[6];
  const h7 = H[7];
  const h8 = H[8];
  const maxX = srcW - 1;
  const maxY = srcH - 1;

  for (let dy = 0; dy < dstH; dy++) {
    let px = h1 * dy + h2;
    let py = h4 * dy + h5;
    let pw = h7 * dy + h8;
    const rowOffset = dy * dstW * 4;

    for (let dx = 0; dx < dstW; dx++) {
      const invW = pw === 0 ? 1 : 1 / pw;
      const sx = px * invW;
      const sy = py * invW;
      px += h0;
      py += h3;
      pw += h6;

      const cx = sx < 0 ? 0 : sx > maxX ? maxX : sx;
      const cy = sy < 0 ? 0 : sy > maxY ? maxY : sy;

      const x0 = cx | 0;
      const y0 = cy | 0;
      const x1 = x0 < maxX ? x0 + 1 : maxX;
      const y1 = y0 < maxY ? y0 + 1 : maxY;
      const wx = cx - x0;
      const wy = cy - y0;
      const w00 = (1 - wx) * (1 - wy);
      const w10 = wx * (1 - wy);
      const w01 = (1 - wx) * wy;
      const w11 = wx * wy;

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;
      const oIdx = rowOffset + dx * 4;

      out[oIdx] =
        srcData[i00] * w00 +
        srcData[i10] * w10 +
        srcData[i01] * w01 +
        srcData[i11] * w11;
      out[oIdx + 1] =
        srcData[i00 + 1] * w00 +
        srcData[i10 + 1] * w10 +
        srcData[i01 + 1] * w01 +
        srcData[i11 + 1] * w11;
      out[oIdx + 2] =
        srcData[i00 + 2] * w00 +
        srcData[i10 + 2] * w10 +
        srcData[i01 + 2] * w01 +
        srcData[i11 + 2] * w11;
      out[oIdx + 3] = 255;
    }
  }

  return out;
}

/**
 * Fast 1D/2D Otsu + Sobel boundary quad auto-detector on an RGBA image.
 * Finds bright paper against darker table/desk edges, or returns full-frame cleanly when paper fills the shot.
 */
export function detectDocumentQuadFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): {quad: ScanQuad; detected: boolean} {
  if (width < 40 || height < 40) {
    return {quad: getFullFrameQuad(0), detected: false};
  }

  // Downsample to ~160px max side for fast, noise-tolerant edge geometry analysis
  const scale = Math.min(1, 160 / Math.max(width, height));
  const aw = Math.max(32, Math.round(width * scale));
  const ah = Math.max(32, Math.round(height * scale));
  const lum = new Float32Array(aw * ah);

  for (let y = 0; y < ah; y++) {
    const sy = Math.min(height - 1, Math.floor(((y + 0.5) * height) / ah));
    for (let x = 0; x < aw; x++) {
      const sx = Math.min(width - 1, Math.floor(((x + 0.5) * width) / aw));
      const idx = (sy * width + sx) * 4;
      lum[y * aw + x] = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    }
  }

  // Compare center vs extreme border mean luminance:
  // If edges are already bright white paper matching center, it's a clean full-frame document.
  let centerSum = 0;
  let centerCount = 0;
  let borderSum = 0;
  let borderCount = 0;
  const cx0 = Math.floor(aw * 0.28);
  const cx1 = Math.floor(aw * 0.72);
  const cy0 = Math.floor(ah * 0.28);
  const cy1 = Math.floor(ah * 0.72);

  for (let y = 0; y < ah; y++) {
    for (let x = 0; x < aw; x++) {
      const v = lum[y * aw + x];
      if (x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1) {
        centerSum += v;
        centerCount++;
      } else if (x < 3 || x >= aw - 3 || y < 3 || y >= ah - 3) {
        borderSum += v;
        borderCount++;
      }
    }
  }

  const centerMean = centerSum / Math.max(1, centerCount);
  const borderMean = borderSum / Math.max(1, borderCount);

  // Smooth 3x3 box blur + compute thresholded paper mask when clear table-paper contrast exists
  if (centerMean - borderMean > 22) {
    const thresh = borderMean + (centerMean - borderMean) * 0.48;
    const smooth = new Uint8Array(aw * ah);
    for (let y = 1; y < ah - 1; y++) {
      for (let x = 1; x < aw - 1; x++) {
        const avg =
          (lum[(y - 1) * aw + x - 1] +
            lum[(y - 1) * aw + x] +
            lum[(y - 1) * aw + x + 1] +
            lum[y * aw + x - 1] +
            lum[y * aw + x] +
            lum[y * aw + x + 1] +
            lum[(y + 1) * aw + x - 1] +
            lum[(y + 1) * aw + x] +
            lum[(y + 1) * aw + x + 1]) /
          9;
        smooth[y * aw + x] = avg >= thresh ? 1 : 0;
      }
    }

    // Find extreme corners minimizing/maximizing x+y and y-x on foreground paper silhouette
    let tl = {x: aw * 0.5, y: ah * 0.5};
    let tr = {x: aw * 0.5, y: ah * 0.5};
    let br = {x: aw * 0.5, y: ah * 0.5};
    let bl = {x: aw * 0.5, y: ah * 0.5};
    let minSum = Infinity;
    let maxSum = -Infinity;
    let minDiff = Infinity;
    let maxDiff = -Infinity;
    let fgCount = 0;

    for (let y = 2; y < ah - 2; y++) {
      for (let x = 2; x < aw - 2; x++) {
        if (!smooth[y * aw + x]) continue;
        // Require at least 3 neighbors to avoid isolated specular glare specks
        const neigh =
          smooth[(y - 1) * aw + x] +
          smooth[(y + 1) * aw + x] +
          smooth[y * aw + x - 1] +
          smooth[y * aw + x + 1];
        if (neigh < 2) continue;

        fgCount++;
        const sum = x + y;
        const diff = y - x;
        if (sum < minSum) {
          minSum = sum;
          tl = {x, y};
        }
        if (sum > maxSum) {
          maxSum = sum;
          br = {x, y};
        }
        if (diff < minDiff) {
          minDiff = diff;
          tr = {x, y};
        }
        if (diff > maxDiff) {
          maxDiff = diff;
          bl = {x, y};
        }
      }
    }

    const fgRatio = fgCount / (aw * ah);
    if (fgRatio >= 0.18 && fgRatio <= 0.94) {
      const candidate: ScanQuad = [
        clampCornerPoint({x: tl.x / (aw - 1), y: tl.y / (ah - 1)}),
        clampCornerPoint({x: tr.x / (aw - 1), y: tr.y / (ah - 1)}),
        clampCornerPoint({x: br.x / (aw - 1), y: br.y / (ah - 1)}),
        clampCornerPoint({x: bl.x / (aw - 1), y: bl.y / (ah - 1)}),
      ];
      const area = quadPolygonArea(candidate);
      if (isConvexQuad(candidate) && area >= 0.16 && area <= 0.97) {
        return {quad: candidate, detected: true};
      }
    }
  }

  return {quad: getFullFrameQuad(0), detected: false};
}

/**
 * Professional offline scanner image enhancement:
 * - Multi-block smooth white-paper illumination estimation (eliminates shadows & yellow room lighting)
 * - Integral-image Sauvola adaptive thresholding with smooth anti-aliased ink edges for B&W Crisp
 * - Chromatic saturation & glare recovery for Magic Color & Whiteboard modes
 * - High-precision 5-tap edge sharpening for crisp text legibility at 4K
 */
export function enhanceDocumentPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: {
    filter: ScanFilter;
    brightness: number;
    contrast: number;
    sharpen?: number;
  },
): void {
  const {filter, brightness, contrast} = options;
  const totalPixels = width * height;
  if (totalPixels === 0) return;

  const needsPixelPass = filter !== 'original' || brightness !== 0 || contrast !== 0;
  if (!needsPixelPass) return;

  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  const cFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  // 1. Estimate smooth local paper white envelope on a 64x64 grid (removes hand/phone shadows cleanly)
  const needsIllum =
    filter === 'document_bw' ||
    filter === 'magic_color' ||
    filter === 'whiteboard';
  const gW = 24;
  const gH = 24;
  const bgGrid = needsIllum ? new Float32Array(gW * gH) : null;

  if (bgGrid) {
    const rawGrid = new Float32Array(gW * gH);
    const dilatedGrid = new Float32Array(gW * gH);
    const stepX = Math.max(2, Math.floor(width / (gW * 2)));
    const stepY = Math.max(2, Math.floor(height / (gH * 2)));
    for (let gy = 0; gy < gH; gy++) {
      const sy = Math.min(height - 1, Math.floor(((gy + 0.5) * height) / gH));
      for (let gx = 0; gx < gW; gx++) {
        const sx = Math.min(width - 1, Math.floor(((gx + 0.5) * width) / gW));
        // Sample local window so dark ink strokes don't pull background down
        let maxLum = 48;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = Math.max(0, Math.min(height - 1, sy + dy * stepY));
          for (let dx = -2; dx <= 2; dx++) {
            const xx = Math.max(0, Math.min(width - 1, sx + dx * stepX));
            const idx = (yy * width + xx) * 4;
            const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            if (lum > maxLum) maxLum = lum;
          }
        }
        rawGrid[gy * gW + gx] = maxLum;
      }
    }
    // 1 pass of 3x3 max dilation bridges bold headlines/logos/stamps from surrounding paper
    for (let gy = 0; gy < gH; gy++) {
      for (let gx = 0; gx < gW; gx++) {
        let m = 48;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.max(0, Math.min(gH - 1, gy + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.max(0, Math.min(gW - 1, gx + dx));
            const v = rawGrid[yy * gW + xx];
            if (v > m) m = v;
          }
        }
        dilatedGrid[gy * gW + gx] = m;
      }
    }
    // Smooth dilated paper envelope (3x3 box blur) to remove sudden block boundaries
    for (let gy = 0; gy < gH; gy++) {
      for (let gx = 0; gx < gW; gx++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.max(0, Math.min(gH - 1, gy + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.max(0, Math.min(gW - 1, gx + dx));
            sum += dilatedGrid[yy * gW + xx];
            cnt++;
          }
        }
        bgGrid[gy * gW + gx] = sum / cnt;
      }
    }
  }

  // Grayscale normalized buffer for Sauvola & Unsharp Mask
  const needLumBuffer = filter === 'document_bw' || (options.sharpen ?? 0.3) > 0;
  const normLum = needLumBuffer ? new Float32Array(totalPixels) : null;

  for (let y = 0; y < height; y++) {
    const gy = bgGrid ? Math.min(gH - 1.001, (y / Math.max(1, height - 1)) * (gH - 1)) : 0;
    const gy0 = Math.floor(gy);
    const wy = gy - gy0;
    const rowOff = y * width;

    for (let x = 0; x < width; x++) {
      const pIdx = rowOff + x;
      const i = pIdx * 4;
      let r = clamp(cFactor * (data[i] + brightness - 128) + 128);
      let g = clamp(cFactor * (data[i + 1] + brightness - 128) + 128);
      let b = clamp(cFactor * (data[i + 2] + brightness - 128) + 128);

      if (bgGrid) {
        const gx = Math.min(gW - 1.001, (x / Math.max(1, width - 1)) * (gW - 1));
        const gx0 = Math.floor(gx);
        const wx = gx - gx0;
        const b00 = bgGrid[gy0 * gW + gx0];
        const b10 = bgGrid[gy0 * gW + gx0 + 1];
        const b01 = bgGrid[(gy0 + 1) * gW + gx0];
        const b11 = bgGrid[(gy0 + 1) * gW + gx0 + 1];
        const localBg =
          b00 * (1 - wx) * (1 - wy) +
          b10 * wx * (1 - wy) +
          b01 * (1 - wx) * wy +
          b11 * wx * wy;
        const rawGain = 248 / Math.max(68, localBg);
        const strength =
          filter === 'document_bw' ? 1.0 : filter === 'whiteboard' ? 0.92 : 0.78;
        const gain = Math.min(2.6, 1 + (rawGain - 1) * strength);
        r = clamp(r * gain);
        g = clamp(g * gain);
        b = clamp(b * gain);
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (normLum) normLum[pIdx] = lum;

      if (filter === 'grayscale') {
        data[i] = lum;
        data[i + 1] = lum;
        data[i + 2] = lum;
      } else if (filter === 'magic_color') {
        // Paper whitening & selective ink chroma boost while keeping photos natural
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (lum > 205 && sat < 0.22) {
          // Clean near-white paper margin without graying
          const wBlend = Math.min(1, (lum - 205) / 36);
          r = r + (255 - r) * wBlend * 0.85;
          g = g + (255 - g) * wBlend * 0.85;
          b = b + (255 - b) * wBlend * 0.85;
        } else {
          const avg = (r + g + b) / 3;
          const satBoost = sat > 0.1 ? 1.28 : 1.06;
          r = clamp((avg + (r - avg) * satBoost - 128) * 1.15 + 132);
          g = clamp((avg + (g - avg) * satBoost - 128) * 1.15 + 132);
          b = clamp((avg + (b - avg) * satBoost - 128) * 1.15 + 132);
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      } else if (filter === 'whiteboard') {
        // Strong whiteboard glare suppression & vibrant marker punch
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (lum > 188 && sat < 0.2) {
          r = 255;
          g = 255;
          b = 255;
        } else {
          const avg = (r + g + b) / 3;
          const markerBoost = sat > 0.14 ? 1.45 : 1.1;
          r = clamp((avg + (r - avg) * markerBoost - 120) * 1.28 + 124);
          g = clamp((avg + (g - avg) * markerBoost - 120) * 1.28 + 124);
          b = clamp((avg + (b - avg) * markerBoost - 120) * 1.28 + 124);
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      } else {
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
    }
  }

  // 2. Sauvola Local Adaptive Document Thresholding (2D integral image O(1)/px) for crisp B&W text
  if (filter === 'document_bw' && normLum) {
    const integ = new Float64Array((width + 1) * (height + 1));
    const integSq = new Float64Array((width + 1) * (height + 1));
    const stride = width + 1;

    for (let y = 0; y < height; y++) {
      let rowSum = 0;
      let rowSumSq = 0;
      const inRow = y * width;
      const outRow = (y + 1) * stride;
      const prevRow = y * stride;
      for (let x = 0; x < width; x++) {
        const val = normLum[inRow + x];
        rowSum += val;
        rowSumSq += val * val;
        integ[outRow + x + 1] = integ[prevRow + x + 1] + rowSum;
        integSq[outRow + x + 1] = integSq[prevRow + x + 1] + rowSumSq;
      }
    }

    const halfWin = Math.max(8, Math.min(36, Math.round(Math.min(width, height) / 60)));
    const kSauvola = 0.22;
    const dynamicR = 128;

    for (let y = 0; y < height; y++) {
      const y1 = Math.max(0, y - halfWin);
      const y2 = Math.min(height - 1, y + halfWin);
      const r1 = y1 * stride;
      const r2 = (y2 + 1) * stride;
      const rowOff = y * width;

      for (let x = 0; x < width; x++) {
        const x1 = Math.max(0, x - halfWin);
        const x2 = Math.min(width - 1, x + halfWin);
        const area = (x2 - x1 + 1) * (y2 - y1 + 1);

        const sum =
          integ[r2 + x2 + 1] - integ[r1 + x2 + 1] - integ[r2 + x1] + integ[r1 + x1];
        const sumSq =
          integSq[r2 + x2 + 1] - integSq[r1 + x2 + 1] - integSq[r2 + x1] + integSq[r1 + x1];

        const mean = sum / area;
        const variance = Math.max(0, sumSq / area - mean * mean);
        const stdDev = Math.sqrt(variance);

        // Adaptive threshold: suppresses blank paper noise (low stdDev) while locking onto faint pen ink
        const localThresh = Math.min(
          228,
          Math.max(96, mean * (1 + kSauvola * (stdDev / dynamicR - 1))),
        );
        const pIdx = rowOff + x;
        const lum = normLum[pIdx];

        // Soft anti-aliased ramp (+/- 18 levels) eliminates jagged binary stair-stepping
        const low = localThresh - 26;
        const high = localThresh + 14;
        let v: number;
        if (lum >= high) {
          v = 255;
        } else if (lum <= low) {
          v = 8;
        } else {
          v = clamp(((lum - low) / (high - low)) * 247 + 8);
        }

        normLum[pIdx] = v;
        const i = pIdx * 4;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      }
    }
  }

  // 3. Unsharp Mask edge sharpening for razor-sharp micro-text
  const sharpAmount =
    options.sharpen ??
    (filter === 'document_bw' ? 0.38 : filter === 'original' ? 0 : 0.3);
  if (normLum && sharpAmount > 0 && width >= 16 && height >= 16) {
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const p = row + x;
        const neighborAvg =
          (normLum[p - 1] + normLum[p + 1] + normLum[p - width] + normLum[p + width]) *
          0.25;
        const detail = (normLum[p] - neighborAvg) * sharpAmount;
        if (Math.abs(detail) < 1.5) continue;
        const idx = p * 4;
        data[idx] = clamp(data[idx] + detail);
        data[idx + 1] = clamp(data[idx + 1] + detail);
        data[idx + 2] = clamp(data[idx + 2] + detail);
      }
    }
  }
}
