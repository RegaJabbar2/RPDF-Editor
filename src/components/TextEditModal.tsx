import React, {useState} from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Italic,
  RotateCcw,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import type {TranslationStrings} from '../i18n/translations';
import type {TextAlign, TextEditOverlay, TextFontFamily} from '../types/pdf';

interface TextEditModalProps {
  t: TranslationStrings;
  draft: TextEditOverlay;
  detectedFonts?: string[];
  onClose: () => void;
  onApply: (updated: TextEditOverlay) => void;
  onDuplicate?: (item: TextEditOverlay) => void;
  onRevertOrDelete: (id: string) => void;
}

export const TextEditModal: React.FC<TextEditModalProps> = ({
  t,
  draft,
  detectedFonts = [],
  onClose,
  onApply,
  onDuplicate,
  onRevertOrDelete,
}) => {
  const [text, setText] = useState(draft.text);
  const [fontSizePt, setFontSizePt] = useState(draft.fontSizePt);
  const [fontFamily, setFontFamily] = useState<TextFontFamily>(draft.fontFamily ?? 'sans');
  const [customFontName, setCustomFontName] = useState(draft.customFontName ?? '');
  const [align, setAlign] = useState<TextAlign>(draft.align ?? 'left');
  const [color, setColor] = useState(draft.color);
  const [backgroundColor, setBackgroundColor] = useState(draft.backgroundColor ?? 'transparent');
  const [opacity, setOpacity] = useState(draft.opacity ?? 1);
  const [bold, setBold] = useState(draft.bold);
  const [italic, setItalic] = useState(draft.italic);
  const [underline, setUnderline] = useState(Boolean(draft.underline));
  const [xRatio, setXRatio] = useState(draft.xRatio);

  const colorChoices = ['#111827', '#1d4ed8', '#b91c1c', '#047857', '#6d28d9', '#d97706'];
  const bgChoices = [
    {id: 'transparent', label: t.bgTransparent},
    {id: '#ffffff', label: t.bgWhite},
    {id: '#fef08a', label: t.bgHighlight},
    {id: '#e2e8f0', label: 'Slate'},
  ];

  const buildPayload = (): TextEditOverlay => ({
    ...draft,
    xRatio,
    text,
    fontSizePt,
    fontFamily,
    customFontName: customFontName || undefined,
    align,
    color,
    backgroundColor,
    opacity,
    bold,
    italic,
    underline,
  });

  const selectFontValue =
    customFontName && fontFamily === 'original' && detectedFonts.includes(customFontName)
      ? `pdf:${customFontName}`
      : fontFamily;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApply(buildPayload());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t.editTextElement}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {draft.isNew ? t.addNewText : t.editTextElement}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            {t.textContent}
          </label>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>

        {/* Font Family & Alignment */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex-1 min-w-[170px]">
            <select
              value={selectFontValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val.startsWith('pdf:')) {
                  setFontFamily('original');
                  setCustomFontName(val.slice(4));
                } else {
                  setFontFamily(val as TextFontFamily);
                  setCustomFontName('');
                }
              }}
              aria-label={t.fontFamily}
              className="min-h-[38px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              {(draft.sourceFontName || draft.fallbackFontFamily) && (
                <option value="original">
                  {t.fontOriginal}
                  {draft.sourceFontName ? ` (${draft.sourceFontName})` : ''}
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
              {detectedFonts.length > 0 && (
                <optgroup label={t.pdfFontsGroupLabel}>
                  {detectedFonts.map((fn) => (
                    <option key={fn} value={`pdf:${fn}`}>
                      {fn}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 p-1">
            <button
              type="button"
              onClick={() => setAlign('left')}
              aria-label={t.alignLeft}
              aria-pressed={align === 'left'}
              className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg ${
                align === 'left'
                  ? 'accent-bg text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <AlignLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlign('center')}
              aria-label={t.alignCenter}
              aria-pressed={align === 'center'}
              className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg ${
                align === 'center'
                  ? 'accent-bg text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <AlignCenter className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlign('right')}
              aria-label={t.alignRight}
              aria-pressed={align === 'right'}
              className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg ${
                align === 'right'
                  ? 'accent-bg text-white'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <AlignRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setXRatio(Math.max(0.02, (1 - draft.widthRatio) / 2))}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <AlignHorizontalJustifyCenter className="h-3.5 w-3.5" />
            <span>{t.centerHorizLabel}</span>
          </button>
        </div>

        {/* Size & Bold/Italic/Underline */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
              {t.fontSize}
            </label>
            <input
              type="range"
              min={7}
              max={64}
              step={0.5}
              value={fontSizePt}
              onChange={(e) => setFontSizePt(Number(e.target.value))}
              aria-label={`${t.fontSize} slider`}
              className="flex-1 accent-[var(--accent-primary)]"
            />
            <input
              type="number"
              min={7}
              max={72}
              step={0.5}
              value={fontSizePt}
              onChange={(e) =>
                setFontSizePt(Math.max(7, Math.min(72, Number(e.target.value) || 12)))
              }
              aria-label={t.fontSize}
              className="min-h-[38px] w-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 text-center text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setBold(!bold)}
              aria-pressed={bold}
              aria-label={t.bold}
              className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                bold
                  ? 'accent-bg border-transparent text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setItalic(!italic)}
              aria-pressed={italic}
              aria-label={t.italic}
              className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                italic
                  ? 'accent-bg border-transparent text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Italic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setUnderline(!underline)}
              aria-pressed={underline}
              aria-label={t.underline}
              className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                underline
                  ? 'accent-bg border-transparent text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Underline className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Text Color + Custom Picker */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.textColor}
          </span>
          {colorChoices.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`${t.textColor} ${c}`}
              className={`h-7 w-7 rounded-full border-2 ${
                color === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
              }`}
              style={{backgroundColor: c}}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            aria-label={`${t.textColor} custom`}
            className="h-7 w-8 cursor-pointer rounded-md border border-slate-300 dark:border-slate-700 bg-transparent p-0"
          />
        </div>

        {/* Box Fill & Opacity */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.backgroundFill}
            </span>
            {bgChoices.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => setBackgroundColor(bg.id)}
                className={`min-h-[32px] rounded-lg border px-2 text-xs font-medium transition-colors ${
                  backgroundColor === bg.id
                    ? 'border-[var(--accent-primary)] accent-soft-bg accent-text'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.opacityLabel}
            </span>
            <input
              type="range"
              min={0.25}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              aria-label={t.opacityLabel}
              className="w-20 accent-[var(--accent-primary)]"
            />
            <span className="text-xs tabular-nums text-slate-700 dark:text-slate-300 w-9 text-end">
              {Math.round(opacity * 100)}%
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRevertOrDelete(draft.id)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              {draft.isNew ? <Trash2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
              <span>{draft.isNew ? t.deleteTextBlock : t.resetEdit}</span>
            </button>
            {onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(buildPayload())}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Copy className="h-4 w-4" />
                <span>{t.duplicateText}</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[42px] rounded-xl accent-bg px-6 py-2 text-sm font-semibold text-white"
          >
            {t.applyEdit}
          </button>
        </div>
      </form>
    </div>
  );
};
