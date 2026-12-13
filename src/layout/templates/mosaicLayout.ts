import type { Placement } from '../calculateLayout';
import { aspectRatioOf, assertRoomForPhotos } from './layoutTemplate';
import type { Layout, TemplatePhoto } from './layoutTemplate';

type RowPlan = { rows: number[][]; heights: number[]; scale: number; coveredArea: number };

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function splitIntoRows(aspects: number[], rowCount: number): number[][] {
  const total = sum(aspects);
  const rows: number[][] = [];
  let start = 0;
  let cumulative = 0;
  for (let row = 0; row < rowCount - 1; row++) {
    const target = (total * (row + 1)) / rowCount;
    const lastAllowedEnd = aspects.length - (rowCount - row - 1);
    let end = start + 1;
    cumulative += aspects[start];
    while (end < lastAllowedEnd && Math.abs(cumulative + aspects[end] - target) < Math.abs(cumulative - target)) {
      cumulative += aspects[end];
      end++;
    }
    rows.push(Array.from({ length: end - start }, (_, i) => start + i));
    start = end;
  }
  rows.push(Array.from({ length: aspects.length - start }, (_, i) => start + i));
  return rows;
}

function rowContentWidth(contentWidth: number, gap: number, photoCount: number): number {
  return contentWidth - gap * (photoCount - 1);
}

function planRows(aspects: number[], rowCount: number, contentWidth: number, contentHeight: number, gap: number): RowPlan | null {
  const rows = splitIntoRows(aspects, rowCount);
  const widths = rows.map((row) => rowContentWidth(contentWidth, gap, row.length));
  const availableHeight = contentHeight - gap * (rowCount - 1);
  if (widths.some((width) => width <= 0) || availableHeight <= 0) {
    return null;
  }
  const heights = rows.map((row, i) => widths[i] / sum(row.map((index) => aspects[index])));
  const scale = Math.min(1, availableHeight / sum(heights));
  const coveredArea = scale * scale * sum(heights.map((height, i) => height * widths[i]));
  return { rows, heights, scale, coveredArea };
}

function bestPlan(aspects: number[], contentWidth: number, contentHeight: number, gap: number): RowPlan | null {
  let best: RowPlan | null = null;
  for (let rowCount = 1; rowCount <= aspects.length; rowCount++) {
    const plan = planRows(aspects, rowCount, contentWidth, contentHeight, gap);
    if (plan && (best === null || plan.coveredArea > best.coveredArea)) {
      best = plan;
    }
  }
  return best;
}

function placeRows<T extends TemplatePhoto>(
  photos: T[],
  aspects: number[],
  { rows, heights, scale }: RowPlan,
  contentWidth: number,
  contentHeight: number,
  gap: number,
): Placement<T>[] {
  const totalHeight = scale * sum(heights) + gap * (rows.length - 1);
  let y = gap + (contentHeight - totalHeight) / 2;
  const placements: Placement<T>[] = [];

  rows.forEach((row, rowIndex) => {
    const height = heights[rowIndex] * scale;
    const rowWidth = scale * rowContentWidth(contentWidth, gap, row.length) + gap * (row.length - 1);
    let x = gap + (contentWidth - rowWidth) / 2;
    row.forEach((index) => {
      const width = aspects[index] * height;
      placements.push({ ...photos[index], x, y, width, height });
      x += width + gap;
    });
    y += height + gap;
  });
  return placements;
}

export const mosaicLayout: Layout = (photos, pageWidth, pageHeight, { gap }) => {
  if (photos.length === 0) {
    return [];
  }
  const contentWidth = pageWidth - 2 * gap;
  const contentHeight = pageHeight - 2 * gap;
  assertRoomForPhotos(gap, contentWidth, contentHeight);
  const aspects = photos.map(aspectRatioOf);
  const plan = bestPlan(aspects, contentWidth, contentHeight, gap);
  if (plan === null) {
    throw new Error('No mosaic layout fits this page.');
  }
  return placeRows(photos, aspects, plan, contentWidth, contentHeight, gap);
};
