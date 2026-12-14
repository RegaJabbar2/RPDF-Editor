import type {LanguageCode} from '../types/pdf';

export interface TranslationStrings {
  appName: string;
  versionLabel: string;
  createdByText: string;
  aboutSection: string;
  navPdfFiles: string;
  navCombine: string;
  navScan: string;
  navSettings: string;
  openPdf: string;
  newBlankPdf: string;
  recentOpenedPdfs: string;
  searchFilesPlaceholder: string;
  noRecentPdfsTitle: string;
  noRecentPdfsDesc: string;
  loadSamplePdf: string;
  pageLabel: string;
  pagesLabel: string;
  signedBadge: string;
  favoriteLabel: string;
  deleteFile: string;
  renameFile: string;
  duplicateFile: string;
  exportFile: string;
  sortRecent: string;
  sortName: string;
  sortSize: string;
  sortPages: string;
  filterAll: string;
  filterSigned: string;
  filterFavorites: string;
  selectMode: string;
  cancelSelect: string;
  deleteSelected: string;
  clearAllFiles: string;
  confirmClearAll: string;
  installApp: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  close: string;

  // Combine PDF Files
  combineTitle: string;
  combineSubtitle: string;
  addFromDevice: string;
  addFromLibrary: string;
  selectedForCombine: string;
  combinedFileName: string;
  combineAction: string;
  needTwoFiles: string;
  noLibraryFilesToCombine: string;
  combineMoveUp: string;
  combineMoveDown: string;
  combineRemove: string;
  pageRangeLabel: string;
  pageRangePlaceholder: string;
  addPageNumbers: string;
  normalizeA4: string;
  interleavePages: string;
  sortQueueAz: string;
  clearQueue: string;

  // Settings
  settingsTitle: string;
  appearanceSection: string;
  darkMode: string;
  darkModeDesc: string;
  colorTheme: string;
  colorThemeDesc: string;
  languageSection: string;
  languageLabel: string;
  languageEnglish: string;
  languageKurdish: string;
  securitySection: string;
  requirePinToSign: string;
  requirePinDesc: string;
  setPin: string;
  changePin: string;
  enterPinPrompt: string;
  pinMismatch: string;
  pinSaved: string;
  defaultSignerName: string;
  defaultSignerNamePlaceholder: string;
  storageSection: string;
  clearSavedSignatures: string;
  clearAllRecentPdfs: string;
  clearedRecentPdfs: string;
  restoreSampleDoc: string;
  themeIndigo: string;
  themeEmerald: string;
  themeCrimson: string;
  themeAmber: string;
  themePlum: string;

  // Combine extra
  reverseQueueBtn: string;

  // Scanner
  scanTitle: string;
  cameraUnavailableTitle: string;
  cameraUnavailableDesc: string;
  capturePage: string;
  nativeCameraBtn: string;
  switchCamera: string;
  importPhoto: string;
  useSampleScan: string;
  scannedPagesCount: string;
  filterOriginal: string;
  filterDocumentBw: string;
  filterMagicColor: string;
  filterWhiteboard: string;
  filterGrayscale: string;
  brightnessLabel: string;
  contrastLabel: string;
  sharpnessLabel: string;
  trimEdgesLabel: string;
  paperSizeLabel: string;
  paperAuto: string;
  paperA4: string;
  paperLetter: string;
  paperLegal: string;
  scanQualityLabel: string;
  scanQuality4k: string;
  scanQualityHd: string;
  scanQualityStandard: string;
  flashToggle: string;
  gridGuideBtn: string;
  steadyTimerBtn: string;
  cameraZoomLabel: string;
  autoCropToggle: string;
  tapToFocusHint: string;
  cropCornersBtn: string;
  cropModalTitle: string;
  autoDetectBtn: string;
  fullFrameBtn: string;
  applyCropBtn: string;
  compareOriginalBtn: string;
  moveLeft: string;
  moveRight: string;
  rotatePage: string;
  removePage: string;
  saveAsPdf: string;
  scanDocumentName: string;
  clearAllScans: string;

  // Reader & Editor
  back: string;
  save: string;
  saveAs: string;
  saveAsTitle: string;
  newFileName: string;
  saveToLibraryCopy: string;
  downloadToDevice: string;
  includePageNumbers: string;
  saveAsConfirm: string;
  savedAsNotice: string;
  exportPdf: string;
  exportPng: string;
  sharePdf: string;
  savedNotice: string;
  saveFailedNotice: string;
  pngExportedNotice: string;
  undo: string;
  redo: string;
  searchInPdf: string;
  searchPlaceholder: string;
  prevMatch: string;
  nextMatch: string;
  noMatches: string;
  matchesFound: string;
  paperThemeLabel: string;
  paperDefault: string;
  paperSepia: string;
  paperNight: string;
  nightPaper: string;
  singlePageMode: string;
  scrollMode: string;
  goToPageLabel: string;
  zoomIn: string;
  zoomOut: string;
  fitWidth: string;
  modeRead: string;
  modeEditText: string;
  modeDraw: string;
  modeSign: string;
  modeAnnotate: string;
  modePages: string;

  // Watermark & Document Properties
  watermarkButton: string;
  watermarkTitle: string;
  watermarkTextLabel: string;
  watermarkPlaceholder: string;
  watermarkOpacityLabel: string;
  watermarkSizeLabel: string;
  applyWatermark: string;
  removeWatermark: string;
  propertiesButton: string;
  propertiesTitle: string;
  docTitleLabel: string;
  docAuthorLabel: string;
  docSubjectLabel: string;
  docKeywordsLabel: string;
  saveProperties: string;
  propertiesSavedNotice: string;

  // Edit Text
  editTextHint: string;
  addNewText: string;
  tapPageToAddText: string;
  findReplaceBtn: string;
  findTextLabel: string;
  replaceWithLabel: string;
  matchCaseLabel: string;
  replaceAllBtn: string;
  replacedCountNotice: string;
  snapToGridLabel: string;
  centerHorizLabel: string;
  editTextElement: string;
  editInline: string;
  textStyleMore: string;
  textContent: string;
  fontSize: string;
  fontFamily: string;
  fontOriginal: string;
  fontSans: string;
  fontSerif: string;
  fontMono: string;
  fontCalibri: string;
  fontCambria: string;
  fontGeorgia: string;
  fontGaramond: string;
  fontPalatino: string;
  fontTrebuchet: string;
  fontVerdana: string;
  fontTahoma: string;
  fontRoboto: string;
  fontOpenSans: string;
  fontLato: string;
  fontMontserrat: string;
  fontMerriweather: string;
  fontPoppins: string;
  fontPlusJakarta: string;
  fontNotoSerif: string;
  fontArabic: string;
  fontAmiri: string;
  pdfFontsGroupLabel: string;
  textColor: string;
  backgroundFill: string;
  bgTransparent: string;
  bgWhite: string;
  bgHighlight: string;
  opacityLabel: string;
  bold: string;
  italic: string;
  underline: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  duplicateText: string;
  applyEdit: string;
  resetEdit: string;
  deleteTextBlock: string;
  editableBlocksCount: string;

  // Sign
  signDocumentTitle: string;
  drawSignature: string;
  typeSignature: string;
  uploadSignature: string;
  savedSignatures: string;
  chooseSignatureImage: string;
  signerName: string;
  signerNamePlaceholder: string;
  signerRoleLabel: string;
  signerRolePlaceholder: string;
  signatureSizeLabel: string;
  addDateStampBtn: string;
  inkColor: string;
  penThickness: string;
  clearCanvas: string;
  includeSecuritySeal: string;
  saveSignatureForReuse: string;
  placeSignature: string;
  tapPageToPlaceSignature: string;
  securityPinRequired: string;
  unlockAndSign: string;
  wrongPin: string;
  signatureAppliedNotice: string;
  documentHashLabel: string;
  deleteSavedSignature: string;

  // Draw & Annotate
  toolHighlight: string;
  toolPen: string;
  toolRect: string;
  toolCircle: string;
  toolLine: string;
  toolArrow: string;
  toolDoubleArrow: string;
  toolCheckmark: string;
  toolStamp: string;
  toolInsertImage: string;
  toolWhiteout: string;
  toolNote: string;
  dashedStrokeLabel: string;
  stampApproved: string;
  stampConfidential: string;
  stampDraft: string;
  stampReviewed: string;
  stampCustomPlaceholder: string;
  tapToStampHint: string;
  notePrompt: string;
  strokeSize: string;
  clearDrawings: string;
  drawHint: string;

  // Pages & Delete Pages
  organizePagesTitle: string;
  moveUp: string;
  moveDown: string;
  rotate90: string;
  rotateLeft90: string;
  rotateAll90: string;
  reverseOrderBtn: string;
  duplicatePage: string;
  insertBlankPage: string;
  templateBlank: string;
  templateLined: string;
  templateGrid: string;
  mergePdf: string;
  extractPagesBtn: string;
  extractedNotice: string;
  deletePage: string;
  deletePageShort: string;
  cannotDeleteLastPage: string;
}

const en: TranslationStrings = {
  appName: 'RPDF-Editor',
  versionLabel: 'Version 0.2.5',
  createdByText: 'Created by Rega Jabbar',
  aboutSection: 'About',
  navPdfFiles: 'Pdf Files',
  navCombine: 'Combine PDF Files',
  navScan: 'Scan',
  navSettings: 'Settings',
  openPdf: 'Open PDF',
  newBlankPdf: 'New PDF',
  recentOpenedPdfs: 'Recent Opened PDF Files',
  searchFilesPlaceholder: 'Search recent PDF files...',
  noRecentPdfsTitle: 'No recent PDF files',
  noRecentPdfsDesc:
    'Tap Open PDF at the top left to read, edit text, draw, or sign any local PDF document.',
  loadSamplePdf: 'Load Sample PDF',
  pageLabel: 'page',
  pagesLabel: 'pages',
  signedBadge: 'Signed',
  favoriteLabel: 'Favorite',
  deleteFile: 'Delete file',
  renameFile: 'Rename file',
  duplicateFile: 'Duplicate file',
  exportFile: 'Export file',
  sortRecent: 'Recent',
  sortName: 'Name',
  sortSize: 'Size',
  sortPages: 'Pages',
  filterAll: 'All',
  filterSigned: 'Signed',
  filterFavorites: 'Favorites',
  selectMode: 'Select',
  cancelSelect: 'Done',
  deleteSelected: 'Delete Selected',
  clearAllFiles: 'Clear All',
  confirmClearAll: 'Confirm Clear All',
  installApp: 'Install App',
  installIosTitle: 'Install RPDF-Editor',
  installIosStep1: 'Tap the Share button in your browser toolbar.',
  installIosStep2: 'Choose Add to Home Screen.',
  close: 'Close',

  combineTitle: 'Combine PDF Files',
  combineSubtitle:
    'Select two or more PDF files, set custom page ranges, normalize sizes or interleave, and merge cleanly.',
  addFromDevice: 'Add PDFs from Device',
  addFromLibrary: 'Add from Recent PDFs',
  selectedForCombine: 'Files to Combine',
  combinedFileName: 'Combined_Document',
  combineAction: 'Combine PDF Files',
  needTwoFiles: 'Select at least 2 PDF files to combine.',
  noLibraryFilesToCombine: 'No saved PDFs available yet.',
  combineMoveUp: 'Move up',
  combineMoveDown: 'Move down',
  combineRemove: 'Remove',
  pageRangeLabel: 'Pages',
  pageRangePlaceholder: 'All (or 1-3, 5)',
  addPageNumbers: 'Add page numbers in footer',
  normalizeA4: 'Normalize all pages to A4 size',
  interleavePages: 'Interleave pages (alternating order)',
  sortQueueAz: 'Sort A–Z',
  clearQueue: 'Clear Queue',
  reverseQueueBtn: 'Reverse',

  settingsTitle: 'Settings',
  appearanceSection: 'Appearance',
  darkMode: 'Dark Mode',
  darkModeDesc: 'Switch between light paper and dark slate surfaces',
  colorTheme: 'Color Theme',
  colorThemeDesc: 'Choose your accent palette across buttons and tools',
  languageSection: 'Language',
  languageLabel: 'App Language',
  languageEnglish: 'English',
  languageKurdish: 'Kurdish (کوردی)',
  securitySection: 'Signature Security',
  requirePinToSign: 'Require PIN to Sign',
  requirePinDesc: 'Protect saved signatures with a 4-digit local PIN',
  setPin: 'Set 4-digit PIN',
  changePin: 'Change PIN',
  enterPinPrompt: 'Enter a 4-digit PIN',
  pinMismatch: 'PIN must be 4 digits',
  pinSaved: 'Signing PIN saved locally',
  defaultSignerName: 'Default Signer Name',
  defaultSignerNamePlaceholder: 'Auto-fill when signing documents',
  storageSection: 'Local Storage',
  clearSavedSignatures: 'Clear Saved Signatures',
  clearAllRecentPdfs: 'Clear All Recent PDFs',
  clearedRecentPdfs: 'All recent PDF files permanently deleted',
  restoreSampleDoc: 'Add Sample Editable PDF',
  themeIndigo: 'Indigo',
  themeEmerald: 'Emerald',
  themeCrimson: 'Crimson',
  themeAmber: 'Amber',
  themePlum: 'Plum',

  scanTitle: '4K A4 Document Scanner',
  cameraUnavailableTitle: 'Live preview unavailable',
  cameraUnavailableDesc:
    'Use Phone Camera 4K, allow browser camera permission, or import photos to create crisp A4 4K PDFs.',
  capturePage: 'Capture 4K',
  nativeCameraBtn: 'Phone Camera',
  switchCamera: 'Flip',
  importPhoto: 'Import Photos',
  useSampleScan: 'Demo Scan',
  scannedPagesCount: 'Scanned Pages',
  filterOriginal: 'Original 4K',
  filterDocumentBw: 'B&W Crisp',
  filterMagicColor: 'Magic Color',
  filterWhiteboard: 'Whiteboard',
  filterGrayscale: 'Grayscale',
  brightnessLabel: 'Brightness',
  contrastLabel: 'Contrast',
  sharpnessLabel: 'Sharpness',
  trimEdgesLabel: 'Edge Trim',
  paperSizeLabel: 'Paper Size',
  paperAuto: 'Auto',
  paperA4: 'A4',
  paperLetter: 'Letter',
  paperLegal: 'Legal',
  scanQualityLabel: 'Resolution',
  scanQuality4k: '4K Ultra HD',
  scanQualityHd: 'HD 2480px',
  scanQualityStandard: 'Compact',
  flashToggle: 'Flash',
  gridGuideBtn: 'A4 Grid',
  steadyTimerBtn: '2s Steady',
  cameraZoomLabel: 'Zoom',
  autoCropToggle: 'Auto-Review Crop',
  tapToFocusHint: 'Tap viewfinder to focus',
  cropCornersBtn: 'Crop Corners',
  cropModalTitle: 'Perspective Corner Crop (A4 4K)',
  autoDetectBtn: 'Auto-Detect',
  fullFrameBtn: 'Full Frame',
  applyCropBtn: 'Apply 4K A4 Crop',
  compareOriginalBtn: 'Hold Original',
  moveLeft: 'Move earlier',
  moveRight: 'Move later',
  rotatePage: 'Rotate',
  removePage: 'Remove',
  saveAsPdf: 'Save A4 PDF',
  scanDocumentName: 'Scanned_A4_4K',
  clearAllScans: 'Clear All',

  back: 'Back',
  save: 'Save',
  saveAs: 'Save As',
  saveAsTitle: 'Save PDF As',
  newFileName: 'New File Name',
  saveToLibraryCopy: 'Save as a new document in Recent PDFs',
  downloadToDevice: 'Download PDF file to device',
  includePageNumbers: 'Embed footer page numbers (1 / N)',
  saveAsConfirm: 'Save Copy',
  savedAsNotice: 'Saved new PDF copy locally',
  exportPdf: 'Export PDF',
  exportPng: 'Page PNG',
  sharePdf: 'Share',
  savedNotice: 'Saved to local library with SHA-256 integrity seal',
  saveFailedNotice: 'Could not save PDF changes. Please try Save As.',
  pngExportedNotice: 'Exported current page as PNG image',
  undo: 'Undo',
  redo: 'Redo',
  searchInPdf: 'Search',
  searchPlaceholder: 'Search text inside PDF...',
  prevMatch: 'Prev',
  nextMatch: 'Next',
  noMatches: 'No matches',
  matchesFound: 'matches',
  paperThemeLabel: 'Paper',
  paperDefault: 'White',
  paperSepia: 'Sepia',
  paperNight: 'Night',
  nightPaper: 'Night Paper',
  singlePageMode: 'Single Page',
  scrollMode: 'Scroll All',
  goToPageLabel: 'Page',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fitWidth: 'Fit',
  modeRead: 'Read',
  modeEditText: 'Edit Text',
  modeDraw: 'Draw',
  modeSign: 'Sign',
  modeAnnotate: 'Annotate',
  modePages: 'Pages',

  watermarkButton: 'Watermark',
  watermarkTitle: 'Document Watermark',
  watermarkTextLabel: 'Watermark Text',
  watermarkPlaceholder: 'e.g. CONFIDENTIAL or DRAFT',
  watermarkOpacityLabel: 'Opacity',
  watermarkSizeLabel: 'Font Size',
  applyWatermark: 'Apply Watermark',
  removeWatermark: 'Remove',
  propertiesButton: 'Properties',
  propertiesTitle: 'PDF Properties & Metadata',
  docTitleLabel: 'Document Title',
  docAuthorLabel: 'Author',
  docSubjectLabel: 'Subject',
  docKeywordsLabel: 'Keywords (comma separated)',
  saveProperties: 'Update Metadata',
  propertiesSavedNotice: 'Document metadata queued — tap Save to embed',

  editTextHint:
    'Drag any text freely, tap to select, double-tap to edit inline, or use Find & Replace.',
  addNewText: 'Add Text',
  tapPageToAddText: 'Tap Page',
  findReplaceBtn: 'Find & Replace',
  findTextLabel: 'Find text',
  replaceWithLabel: 'Replace with',
  matchCaseLabel: 'Match case',
  replaceAllBtn: 'Replace All',
  replacedCountNotice: 'Replaced occurrences:',
  snapToGridLabel: 'Snap Grid',
  centerHorizLabel: 'Center',
  editTextElement: 'Advanced Text Style',
  editInline: 'Edit',
  textStyleMore: 'Style',
  textContent: 'Text Content',
  fontSize: 'Size (pt)',
  fontFamily: 'Font',
  fontOriginal: 'Match PDF Font',
  fontSans: 'Arial / Helvetica',
  fontSerif: 'Times New Roman',
  fontMono: 'Courier New',
  fontCalibri: 'Calibri (Carlito)',
  fontCambria: 'Cambria (Caladea)',
  fontGeorgia: 'Georgia (Gelasio)',
  fontGaramond: 'EB Garamond',
  fontPalatino: 'Palatino (Crimson)',
  fontTrebuchet: 'Trebuchet (PT Sans)',
  fontVerdana: 'Verdana (Noto Sans)',
  fontTahoma: 'Tahoma (Ubuntu)',
  fontRoboto: 'Roboto',
  fontOpenSans: 'Open Sans',
  fontLato: 'Lato',
  fontMontserrat: 'Montserrat',
  fontMerriweather: 'Merriweather',
  fontPoppins: 'Poppins',
  fontPlusJakarta: 'Plus Jakarta Sans',
  fontNotoSerif: 'Noto Serif',
  fontArabic: 'Noto Sans Arabic (کوردی)',
  fontAmiri: 'Amiri Serif (کوردی)',
  pdfFontsGroupLabel: 'Fonts Detected in PDF',
  textColor: 'Color',
  backgroundFill: 'Box Fill',
  bgTransparent: 'None',
  bgWhite: 'White',
  bgHighlight: 'Yellow',
  opacityLabel: 'Opacity',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  alignLeft: 'Align Left',
  alignCenter: 'Align Center',
  alignRight: 'Align Right',
  duplicateText: 'Duplicate',
  applyEdit: 'Apply',
  resetEdit: 'Revert',
  deleteTextBlock: 'Remove',
  editableBlocksCount: 'editable text elements',

  signDocumentTitle: 'Secure Digital Signature',
  drawSignature: 'Draw',
  typeSignature: 'Type',
  uploadSignature: 'Image',
  savedSignatures: 'Saved',
  chooseSignatureImage: 'Choose PNG/JPG Signature Image',
  signerName: 'Signer Full Name',
  signerNamePlaceholder: 'e.g. Azad Mohammed',
  signerRoleLabel: 'Signer Title / Role (optional)',
  signerRolePlaceholder: 'e.g. Managing Director',
  signatureSizeLabel: 'Signature Size',
  addDateStampBtn: 'Date Stamp',
  inkColor: 'Ink Color',
  penThickness: 'Pen Width',
  clearCanvas: 'Clear',
  includeSecuritySeal: 'Embed SHA-256 verification stamp & timestamp',
  saveSignatureForReuse: 'Save signature for future documents',
  placeSignature: 'Place Signature on Page',
  tapPageToPlaceSignature:
    'Tap anywhere on the PDF page to stamp your signature (drag placed signatures to adjust)',
  securityPinRequired: 'Enter Signing PIN to Unlock',
  unlockAndSign: 'Unlock',
  wrongPin: 'Incorrect 4-digit PIN',
  signatureAppliedNotice: 'Signature placed with local verification metadata',
  documentHashLabel: 'SHA-256 Digest',
  deleteSavedSignature: 'Delete saved signature',

  toolHighlight: 'Highlight',
  toolPen: 'Freehand',
  toolRect: 'Rectangle',
  toolCircle: 'Circle',
  toolLine: 'Line',
  toolArrow: 'Arrow',
  toolDoubleArrow: 'Double Arrow',
  toolCheckmark: 'Check',
  toolStamp: 'Stamp',
  toolInsertImage: 'Insert Image',
  toolWhiteout: 'Eraser',
  toolNote: 'Note',
  dashedStrokeLabel: 'Dashed',
  stampApproved: 'APPROVED',
  stampConfidential: 'CONFIDENTIAL',
  stampDraft: 'DRAFT',
  stampReviewed: 'REVIEWED',
  stampCustomPlaceholder: 'Custom stamp text...',
  tapToStampHint: 'Tap anywhere on page to place',
  notePrompt: 'Enter sticky note text:',
  strokeSize: 'Stroke',
  clearDrawings: 'Clear Drawings',
  drawHint: 'Drag directly on any PDF page to draw freehand, arrows, or shapes.',

  organizePagesTitle: 'Organize & Delete Pages',
  moveUp: 'Move Up',
  moveDown: 'Move Down',
  rotate90: 'Rotate Right 90°',
  rotateLeft90: 'Rotate Left 90°',
  rotateAll90: 'Rotate All 90°',
  reverseOrderBtn: 'Reverse Order',
  duplicatePage: 'Duplicate Page',
  insertBlankPage: 'Add Page',
  templateBlank: 'Blank',
  templateLined: 'Lined',
  templateGrid: 'Grid',
  mergePdf: 'Merge PDF',
  extractPagesBtn: 'Extract Selected',
  extractedNotice: 'Extracted selected pages to a new PDF',
  deletePage: 'Delete Page',
  deletePageShort: 'Delete Page',
  cannotDeleteLastPage: 'Cannot delete the only remaining page',
};

const ku: TranslationStrings = {
  appName: 'RPDF-Editor',
  versionLabel: 'وەشانی 0.2.5',
  createdByText: 'Created by Rega Jabbar',
  aboutSection: 'دەربارە',
  navPdfFiles: 'فایلەکانی PDF',
  navCombine: 'تێکەڵکردنی PDF',
  navScan: 'سکانکردن',
  navSettings: 'ڕێکخستنەکان',
  openPdf: 'کردنەوەی PDF',
  newBlankPdf: 'PDFی نوێ',
  recentOpenedPdfs: 'دوایین فایلە PDFە کراوەکان',
  searchFilesPlaceholder: 'گەڕان لە فایلە PDFەکاندا...',
  noRecentPdfsTitle: 'هیچ فایلێکی PDFی نوێ نییە',
  noRecentPdfsDesc:
    'پەنجە بنێ بە کردنەوەی PDF لە سەرەوە بۆ خوێندنەوە، دەستکاریکردنی دەق، کێشان، یان واژۆکردنی بەڵگەنامەکان.',
  loadSamplePdf: 'کردنەوەی نموونەی PDF',
  pageLabel: 'لاپەڕە',
  pagesLabel: 'لاپەڕە',
  signedBadge: 'واژۆکراو',
  favoriteLabel: 'دڵخواز',
  deleteFile: 'سڕینەوەی فایل',
  renameFile: 'گۆڕینی ناو',
  duplicateFile: 'لەبەرگرتنەوەی فایل',
  exportFile: 'داگرتنی فایل',
  sortRecent: 'نوێترین',
  sortName: 'ناو',
  sortSize: 'قەبارە',
  sortPages: 'لاپەڕەکان',
  filterAll: 'هەمووی',
  filterSigned: 'واژۆکراو',
  filterFavorites: 'دڵخوازەکان',
  selectMode: 'هەڵبژاردن',
  cancelSelect: 'تەواو',
  deleteSelected: 'سڕینەوەی دیاریکراوەکان',
  clearAllFiles: 'سڕینەوەی هەمووی',
  confirmClearAll: 'دڵنیایت لە سڕینەوەی هەمووی؟',
  installApp: 'دامەزراندنی ئەپ',
  installIosTitle: 'دامەزراندنی RPDF-Editor',
  installIosStep1: 'پەنجە بنێ بە دوگمەی Share لە وێبگەڕەکەت.',
  installIosStep2: 'Add to Home Screen هەڵبژێرە.',
  close: 'داخستن',

  combineTitle: 'تێکەڵکردنی فایلە PDFەکان',
  combineSubtitle:
    'دوو یان زیاتر لە فایلە PDFەکان هەڵبژێرە، مەودای لاپەڕەکان دیاری بکە و تێکەڵیان بکە.',
  addFromDevice: 'زیادکردنی PDF لە ئامێر',
  addFromLibrary: 'زیادکردن لە دوایین فایلەکان',
  selectedForCombine: 'فایلە هەڵبژێردراوەکان',
  combinedFileName: 'فایلی_تێکەڵکراو',
  combineAction: 'تێکەڵکردنی PDFەکان',
  needTwoFiles: 'تکایە لانیکەم ٢ فایلی PDF هەڵبژێرە.',
  noLibraryFilesToCombine: 'هیچ فایلی پاشەکەوتکراو نییە.',
  combineMoveUp: 'بۆ سەرەوە',
  combineMoveDown: 'بۆ خوارەوە',
  combineRemove: 'لابردن',
  pageRangeLabel: 'لاپەڕەکان',
  pageRangePlaceholder: 'هەمووی (یان 1-3, 5)',
  addPageNumbers: 'دانانی ژمارەی لاپەڕە لە خوارەوە',
  normalizeA4: 'یەکسانکردنی هەموو لاپەڕەکان بۆ قەبارەی A4',
  interleavePages: 'تێکەڵکردنی لاپەڕەکان بە یەکدوای یەک',
  sortQueueAz: 'ڕیزکردن A–Z',
  clearQueue: 'پاککردنەوەی لیست',
  reverseQueueBtn: 'پێچەوانە',

  settingsTitle: 'ڕێکخستنەکان',
  appearanceSection: 'ڕووکار',
  darkMode: 'دۆخی تاریک',
  darkModeDesc: 'گۆڕین لە نێوان ڕووکاری ڕووناک و تاریک',
  colorTheme: 'ڕەنگی ڕووکار',
  colorThemeDesc: 'ڕەنگی سەرەکی بۆ دوگمە و ئامرازەکان هەڵبژێرە',
  languageSection: 'زمان',
  languageLabel: 'زمانی ئەپ',
  languageEnglish: 'ئینگلیزی (English)',
  languageKurdish: 'کوردی',
  securitySection: 'پاراستنی واژۆ',
  requirePinToSign: 'داواکردنی کۆدی نهێنی بۆ واژۆ',
  requirePinDesc: 'پاراستنی واژۆ پاشەکەوتکراوەکان بە کۆدی ٤ ژمارەیی',
  setPin: 'دانانی کۆدی ٤ ژمارەیی',
  changePin: 'گۆڕینی کۆدی نهێنی',
  enterPinPrompt: 'کۆدێکی ٤ ژمارەیی بنووسە',
  pinMismatch: 'کۆدەکە دەبێت ٤ ژمارە بێت',
  pinSaved: 'کۆدی واژۆکردن بە سەرکەوتوویی پاشەکەوتکرا',
  defaultSignerName: 'ناوی بنەڕەتی واژۆکار',
  defaultSignerNamePlaceholder: 'پڕکردنەوەی خۆکار لە کاتی واژۆکردن',
  storageSection: 'بیرگەی ناوخۆیی',
  clearSavedSignatures: 'سڕینەوەی واژۆ پاشەکەوتکراوەکان',
  clearAllRecentPdfs: 'سڕینەوەی هەموو PDFە دوایینەکان',
  clearedRecentPdfs: 'هەموو فایلە PDFە دوایینەکان بەتەواوی سڕانەوە',
  restoreSampleDoc: 'زیادکردنی نموونەی PDF',
  themeIndigo: 'نیلی',
  themeEmerald: 'زومڕوتی',
  themeCrimson: 'سوور',
  themeAmber: 'زەردی گەرم',
  themePlum: 'مۆر',

  scanTitle: 'سکانەری 4K A4',
  cameraUnavailableTitle: 'کامێرای ڕاستەوخۆ بەردەست نییە',
  cameraUnavailableDesc:
    'کامێرای مۆبایل 4K بەکاربهێنە یان وێنە لە ئامێرەکەتەوە بهێنە بۆ دروستکردنی PDFی A4 بە کوالیتی 4K.',
  capturePage: 'وێنەگرتن 4K',
  nativeCameraBtn: 'کامێرای مۆبایل',
  switchCamera: 'گۆڕین',
  importPhoto: 'هێنانی وێنە',
  useSampleScan: 'نموونەی سکان',
  scannedPagesCount: 'لاپەڕە سکانکراوەکان',
  filterOriginal: 'ڕەسەن 4K',
  filterDocumentBw: 'ڕەش و سپی ڕوون',
  filterMagicColor: 'ڕەنگی جادوویی',
  filterWhiteboard: 'تەختەی سپی',
  filterGrayscale: 'خۆڵەمێشی',
  brightnessLabel: 'ڕووناکی',
  contrastLabel: 'کۆنتراست',
  sharpnessLabel: 'تیژی',
  trimEdgesLabel: 'بڕینی قەراغەکان',
  paperSizeLabel: 'قەبارەی کاغەز',
  paperAuto: 'خۆکار',
  paperA4: 'A4',
  paperLetter: 'Letter',
  paperLegal: 'Legal',
  scanQualityLabel: 'وردبینی',
  scanQuality4k: '4K Ultra HD',
  scanQualityHd: 'HD 2480px',
  scanQualityStandard: 'ئاسایی',
  flashToggle: 'فلاش',
  gridGuideBtn: 'تۆڕی A4',
  steadyTimerBtn: '٢ چرکە',
  cameraZoomLabel: 'زوم',
  autoCropToggle: 'پشکنینی گۆشە',
  tapToFocusHint: 'پەنجە بنێ بۆ فۆکەس',
  cropCornersBtn: 'بڕینی گۆشەکان',
  cropModalTitle: 'دەستکاریکردنی گۆشەکان (A4 4K)',
  autoDetectBtn: 'دۆزینەوەی خۆکار',
  fullFrameBtn: 'هەموو وێنەکە',
  applyCropBtn: 'جێبەجێکردن 4K A4',
  compareOriginalBtn: 'بینینی ڕەسەن',
  moveLeft: 'بۆ پێشەوە',
  moveRight: 'بۆ دواوە',
  rotatePage: 'سوڕاندن',
  removePage: 'لابردن',
  saveAsPdf: 'پاشەکەوتکردنی A4 PDF',
  scanDocumentName: 'بەڵگەنامەی_A4_4K',
  clearAllScans: 'سڕینەوەی هەمووی',

  back: 'گەڕانەوە',
  save: 'پاشەکەوتکردن',
  saveAs: 'پاشەکەوت وەک',
  saveAsTitle: 'پاشەکەوتکردنی PDF وەک',
  newFileName: 'ناوی فایلی نوێ',
  saveToLibraryCopy: 'پاشەکەوتکردن وەک کۆپیەکی نوێ لە دوایین فایلەکان',
  downloadToDevice: 'داگرتنی فایلی PDF بۆ ئامێر',
  includePageNumbers: 'دانانی ژمارەی لاپەڕە لە خوارەوە (1 / N)',
  saveAsConfirm: 'پاشەکەوتکردنی کۆپی',
  savedAsNotice: 'کۆپیەکی نوێی PDF پاشەکەوتکرا',
  exportPdf: 'داگرتنی PDF',
  exportPng: 'وێنەی PNG',
  sharePdf: 'هاوبەشکردن',
  savedNotice: 'لە بیرگەی ناوخۆیی پاشەکەوتکرا بە مۆری SHA-256',
  saveFailedNotice: 'پاشەکەوتکردنی گۆڕانکارییەکان سەرکەوتوو نەبوو.',
  pngExportedNotice: 'لاپەڕەی ئێستا وەک وێنەی PNG داگیرا',
  undo: 'گەڕانەوە',
  redo: 'پێشەوە',
  searchInPdf: 'گەڕان',
  searchPlaceholder: 'گەڕان بۆ دەق لە ناو PDF...',
  prevMatch: 'پێشوو',
  nextMatch: 'دواتر',
  noMatches: 'هیچ نەدۆزرایەوە',
  matchesFound: 'ئەنجام',
  paperThemeLabel: 'کاغەز',
  paperDefault: 'سپی',
  paperSepia: 'سێپیا',
  paperNight: 'شەو',
  nightPaper: 'کاغەزی شەو',
  singlePageMode: 'تاک لاپەڕە',
  scrollMode: 'هەموو لاپەڕەکان',
  goToPageLabel: 'لاپەڕە',
  zoomIn: 'گەورەکردن',
  zoomOut: 'بچووککردنەوە',
  fitWidth: 'گونجاندن',
  modeRead: 'خوێندنەوە',
  modeEditText: 'دەستکاری دەق',
  modeDraw: 'کێشان',
  modeSign: 'واژۆکردن',
  modeAnnotate: 'تێبینی',
  modePages: 'لاپەڕەکان',

  watermarkButton: 'نیشانەی ئاوی',
  watermarkTitle: 'نیشانەی ئاوی بەڵگەنامە',
  watermarkTextLabel: 'دەقی نیشانەی ئاوی',
  watermarkPlaceholder: 'نموونە: نهێنی یان ڕەشنووس',
  watermarkOpacityLabel: 'ڕوونی',
  watermarkSizeLabel: 'قەبارەی فۆنت',
  applyWatermark: 'جێبەجێکردن',
  removeWatermark: 'لابردن',
  propertiesButton: 'زانیاری',
  propertiesTitle: 'تایبەتمەندییەکانی PDF',
  docTitleLabel: 'ناونیشانی بەڵگەنامە',
  docAuthorLabel: 'نووسەر',
  docSubjectLabel: 'بابەت',
  docKeywordsLabel: 'کلیلەوشەکان (بە کۆما جیاکراوە)',
  saveProperties: 'نوێکردنەوەی زانیاری',
  propertiesSavedNotice: 'زانیاری بەڵگەنامە ئامادەکرا — Save دابگرە بۆ جێگیرکردن',

  editTextHint:
    'هەر دەقێک ڕابکێشە بۆ گواستنەوەی، پەنجەی لێبدە بۆ هەڵبژاردن، یان گەڕان و گۆڕین بەکاربهێنە.',
  addNewText: 'زیادکردنی دەق',
  tapPageToAddText: 'پەنجە لە لاپەڕە',
  findReplaceBtn: 'گەڕان و گۆڕین',
  findTextLabel: 'دۆزینەوەی دەق',
  replaceWithLabel: 'گۆڕین بۆ',
  matchCaseLabel: 'پیتی گەورە/بچووک',
  replaceAllBtn: 'گۆڕینی هەمووی',
  replacedCountNotice: 'دانە گۆڕدرا:',
  snapToGridLabel: 'ڕیزکردنی تۆڕ',
  centerHorizLabel: 'ناوەڕاست',
  editTextElement: 'ڕێکخستنی پێشکەوتووی دەق',
  editInline: 'دەستکاری',
  textStyleMore: 'شێواز',
  textContent: 'ناوەڕۆکی دەق',
  fontSize: 'قەبارە',
  fontFamily: 'جۆری فۆنت',
  fontOriginal: 'فۆنتی ڕەسەنی PDF',
  fontSans: 'Arial / Helvetica',
  fontSerif: 'Times New Roman',
  fontMono: 'Courier New',
  fontCalibri: 'Calibri (Carlito)',
  fontCambria: 'Cambria (Caladea)',
  fontGeorgia: 'Georgia (Gelasio)',
  fontGaramond: 'EB Garamond',
  fontPalatino: 'Palatino (Crimson)',
  fontTrebuchet: 'Trebuchet (PT Sans)',
  fontVerdana: 'Verdana (Noto Sans)',
  fontTahoma: 'Tahoma (Ubuntu)',
  fontRoboto: 'Roboto',
  fontOpenSans: 'Open Sans',
  fontLato: 'Lato',
  fontMontserrat: 'Montserrat',
  fontMerriweather: 'Merriweather',
  fontPoppins: 'Poppins',
  fontPlusJakarta: 'Plus Jakarta Sans',
  fontNotoSerif: 'Noto Serif',
  fontArabic: 'Noto Sans Arabic (کوردی)',
  fontAmiri: 'Amiri Serif (کوردی)',
  pdfFontsGroupLabel: 'فۆنتەکانی ناو PDF',
  textColor: 'ڕەنگ',
  backgroundFill: 'پاشبنەما',
  bgTransparent: 'بێ ڕەنگ',
  bgWhite: 'سپی',
  bgHighlight: 'زەرد',
  opacityLabel: 'ڕوونی',
  bold: 'تۆخ',
  italic: 'لار',
  underline: 'ژێرهێڵ',
  alignLeft: 'لای چەپ',
  alignCenter: 'ناوەڕاست',
  alignRight: 'لای ڕاست',
  duplicateText: 'لەبەرگرتنەوە',
  applyEdit: 'جێبەجێکردن',
  resetEdit: 'گەڕاندنەوە',
  deleteTextBlock: 'سڕینەوە',
  editableBlocksCount: 'دەقی دەستکاریکراو',

  signDocumentTitle: 'واژۆی دیجیتاڵی پارێزراو',
  drawSignature: 'کێشان',
  typeSignature: 'نووسین',
  uploadSignature: 'وێنە',
  savedSignatures: 'پاشەکەوتکراو',
  chooseSignatureImage: 'وێنەی واژۆ هەڵبژێرە (PNG/JPG)',
  signerName: 'ناوی تەواوی واژۆکار',
  signerNamePlaceholder: 'نموونە: ئازاد محەمەد',
  signerRoleLabel: 'پلە یان ناونیشان (ئارەزوومەندانە)',
  signerRolePlaceholder: 'نموونە: بەڕێوەبەری گشتی',
  signatureSizeLabel: 'قەبارەی واژۆ',
  addDateStampBtn: 'مۆری بەروار',
  inkColor: 'ڕەنگی مەرەکەب',
  penThickness: 'ئەستووری قەڵەم',
  clearCanvas: 'سڕینەوە',
  includeSecuritySeal: 'دانانی مۆری دڵنیایی SHA-256 و کات',
  saveSignatureForReuse: 'پاشەکەوتکردنی واژۆ بۆ جاری داهاتوو',
  placeSignature: 'دانانی واژۆ لەسەر لاپەڕە',
  tapPageToPlaceSignature:
    'پەنجە بنێ بە هەر شوێنێکی لاپەڕەکەدا بۆ دانانی واژۆ (دەتوانیت ڕایبکێشیت)',
  securityPinRequired: 'کۆدی واژۆ بنووسە بۆ کردنەوە',
  unlockAndSign: 'کردنەوە',
  wrongPin: 'کۆدی ٤ ژمارەیی هەڵەیە',
  signatureAppliedNotice: 'واژۆ بە مۆری دڵنیایی ناوخۆییەوە دانرا',
  documentHashLabel: 'پەنجەمۆری SHA-256',
  deleteSavedSignature: 'سڕینەوەی واژۆی پاشەکەوتکراو',

  toolHighlight: 'دیاریکردن',
  toolPen: 'قەڵەمی ئازاد',
  toolRect: 'چوارگۆشە',
  toolCircle: 'بازنە',
  toolLine: 'هێڵ',
  toolArrow: 'تیر',
  toolDoubleArrow: 'دوو تیر',
  toolCheckmark: 'نیشانەی ڕاست',
  toolStamp: 'مۆر',
  toolInsertImage: 'دانانی وێنە',
  toolWhiteout: 'سڕینەوە',
  toolNote: 'تێبینی',
  dashedStrokeLabel: 'هێڵی پچڕپچڕ',
  stampApproved: 'APPROVED',
  stampConfidential: 'CONFIDENTIAL',
  stampDraft: 'DRAFT',
  stampReviewed: 'REVIEWED',
  stampCustomPlaceholder: 'دەقی مۆری تایبەت...',
  tapToStampHint: 'پەنجە لە لاپەڕەکە بدە بۆ دانان',
  notePrompt: 'دەقی تێبینی بنووسە:',
  strokeSize: 'ئەستووری',
  clearDrawings: 'سڕینەوەی کێشانەکان',
  drawHint: 'پەنجە بهێنە بەسەر لاپەڕەکەدا بۆ کێشانی ئازاد، تیر، یان شێوەکان.',

  organizePagesTitle: 'ڕێکخستن و سڕینەوەی لاپەڕەکان',
  moveUp: 'بۆ سەرەوە',
  moveDown: 'بۆ خوارەوە',
  rotate90: 'سوڕاندن بۆ ڕاست ٩٠°',
  rotateLeft90: 'سوڕاندن بۆ چەپ ٩٠°',
  rotateAll90: 'سوڕاندنی هەمووی ٩٠°',
  reverseOrderBtn: 'پێچەوانەکردنی ڕیزبەندی',
  duplicatePage: 'لەبەرگرتنەوەی لاپەڕە',
  insertBlankPage: 'لاپەڕەی نوێ',
  templateBlank: 'بەتاڵ',
  templateLined: 'هێڵدار',
  templateGrid: 'تۆڕ',
  mergePdf: 'تێکەڵکردنی PDF',
  extractPagesBtn: 'جیاکردنەوەی دیاریکراو',
  extractedNotice: 'لاپەڕە دیاریکراوەکان جیاکرانەوە بۆ PDFیەکی نوێ',
  deletePage: 'سڕینەوەی لاپەڕە',
  deletePageShort: 'سڕینەوەی لاپەڕە',
  cannotDeleteLastPage: 'ناتوانرێت تاکە لاپەڕەی ماوە بسڕدرێتەوە',
};

export function getTranslations(lang: LanguageCode): TranslationStrings {
  return lang === 'ku' ? ku : en;
}

export function isRtlLanguage(lang: LanguageCode): boolean {
  return lang === 'ku';
}
