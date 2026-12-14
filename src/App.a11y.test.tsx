// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import type { AxeResults, Result } from 'axe-core';
import App from './App';
import type { BookPhoto } from './photos/bookPhotos';

const PHOTO_COUNT = 10;
const CAPTION = 'A quiet harbour at dawn, boats resting on still water';
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

vi.mock('./photos/usePexelsPhotos', () => ({
  usePexelsPhotos: () => ({
    photos: Array.from(
      { length: PHOTO_COUNT },
      (_, index): BookPhoto => ({
        id: String(1000 + index),
        url: `https://example.test/${index}.jpg`,
        status: 'loaded',
        image: new Image(),
        naturalWidth: 1200,
        naturalHeight: 800,
      }),
    ),
    retryPhoto: () => {},
  }),
}));

function captionServer(body: object, status = 200): typeof fetch {
  return () => Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function stubBrowserApis(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
}

async function renderApp(): Promise<void> {
  render(<App />);
  await act(() => Promise.resolve());
}

async function auditPage(): Promise<AxeResults> {
  return axe.run(document.body, { runOnly: { type: 'tag', values: WCAG_AA_TAGS } });
}

function describeViolations(violations: Result[]): string[] {
  return violations.map(
    ({ id, impact, tags, nodes }) =>
      `${id} (${impact}; ${tags.filter((tag) => tag.startsWith('wcag')).join(', ')}): ${nodes.length} node(s), e.g. ${nodes[0]?.html}`,
  );
}

describe('accessibility (axe-core, WCAG 2.2 AA)', () => {
  beforeEach(stubBrowserApis);

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('has no violations on the book with captions loaded', async () => {
    vi.stubGlobal('fetch', captionServer({ caption: CAPTION }));
    await renderApp();

    expect(describeViolations((await auditPage()).violations)).toEqual([]);
  });

  it('has no violations while the caption server is down', async () => {
    vi.stubGlobal('fetch', captionServer({}, 502));
    await renderApp();

    expect(screen.getByText(/Captions are unavailable/)).toBeTruthy();
    expect(describeViolations((await auditPage()).violations)).toEqual([]);
  });

  it('has no violations with a photo enlarged', async () => {
    vi.stubGlobal('fetch', captionServer({ caption: CAPTION }));
    await renderApp();

    act(() => screen.getAllByRole('button', { name: /^Open photo/ })[0].click());

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(describeViolations((await auditPage()).violations)).toEqual([]);
  });
});
