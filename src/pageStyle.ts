export type PageStyle = { background: string; paperTexture: boolean; roundedCorners: boolean };
export type PaperColor = { name: string; value: string };

export const DEFAULT_PAGE_STYLE: PageStyle = {
  background: '#fdfbf6',
  paperTexture: true,
  roundedCorners: false,
};

export const LIGHT_PAPERS: PaperColor[] = [
  { name: 'Cream', value: '#fdfbf6' },
  { name: 'White', value: '#ffffff' },
  { name: 'Sand', value: '#f3e9d8' },
  { name: 'Sage', value: '#e5ebe1' },
  { name: 'Sky', value: '#e6edf5' },
  { name: 'Blush', value: '#f6e7e4' },
];

export const DARK_PAPERS: PaperColor[] = [
  { name: 'Charcoal', value: '#2b2b2e' },
  { name: 'Navy', value: '#1f2a44' },
  { name: 'Deep green', value: '#1e3a2f' },
  { name: 'Plum', value: '#3b2440' },
];
