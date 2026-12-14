import type {TextFontFamily} from '../types/pdf';

export interface FontVariantUrls {
  regular: string;
  bold?: string;
  italic?: string;
  boldItalic?: string;
}

export interface BundledFontDef {
  id: Exclude<TextFontFamily, 'original'>;
  cssFamily: string;
  displayLabel: string;
  urls: FontVariantUrls;
  isRtl?: boolean;
}

export const BUNDLED_FONT_CATALOG: BundledFontDef[] = [
  {
    id: 'sans',
    cssFamily: '"Liberation Sans", Arial, Helvetica',
    displayLabel: 'Arial / Helvetica',
    urls: {
      regular: '/fonts/LiberationSans-Regular.ttf',
      bold: '/fonts/LiberationSans-Bold.ttf',
      italic: '/fonts/LiberationSans-Italic.ttf',
      boldItalic: '/fonts/LiberationSans-BoldItalic.ttf',
    },
  },
  {
    id: 'serif',
    cssFamily: '"Tinos", "Times New Roman", Times',
    displayLabel: 'Times New Roman',
    urls: {
      regular: '/fonts/Tinos-Regular.ttf',
      bold: '/fonts/Tinos-Bold.ttf',
      italic: '/fonts/Tinos-Italic.ttf',
      boldItalic: '/fonts/Tinos-BoldItalic.ttf',
    },
  },
  {
    id: 'mono',
    cssFamily: '"Cousine", "Courier New", Courier',
    displayLabel: 'Courier New',
    urls: {
      regular: '/fonts/Cousine-Regular.ttf',
      bold: '/fonts/Cousine-Bold.ttf',
      italic: '/fonts/Cousine-Italic.ttf',
    },
  },
  {
    id: 'calibri',
    cssFamily: '"Carlito", Calibri',
    displayLabel: 'Calibri',
    urls: {
      regular: '/fonts/Carlito-Regular.ttf',
      bold: '/fonts/Carlito-Bold.ttf',
      italic: '/fonts/Carlito-Italic.ttf',
    },
  },
  {
    id: 'cambria',
    cssFamily: '"Caladea", Cambria',
    displayLabel: 'Cambria',
    urls: {
      regular: '/fonts/Caladea-Regular.ttf',
      bold: '/fonts/Caladea-Bold.ttf',
      italic: '/fonts/Caladea-Italic.ttf',
    },
  },
  {
    id: 'georgia',
    cssFamily: '"Gelasio", Georgia',
    displayLabel: 'Georgia',
    urls: {
      regular: '/fonts/Gelasio-Regular.ttf',
    },
  },
  {
    id: 'garamond',
    cssFamily: '"EB Garamond", Garamond',
    displayLabel: 'EB Garamond',
    urls: {
      regular: '/fonts/EBGaramond-Regular.ttf',
    },
  },
  {
    id: 'palatino',
    cssFamily: '"Crimson Pro", "Palatino Linotype", "Book Antiqua", Palatino',
    displayLabel: 'Palatino / Crimson',
    urls: {
      regular: '/fonts/CrimsonPro-Regular.ttf',
    },
  },
  {
    id: 'trebuchet',
    cssFamily: '"PT Sans", "Trebuchet MS"',
    displayLabel: 'Trebuchet / PT Sans',
    urls: {
      regular: '/fonts/PTSans-Regular.ttf',
      bold: '/fonts/PTSans-Bold.ttf',
      italic: '/fonts/PTSans-Italic.ttf',
    },
  },
  {
    id: 'verdana',
    cssFamily: '"Noto Sans", Verdana, Geneva',
    displayLabel: 'Verdana / Noto Sans',
    urls: {
      regular: '/fonts/NotoSans-Regular.ttf',
      bold: '/fonts/NotoSans-Bold.ttf',
      italic: '/fonts/NotoSans-Italic.ttf',
    },
  },
  {
    id: 'tahoma',
    cssFamily: '"Ubuntu", Tahoma, Geneva',
    displayLabel: 'Tahoma / Ubuntu',
    urls: {
      regular: '/fonts/Ubuntu-Regular.ttf',
      bold: '/fonts/Ubuntu-Bold.ttf',
      italic: '/fonts/Ubuntu-Italic.ttf',
    },
  },
  {
    id: 'roboto',
    cssFamily: '"Roboto"',
    displayLabel: 'Roboto',
    urls: {
      regular: '/fonts/Roboto-Regular.ttf',
      bold: '/fonts/Roboto-Bold.ttf',
      italic: '/fonts/Roboto-Italic.ttf',
    },
  },
  {
    id: 'opensans',
    cssFamily: '"Open Sans"',
    displayLabel: 'Open Sans',
    urls: {
      regular: '/fonts/OpenSans-Regular.ttf',
      bold: '/fonts/OpenSans-Bold.ttf',
    },
  },
  {
    id: 'lato',
    cssFamily: '"Lato"',
    displayLabel: 'Lato',
    urls: {
      regular: '/fonts/Lato-Regular.ttf',
      bold: '/fonts/Lato-Bold.ttf',
      italic: '/fonts/Lato-Italic.ttf',
    },
  },
  {
    id: 'montserrat',
    cssFamily: '"Montserrat"',
    displayLabel: 'Montserrat',
    urls: {
      regular: '/fonts/Montserrat-Regular.ttf',
      bold: '/fonts/Montserrat-Bold.ttf',
    },
  },
  {
    id: 'merriweather',
    cssFamily: '"Merriweather"',
    displayLabel: 'Merriweather',
    urls: {
      regular: '/fonts/Merriweather-Regular.ttf',
      bold: '/fonts/Merriweather-Bold.ttf',
    },
  },
  {
    id: 'poppins',
    cssFamily: '"Poppins"',
    displayLabel: 'Poppins',
    urls: {
      regular: '/fonts/Poppins-Regular.ttf',
      bold: '/fonts/Poppins-Bold.ttf',
      italic: '/fonts/Poppins-Italic.ttf',
    },
  },
  {
    id: 'plusjakarta',
    cssFamily: '"Plus Jakarta Sans"',
    displayLabel: 'Plus Jakarta Sans',
    urls: {
      regular: '/fonts/PlusJakartaSans-Regular.ttf',
      bold: '/fonts/PlusJakartaSans-Bold.ttf',
    },
  },
  {
    id: 'notoserif',
    cssFamily: '"Noto Serif"',
    displayLabel: 'Noto Serif',
    urls: {
      regular: '/fonts/NotoSerif-Regular.ttf',
      bold: '/fonts/NotoSerif-Bold.ttf',
      italic: '/fonts/NotoSerif-Italic.ttf',
    },
  },
  {
    id: 'arabic',
    cssFamily: '"Noto Sans Arabic"',
    displayLabel: 'Noto Sans Arabic (کوردی)',
    urls: {
      regular: '/fonts/NotoSansArabic-Regular.ttf',
      bold: '/fonts/NotoSansArabic-Bold.ttf',
    },
    isRtl: true,
  },
  {
    id: 'amiri',
    cssFamily: '"Amiri"',
    displayLabel: 'Amiri Serif (کوردی)',
    urls: {
      regular: '/fonts/Amiri-Regular.ttf',
      bold: '/fonts/Amiri-Bold.ttf',
    },
    isRtl: true,
  },
];

const BY_ID = new Map<TextFontFamily, BundledFontDef>(
  BUNDLED_FONT_CATALOG.map((f) => [f.id, f]),
);

export function getBundledFontDef(
  family?: TextFontFamily,
): BundledFontDef | undefined {
  if (!family || family === 'original') return undefined;
  return BY_ID.get(family);
}

export function classifyFontNameToFamily(
  rawName: string,
  fallbackCssFamily?: string,
): Exclude<TextFontFamily, 'original'> {
  const lower = (rawName || '').toLowerCase();
  if (/amiri/.test(lower)) return 'amiri';
  if (/arabic|naskh|kufi|scheherazade|rabat|tahoma.*arab/.test(lower)) return 'arabic';
  if (/plus\s*jakarta/.test(lower)) return 'plusjakarta';
  if (/roboto/.test(lower)) return 'roboto';
  if (/open\s*sans/.test(lower)) return 'opensans';
  if (/lato/.test(lower)) return 'lato';
  if (/montserrat/.test(lower)) return 'montserrat';
  if (/merriweather/.test(lower)) return 'merriweather';
  if (/poppins/.test(lower)) return 'poppins';
  if (/noto\s*serif/.test(lower)) return 'notoserif';
  if (/calibri|carlito/.test(lower)) return 'calibri';
  if (/cambria|caladea/.test(lower)) return 'cambria';
  if (/georgia|gelasio/.test(lower)) return 'georgia';
  if (/garamond/.test(lower)) return 'garamond';
  if (/palatino|book\s*antiqua|crimson/.test(lower)) return 'palatino';
  if (/trebuchet|pt\s*sans/.test(lower)) return 'trebuchet';
  if (/verdana|dejavu\s*sans|noto\s*sans/.test(lower)) return 'verdana';
  if (/tahoma|ubuntu/.test(lower)) return 'tahoma';
  if (
    /courier|cousine|liberation\s*mono|consolas|monaco|menlo|inconsolata|fira\s*code|jetbrains|mono/.test(
      lower,
    ) ||
    fallbackCssFamily === 'monospace'
  ) {
    return 'mono';
  }
  if (
    /times|tinos|liberation\s*serif|baskerville|didot|bodoni|century|serif/.test(lower) ||
    fallbackCssFamily === 'serif'
  ) {
    return 'serif';
  }
  return 'sans';
}

export function resolveBundledFontUrl(params: {
  fontFamily?: TextFontFamily;
  customFontName?: string;
  fallbackFontFamily?: TextFontFamily;
  bold: boolean;
  italic: boolean;
}): string {
  const {fontFamily, customFontName, fallbackFontFamily, bold, italic} = params;
  let resolvedFamily: Exclude<TextFontFamily, 'original'> = 'sans';

  if (fontFamily && fontFamily !== 'original') {
    resolvedFamily = fontFamily;
  } else if (customFontName) {
    resolvedFamily = classifyFontNameToFamily(customFontName);
  } else if (fallbackFontFamily && fallbackFontFamily !== 'original') {
    resolvedFamily = fallbackFontFamily;
  }

  const def = BY_ID.get(resolvedFamily) ?? BY_ID.get('sans')!;
  if (bold && italic && def.urls.boldItalic) return def.urls.boldItalic;
  if (bold && def.urls.bold) return def.urls.bold;
  if (italic && def.urls.italic) return def.urls.italic;
  return def.urls.regular;
}

const fontBytesCache = new Map<string, Uint8Array>();

function isValidFontBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) return false;
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2];
  const b3 = bytes[3];
  // TTF (0x00010000), OpenType/CFF ('OTTO'), TrueType ('true'), Collection ('ttcf')
  return (
    (b0 === 0x00 && b1 === 0x01 && b2 === 0x00 && b3 === 0x00) ||
    (b0 === 0x4f && b1 === 0x54 && b2 === 0x54 && b3 === 0x4f) ||
    (b0 === 0x74 && b1 === 0x72 && b2 === 0x75 && b3 === 0x65) ||
    (b0 === 0x74 && b1 === 0x74 && b2 === 0x63 && b3 === 0x66)
  );
}

export async function loadOfflineFontBytes(url: string): Promise<Uint8Array> {
  const cached = fontBytesCache.get(url);
  if (cached) return cached;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load offline font: ${url} (${res.status})`);
  }
  const arr = new Uint8Array(await res.arrayBuffer());
  if (!isValidFontBytes(arr)) {
    throw new Error(`Invalid offline font binary: ${url}`);
  }
  fontBytesCache.set(url, arr);
  return arr;
}

let preloadedReady = false;

export async function ensureDocumentFontsReady(fontFamilies?: string[]): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    if (fontFamilies && fontFamilies.length > 0) {
      const normalized = new Set(fontFamilies.map((f) => f.toLowerCase()));
      await Promise.all(
        Array.from(document.fonts)
          .filter(
            (ff) =>
              ff.status === 'unloaded' &&
              normalized.has(ff.family.replace(/["']/g, '').toLowerCase()),
          )
          .map((ff) => ff.load().catch(() => undefined)),
      );
    }
    if (!preloadedReady) {
      await document.fonts.ready;
      preloadedReady = true;
    }
  } catch {
    // Best-effort preload; fallback CSS fonts still render cleanly
  }
}
