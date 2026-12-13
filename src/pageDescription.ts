export type PageSummary = { pageNumber: number; pageCount: number; photoCount: number; template: string };

export function describePage(page: PageSummary | null): string {
  if (page === null) {
    return 'Blank page.';
  }
  const photos = page.photoCount === 1 ? '1 photo' : `${page.photoCount} photos`;
  return `Page ${page.pageNumber} of ${page.pageCount}: ${photos} in a ${page.template} layout.`;
}

export function photoButtonLabel(index: number, count: number, caption: string | null): string {
  return caption ? `Open photo: ${caption}` : `Open photo ${index + 1} of ${count} on this page`;
}
