export type PaperInk = {
  caption: string;
  shimmerBase: string;
  shimmerHighlight: string;
  retry: string;
  emptySlot: string;
  plate: string | null;
};

export const LIGHT_PAPER_INK: PaperInk = {
  caption: '#4a3f33',
  shimmerBase: '#ebe4d6',
  shimmerHighlight: '#f9f6ef',
  retry: '#a0522d',
  emptySlot: '#e4ded2',
  plate: null,
};

export const DARK_PAPER_INK: PaperInk = {
  caption: '#ece6dc',
  shimmerBase: 'rgba(255, 255, 255, 0.1)',
  shimmerHighlight: 'rgba(255, 255, 255, 0.24)',
  retry: '#f2a27a',
  emptySlot: 'rgba(255, 255, 255, 0.08)',
  plate: null,
};

const AA_TEXT = 4.5;
const AA_GRAPHIC = 3;
const LIGHT_PLATE = '#fdfbf6';
const DARK_PLATE = '#1d1b18';

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function channels(hex: string): number[] | null {
  if (!HEX_COLOR.test(hex)) {
    return null;
  }
  const digits = hex.slice(1);
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16) / 255);
}

function relativeLuminance(hex: string): number | null {
  const rgb = channels(hex);
  if (!rgb) {
    return null;
  }
  const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(first: string, second: string): number | null {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  if (a === null || b === null) {
    return null;
  }
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function readsOn(ink: PaperInk, background: string): boolean {
  return (
    (contrastRatio(ink.caption, background) ?? 0) >= AA_TEXT &&
    (contrastRatio(ink.retry, background) ?? 0) >= AA_GRAPHIC
  );
}

// On mid-tone papers neither ink reaches AA, so captions there sit on a plate in the ink's own paper colour.
export function paperInk(background: string): PaperInk {
  const withDarkInk = contrastRatio(LIGHT_PAPER_INK.caption, background);
  const withLightInk = contrastRatio(DARK_PAPER_INK.caption, background);
  if (withDarkInk === null || withLightInk === null) {
    return LIGHT_PAPER_INK;
  }
  const ink = withLightInk > withDarkInk ? DARK_PAPER_INK : LIGHT_PAPER_INK;
  if (readsOn(ink, background)) {
    return ink;
  }
  return { ...ink, plate: ink === DARK_PAPER_INK ? DARK_PLATE : LIGHT_PLATE };
}
