import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCssFontSizePx,
  calculatePdfLineBaselineY,
  clampMovedTextBox,
  createInitialPageOps,
  createOverlayFromExtracted,
  deletePageAtPosition,
  duplicatePageAtPosition,
  findAndReplaceTextOverlays,
  formatFileSize,
  getFontFamilyCssStack,
  hashPinSync,
  insertBlankPageAfter,
  mergeTextOverlay,
  movePageInOrder,
  normalizeRect,
  parsePageRanges,
  reversePageOrder,
  rotateAllPagesInOrder,
  rotatePageAtPosition,
  searchExtractedText,
} from './pdfGeometry';

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(0), '0 KB');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
});

test('normalizeRect clamps to [0,1] and enforces positive size', () => {
  const rect = normalizeRect(0.8, 0.7, 0.2, 0.3);
  assert.equal(rect.xRatio, 0.2);
  assert.equal(rect.yRatio, 0.3);
  assert.ok(Math.abs(rect.widthRatio - 0.6) < 1e-9);
  assert.ok(Math.abs(rect.heightRatio - 0.4) < 1e-9);
});

test('page operations reorder, rotate, reverse, rotate-all, insert templated blank, and delete safely', () => {
  let state = createInitialPageOps(3);
  assert.deepEqual(state.pageOrder, [0, 1, 2]);

  state = rotatePageAtPosition(state, 1, 90);
  assert.equal(state.rotations[1], 90);

  state = movePageInOrder(state, 1, 0);
  assert.deepEqual(state.pageOrder, [1, 0, 2]);
  assert.equal(state.rotations[0], 90);

  state = insertBlankPageAfter(state, 0, 'lined');
  assert.deepEqual(state.pageOrder, [1, -1, 0, 2]);
  assert.equal(state.rotations[0], 90);
  assert.equal(state.pageTemplates?.[1], 'lined');

  state = reversePageOrder(state);
  assert.deepEqual(state.pageOrder, [2, 0, -1, 1]);
  assert.equal(state.rotations[3], 90);
  assert.equal(state.pageTemplates?.[2], 'lined');

  state = rotateAllPagesInOrder(state, 90);
  assert.equal(state.rotations[0], 90);
  assert.equal(state.rotations[3], 180);

  state = deletePageAtPosition(state, 0);
  assert.deepEqual(state.pageOrder, [0, -1, 1]);

  // Deleting down to single page stops at 1 page
  state = deletePageAtPosition(state, 0);
  state = deletePageAtPosition(state, 0);
  const finalState = deletePageAtPosition(state, 0);
  assert.equal(finalState.pageOrder.length, 1);
});

test('mergeTextOverlay and findAndReplaceTextOverlays update text while preserving cover coords', () => {
  const items = [
    {
      id: 'p0-1',
      pageIndex: 0,
      originalText: 'Old Company Name',
      xRatio: 0.1,
      yRatio: 0.1,
      widthRatio: 0.2,
      heightRatio: 0.03,
      fontSizePt: 12,
      isBold: false,
      isItalic: false,
    },
    {
      id: 'p1-1',
      pageIndex: 1,
      originalText: 'Old Logo Inc',
      xRatio: 0.2,
      yRatio: 0.3,
      widthRatio: 0.2,
      heightRatio: 0.03,
      fontSizePt: 12,
      isBold: false,
      isItalic: false,
    },
  ];
  let edits = mergeTextOverlay([], {
    id: 'edit-1',
    sourceItemId: 'p0-1',
    pageIndex: 0,
    text: 'Zagros Tech LLC',
    originalText: 'Old Company Name',
    xRatio: 0.1,
    yRatio: 0.1,
    widthRatio: 0.2,
    heightRatio: 0.03,
    fontSizePt: 12,
    color: '#111827',
    bold: true,
    italic: false,
    isNew: false,
    coverBackground: true,
  });

  assert.equal(searchExtractedText(items, edits, 'Old Company').length, 0);
  const matches = searchExtractedText(items, edits, 'Zagros');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].text, 'Zagros Tech LLC');

  const replaced = findAndReplaceTextOverlays(items, edits, 'old', 'New', false);
  assert.equal(replaced.replacedCount, 1);
  const p1Edit = replaced.nextEdits.find((e) => e.sourceItemId === 'p1-1');
  assert.equal(p1Edit?.text, 'New Logo Inc');
  assert.equal(p1Edit?.coverXRatio, 0.2);

  edits = mergeTextOverlay(edits, {
    ...edits[0],
    text: 'Erbil Studio',
  });
  assert.equal(edits.length, 1);
  assert.equal(searchExtractedText(items, edits, 'Erbil').length, 1);
});

test('hashPinSync produces consistent non-plaintext hashes', () => {
  const h1 = hashPinSync('1234');
  const h2 = hashPinSync('1234');
  const h3 = hashPinSync('4321');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(!h1.includes('1234'));
});

test('text scaling, baseline alignment, clamping, snap-to-grid, and cover preservation stay exact', () => {
  assert.equal(calculateCssFontSizePx(12, 612, 612), 12);
  assert.equal(calculateCssFontSizePx(12, 760, 595.28), (12 * 760) / 595.28);

  const pageH = 841.89;
  const fontSize = 14;
  const origBaselinePdfY = 680;
  const viewportBaselineY = pageH - origBaselinePdfY;
  const topY = viewportBaselineY - fontSize * 0.85;
  const yRatio = topY / pageH;
  const savedBaselineY = calculatePdfLineBaselineY(pageH, yRatio, fontSize, 0, 1.2);
  assert.ok(Math.abs(savedBaselineY - origBaselinePdfY) < 1e-6);

  const secondLineY = calculatePdfLineBaselineY(pageH, yRatio, fontSize, 1, 1.2);
  assert.ok(Math.abs(secondLineY - (origBaselinePdfY - fontSize * 1.2)) < 1e-6);

  const overlay = createOverlayFromExtracted({
    id: 'p0-t1',
    pageIndex: 0,
    originalText: 'Client Name',
    xRatio: 0.1,
    yRatio: 0.2,
    widthRatio: 0.25,
    heightRatio: 0.02,
    fontSizePt: 12,
    isBold: true,
    isItalic: false,
  });
  const moved = clampMovedTextBox(0.5, 0.7, overlay.widthRatio, overlay.heightRatio);
  assert.equal(moved.xRatio, 0.5);
  assert.equal(moved.yRatio, 0.7);
  assert.equal(overlay.coverXRatio, 0.1);
  assert.equal(overlay.coverYRatio, 0.2);

  const snapped = clampMovedTextBox(0.513, 0.709, 0.2, 0.03, true);
  assert.ok(Math.abs(snapped.xRatio - 0.52) < 1e-9);
  assert.ok(Math.abs(snapped.yRatio - 0.7) < 1e-9);

  const clamped = clampMovedTextBox(-0.2, 1.4, 0.2, 0.05);
  assert.equal(clamped.xRatio, 0);
  assert.ok(clamped.yRatio <= 1 - 0.05);
});

test('duplicatePageAtPosition and parsePageRanges work reliably', () => {
  let state = createInitialPageOps(3);
  state = rotatePageAtPosition(state, 1, 90);
  state = duplicatePageAtPosition(state, 1);
  assert.deepEqual(state.pageOrder, [0, 1, 1, 2]);
  assert.equal(state.rotations[1], 90);
  assert.equal(state.rotations[2], 90);

  assert.deepEqual(parsePageRanges('all', 4), [0, 1, 2, 3]);
  assert.deepEqual(parsePageRanges('1-2, 4', 5), [0, 1, 3]);
  assert.deepEqual(parsePageRanges('3-1', 5), [0, 1, 2]);
  assert.deepEqual(parsePageRanges('invalid', 3), [0, 1, 2]);
});

test('createOverlayFromExtracted and getFontFamilyCssStack preserve PDF font identity and color', () => {
  const serifItem = {
    id: 'p0-serif',
    pageIndex: 0,
    originalText: 'Legal Header',
    xRatio: 0.12,
    yRatio: 0.15,
    widthRatio: 0.3,
    heightRatio: 0.025,
    fontSizePt: 14,
    isBold: true,
    isItalic: false,
    fontFamily: 'serif' as const,
    fontName: 'Times New Roman',
    textColor: '#1d4ed8',
  };
  const overlay = createOverlayFromExtracted(serifItem);
  assert.equal(overlay.fontFamily, 'original');
  assert.equal(overlay.fallbackFontFamily, 'serif');
  assert.equal(overlay.sourceFontName, 'Times New Roman');
  assert.equal(overlay.color, '#1d4ed8');

  const stack = getFontFamilyCssStack(overlay.fontFamily, overlay.sourceFontName, overlay.fallbackFontFamily);
  assert.ok(stack.includes('Times New Roman'));
  assert.ok(stack.includes('serif'));

  const georgiaStack = getFontFamilyCssStack('georgia');
  assert.ok(georgiaStack.includes('Gelasio') && georgiaStack.includes('Georgia'));

  const arabicStack = getFontFamilyCssStack('arabic');
  assert.ok(arabicStack.includes('Noto Sans Arabic'));

  const replaced = findAndReplaceTextOverlays([serifItem], [], 'Legal', 'Signed', true);
  assert.equal(replaced.replacedCount, 1);
  assert.equal(replaced.nextEdits[0]?.sourceFontName, 'Times New Roman');
  assert.equal(replaced.nextEdits[0]?.fontFamily, 'original');
  assert.equal(replaced.nextEdits[0]?.color, '#1d4ed8');
});

import {
  BUNDLED_FONT_CATALOG,
  classifyFontNameToFamily,
  resolveBundledFontUrl,
} from './fontRegistry';

test('classifyFontNameToFamily and resolveBundledFontUrl map PDF fonts cleanly', () => {
  assert.equal(classifyFontNameToFamily('TimesNewRomanPS-BoldMT'), 'serif');
  assert.equal(classifyFontNameToFamily('Calibri-Bold'), 'calibri');
  assert.equal(classifyFontNameToFamily('Roboto-Italic'), 'roboto');
  assert.equal(classifyFontNameToFamily('NotoSansArabic-Regular'), 'arabic');
  assert.equal(classifyFontNameToFamily('Amiri-Bold'), 'amiri');
  assert.equal(classifyFontNameToFamily('UnknownFont', 'monospace'), 'mono');

  assert.equal(
    resolveBundledFontUrl({fontFamily: 'original', customFontName: 'Calibri', bold: true, italic: false}),
    '/fonts/Carlito-Bold.ttf',
  );
  assert.equal(
    resolveBundledFontUrl({fontFamily: 'georgia', bold: false, italic: false}),
    '/fonts/Gelasio-Regular.ttf',
  );
  assert.ok(BUNDLED_FONT_CATALOG.length >= 21);
});

import {
  computeInverseHomography,
  computeTargetScanDimensions,
  detectDocumentQuadFromRgba,
  enhanceDocumentPixels,
  isConvexQuad,
  projectHomographyPoint,
  quadPolygonArea,
  rotateNormalizedQuad,
  warpPerspectiveRgba,
} from './scannerEngine';
import type {ScanQuad} from '../types/pdf';

test('scannerEngine targets true 4K A4 portrait and landscape dimensions', () => {
  const portraitQuad: ScanQuad = [
    {x: 0.1, y: 0.05},
    {x: 0.9, y: 0.05},
    {x: 0.9, y: 0.95},
    {x: 0.1, y: 0.95},
  ];
  const dims4k = computeTargetScanDimensions({
    quad: portraitQuad,
    srcW: 3000,
    srcH: 4000,
    quality: '4k',
    paperSize: 'a4',
  });
  assert.equal(dims4k.targetH, 3840);
  assert.equal(dims4k.targetW, 2715);

  const landscapeQuad: ScanQuad = [
    {x: 0.05, y: 0.15},
    {x: 0.95, y: 0.15},
    {x: 0.95, y: 0.85},
    {x: 0.05, y: 0.85},
  ];
  const dimsLandscape = computeTargetScanDimensions({
    quad: landscapeQuad,
    srcW: 4000,
    srcH: 3000,
    quality: '4k',
    paperSize: 'a4',
  });
  assert.equal(dimsLandscape.targetW, 3840);
  assert.equal(dimsLandscape.targetH, 2715);

  const dimsLetter = computeTargetScanDimensions({
    quad: portraitQuad,
    srcW: 3000,
    srcH: 4000,
    quality: 'hd',
    paperSize: 'letter',
  });
  assert.equal(dimsLetter.targetH, 2480);
  assert.equal(dimsLetter.targetW, 1916);
});

test('scannerEngine homography accurately warps skewed trapezoid document to upright rectangle', () => {
  const srcW = 200;
  const srcH = 260;
  const dstW = 120;
  const dstH = 160;
  const skewedQuad: ScanQuad = [
    {x: 0.2, y: 0.15},
    {x: 0.82, y: 0.12},
    {x: 0.9, y: 0.88},
    {x: 0.12, y: 0.85},
  ];

  const H = computeInverseHomography(skewedQuad, srcW, srcH, dstW, dstH);
  const pTL = projectHomographyPoint(H, 0, 0);
  const pTR = projectHomographyPoint(H, dstW, 0);
  const pBR = projectHomographyPoint(H, dstW, dstH);
  const pBL = projectHomographyPoint(H, 0, dstH);

  assert.ok(Math.abs(pTL.x - skewedQuad[0].x * srcW) < 1e-3);
  assert.ok(Math.abs(pTL.y - skewedQuad[0].y * srcH) < 1e-3);
  assert.ok(Math.abs(pTR.x - skewedQuad[1].x * srcW) < 1e-3);
  assert.ok(Math.abs(pBR.y - skewedQuad[2].y * srcH) < 1e-3);
  assert.ok(Math.abs(pBL.x - skewedQuad[3].x * srcW) < 1e-3);

  // Fill source buffer dark outside quad and bright white inside quad
  const srcRgba = new Uint8ClampedArray(srcW * srcH * 4);
  for (let y = 0; y < srcH; y++) {
    const ny = y / srcH;
    const t = Math.max(0, Math.min(1, (ny - 0.14) / 0.72));
    const leftEdge = 0.2 + (0.12 - 0.2) * t;
    const rightEdge = 0.82 + (0.9 - 0.82) * t;
    for (let x = 0; x < srcW; x++) {
      const nx = x / srcW;
      const inside = ny >= 0.16 && ny <= 0.84 && nx >= leftEdge + 0.02 && nx <= rightEdge - 0.02;
      const idx = (y * srcW + x) * 4;
      srcRgba[idx] = inside ? 245 : 20;
      srcRgba[idx + 1] = inside ? 245 : 20;
      srcRgba[idx + 2] = inside ? 245 : 20;
      srcRgba[idx + 3] = 255;
    }
  }

  const warped = warpPerspectiveRgba(srcRgba, srcW, srcH, dstW, dstH, skewedQuad);
  const centerIdx = (Math.floor(dstH / 2) * dstW + Math.floor(dstW / 2)) * 4;
  assert.ok(warped[centerIdx] > 235);
});

test('scannerEngine detects bright document on dark background and rotates quad cleanly', () => {
  const w = 160;
  const h = 200;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const insidePaper = x >= 24 && x <= 136 && y >= 24 && y <= 176;
      const idx = (y * w + x) * 4;
      const val = insidePaper ? 240 : 28;
      rgba[idx] = val;
      rgba[idx + 1] = val;
      rgba[idx + 2] = val;
      rgba[idx + 3] = 255;
    }
  }

  const {quad, detected} = detectDocumentQuadFromRgba(rgba, w, h);
  assert.equal(detected, true);
  assert.equal(isConvexQuad(quad), true);
  const area = quadPolygonArea(quad);
  assert.ok(area > 0.35 && area < 0.75);
  assert.ok(quad[0].x > 0.08 && quad[0].x < 0.25);
  assert.ok(quad[2].y > 0.78 && quad[2].y < 0.95);

  const rotated = rotateNormalizedQuad(quad, 90);
  assert.equal(isConvexQuad(rotated), true);
});

test('scannerEngine Sauvola adaptive enhancement whitens uneven shadowed paper while keeping ink black', () => {
  const w = 96;
  const h = 96;
  const pixels = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    // Simulated left-to-right room shadow gradient on blank paper
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isInk = x >= 44 && x <= 50 && y >= 32 && y <= 64;
      const base = Math.round(130 + (x / w) * 95);
      const val = isInk ? Math.max(15, base - 105) : base;
      pixels[idx] = val;
      pixels[idx + 1] = val;
      pixels[idx + 2] = val;
      pixels[idx + 3] = 255;
    }
  }

  enhanceDocumentPixels(pixels, w, h, {
    filter: 'document_bw',
    brightness: 0,
    contrast: 0,
    sharpen: 0.35,
  });

  // Left-side shaded blank paper must whiten cleanly
  const leftBlank = (48 * w + 10) * 4;
  // Center ink stroke must lock dark
  const centerInk = (48 * w + 47) * 4;
  // Right-side bright blank paper must stay pure white
  const rightBlank = (48 * w + 84) * 4;

  assert.ok(pixels[leftBlank] >= 240, `Expected whitened shadow paper >=240, got ${pixels[leftBlank]}`);
  assert.ok(pixels[centerInk] <= 45, `Expected dark ink <=45, got ${pixels[centerInk]}`);
  assert.ok(pixels[rightBlank] >= 245, `Expected crisp white paper >=245, got ${pixels[rightBlank]}`);
});

