export type Rgba = { r: number; g: number; b: number; a: number };
export type ThemeName = 'light' | 'dark';

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;
const LIGHT_DARK = /^light-dark\((.+)\)$/i;
const VAR = /^var\(--([\w-]+)\)$/;
const ROOT_BLOCK = /:root\s*\{([^}]*)\}/;
const DECLARATION = /--([\w-]+)\s*:\s*([^;]+);/g;

function parseHex(digits: string): Rgba {
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
  const [r, g, b] = [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16));
  return { r, g, b, a: 1 };
}

export function parseColor(value: string): Rgba | null {
  const text = value.trim();
  if (text === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const hex = HEX.exec(text);
  if (hex) {
    return parseHex(hex[1]);
  }
  const rgb = RGB.exec(text);
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: rgb[4] === undefined ? 1 : Number(rgb[4]) };
  }
  return null;
}

export function flatten(top: Rgba, bottom: Rgba): Rgba {
  const blend = (over: number, under: number) => over * top.a + under * (1 - top.a);
  return { r: blend(top.r, bottom.r), g: blend(top.g, bottom.g), b: blend(top.b, bottom.b), a: 1 };
}

function relativeLuminance({ r, g, b }: Rgba): number {
  const [red, green, blue] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrast(first: Rgba, second: Rgba): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function splitTopLevelComma(text: string): [string, string] | null {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    depth += character === '(' ? 1 : character === ')' ? -1 : 0;
    if (character === ',' && depth === 0) {
      return [text.slice(0, i), text.slice(i + 1)];
    }
  }
  return null;
}

function themeSide(value: string, theme: ThemeName): string {
  const pair = LIGHT_DARK.exec(value.trim());
  const sides = pair ? splitTopLevelComma(pair[1]) : null;
  if (!sides) {
    return value;
  }
  return (theme === 'light' ? sides[0] : sides[1]).trim();
}

function rootDeclarations(css: string): Map<string, string> {
  const block = ROOT_BLOCK.exec(css)?.[1] ?? '';
  return new Map([...block.matchAll(DECLARATION)].map(([, name, value]) => [name, value.trim()]));
}

function resolveColor(name: string, declarations: Map<string, string>, theme: ThemeName, seen: Set<string>): Rgba | null {
  const value = declarations.get(name);
  if (value === undefined || seen.has(name)) {
    return null;
  }
  const side = themeSide(value, theme);
  const alias = VAR.exec(side);
  return alias ? resolveColor(alias[1], declarations, theme, new Set([...seen, name])) : parseColor(side);
}

export function readColorTokens(css: string, theme: ThemeName): Record<string, Rgba> {
  const declarations = rootDeclarations(css);
  return Object.fromEntries(
    [...declarations.keys()].flatMap((name) => {
      const colour = resolveColor(name, declarations, theme, new Set());
      return colour ? [[name, colour]] : [];
    }),
  );
}
