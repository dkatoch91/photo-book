import type { Layout } from './layoutTemplate';
import { gridLayout } from './gridLayout';
import { heroLayout } from './heroLayout';
import { mosaicLayout } from './mosaicLayout';
import { singleLayout } from './singleLayout';

export const LAYOUT_TEMPLATES = {
  grid: gridLayout,
  hero: heroLayout,
  mosaic: mosaicLayout,
  single: singleLayout,
} satisfies Record<string, Layout>;

export type TemplateName = keyof typeof LAYOUT_TEMPLATES;

export function isTemplateName(value: unknown): value is TemplateName {
  return typeof value === 'string' && Object.hasOwn(LAYOUT_TEMPLATES, value);
}

export const TEMPLATE_NAMES: TemplateName[] = Object.keys(LAYOUT_TEMPLATES).filter(isTemplateName);
