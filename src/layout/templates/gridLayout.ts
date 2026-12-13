import { calculateLayout } from '../calculateLayout';
import type { Layout } from './layoutTemplate';

export const gridLayout: Layout = (photos, pageWidth, pageHeight, { columns, gap }) =>
  calculateLayout(photos, pageWidth, pageHeight, columns, gap);
