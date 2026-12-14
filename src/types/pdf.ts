export type AppTab = 'files' | 'combine' | 'scan' | 'settings';

export type LanguageCode = 'en' | 'ku';

export type ColorTheme = 'indigo' | 'emerald' | 'crimson' | 'amber' | 'plum';

export interface AppSettings {
  darkMode: boolean;
  colorTheme: ColorTheme;
  language: LanguageCode;
  requirePinToSign: boolean;
  signingPinHash: string | null;
  defaultSignerName?: string;
}

export interface StoredPdfFile {
  id: string;
  name: string;
  data: ArrayBuffer;
  pageCount: number;
  sizeBytes: number;
  lastOpenedAt: number;
  updatedAt: number;
  isSigned: boolean;
  isFavorite?: boolean;
  sha256?: string;
}

export interface SavedSignature {
  id: string;
  label: string;
  dataUrl: string;
  createdAt: number;
}

export interface ExtractedTextItem {
  id: string;
  pageIndex: number;
  originalText: string;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
  fontSizePt: number;
  isBold: boolean;
  isItalic: boolean;
  fontFamily?: TextFontFamily;
  fontName?: string;
  loadedFontId?: string;
  textColor?: string;
}

export type TextFontFamily =
  | 'original'
  | 'sans'
  | 'serif'
  | 'mono'
  | 'calibri'
  | 'cambria'
  | 'georgia'
  | 'garamond'
  | 'palatino'
  | 'trebuchet'
  | 'verdana'
  | 'tahoma'
  | 'roboto'
  | 'opensans'
  | 'lato'
  | 'montserrat'
  | 'merriweather'
  | 'poppins'
  | 'plusjakarta'
  | 'notoserif'
  | 'arabic'
  | 'amiri';

export type TextAlign = 'left' | 'center' | 'right';

export interface TextEditOverlay {
  id: string;
  sourceItemId?: string;
  pageIndex: number;
  text: string;
  originalText: string;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
  // Original extracted box location to mask when an existing text block is edited or moved
  coverXRatio?: number;
  coverYRatio?: number;
  coverWidthRatio?: number;
  coverHeightRatio?: number;
  fontSizePt: number;
  fontFamily?: TextFontFamily;
  fallbackFontFamily?: TextFontFamily;
  sourceFontName?: string;
  customFontName?: string;
  loadedFontId?: string;
  align?: TextAlign;
  color: string;
  backgroundColor?: string;
  opacity?: number;
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  isNew: boolean;
  coverBackground: boolean;
}

export type AnnotationTool =
  | 'highlight'
  | 'pen'
  | 'rect'
  | 'circle'
  | 'line'
  | 'arrow'
  | 'doubleArrow'
  | 'checkmark'
  | 'stamp'
  | 'image'
  | 'whiteout'
  | 'note';

export interface PdfAnnotation {
  id: string;
  pageIndex: number;
  type: AnnotationTool;
  color: string;
  strokeWidth: number;
  opacity?: number;
  dashed?: boolean;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
  points?: Array<{x: number; y: number}>;
  noteText?: string;
  stampText?: string;
  imageDataUrl?: string;
}

export interface PlacedSignature {
  id: string;
  pageIndex: number;
  dataUrl: string;
  signerName: string;
  signerTitle?: string;
  signedAtIso: string;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
  includeVerificationStamp: boolean;
}

export type BlankPageTemplate = 'blank' | 'lined' | 'grid';

export interface PageOperationState {
  // Ordered list of original 0-based page indices, or -1 for an inserted blank page
  pageOrder: number[];
  // Map of position index in pageOrder -> rotation in degrees (0, 90, 180, 270)
  rotations: Record<number, number>;
  // Optional template for inserted blank pages (-1) at position index
  pageTemplates?: Record<number, BlankPageTemplate>;
}

export interface WatermarkConfig {
  text: string;
  color: string;
  opacity: number;
  fontSizePt: number;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
}

export interface EditorStateSnapshot {
  textEdits: TextEditOverlay[];
  annotations: PdfAnnotation[];
  signatures: PlacedSignature[];
  pageOps: PageOperationState;
  watermark?: WatermarkConfig | null;
}

export type EditorMode = 'read' | 'editText' | 'draw' | 'sign' | 'annotate' | 'pages';
export type PaperTheme = 'default' | 'sepia' | 'night';
export type ViewLayoutMode = 'scroll' | 'single';

export type ScanFilter =
  | 'document_bw'
  | 'magic_color'
  | 'whiteboard'
  | 'grayscale'
  | 'original';
export type ScanPaperSize = 'a4' | 'auto' | 'letter' | 'legal';
export type ScanQuality = '4k' | 'hd' | 'standard';

export interface ScanCornerPoint {
  x: number; // normalized 0..1 relative to rotated source frame
  y: number; // normalized 0..1 relative to rotated source frame
}

// Ordered Top-Left, Top-Right, Bottom-Right, Bottom-Left
export type ScanQuad = [
  ScanCornerPoint,
  ScanCornerPoint,
  ScanCornerPoint,
  ScanCornerPoint,
];

export interface ScannedPage {
  id: string;
  originalDataUrl: string;
  processedDataUrl: string;
  filter: ScanFilter;
  rotation: number;
  brightness?: number;
  contrast?: number;
  sharpen?: number;
  trimPercent?: number;
  quality?: ScanQuality;
  paperSize?: ScanPaperSize;
  corners?: ScanQuad;
  autoDetected?: boolean;
  sourceWidth?: number;
  sourceHeight?: number;
  outputWidth?: number;
  outputHeight?: number;
}
