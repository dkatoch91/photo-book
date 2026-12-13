import type { TemplatePhoto } from './layoutTemplate';

const PORTRAIT = { naturalWidth: 1200, naturalHeight: 1800 };
const LANDSCAPE = { naturalWidth: 1200, naturalHeight: 800 };

export function mixedPhotos(count: number): TemplatePhoto[] {
  return Array.from({ length: count }, (_, i) => ({ id: String(i + 1), ...(i % 3 === 1 ? LANDSCAPE : PORTRAIT) }));
}

export function landscapePhotos(count: number): TemplatePhoto[] {
  return Array.from({ length: count }, (_, i) => ({ id: String(i + 1), ...LANDSCAPE }));
}
