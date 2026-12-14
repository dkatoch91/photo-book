// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import type { AxeResults, Result } from 'axe-core';
import App from './App';
import type { BookPhoto } from './photos/bookPhotos';

const PHOTO_COUNT = 10;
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

function captionPerPhoto(): typeof fetch {
  return (_, init) => {
    const { photoId } = JSON.parse(String(init?.body)) as { photoId: string };
    return Promise.resolve(new Response(JSON.stringify({ caption: `Caption for ${photoId}` })));
  };
}

function photoButton(photoId: string): HTMLElement {
  return screen.getByRole('button', { name: `Open photo: Caption for ${photoId}` });
}

function moveButton(photoId: string, name: 'Move earlier' | 'Move later'): HTMLElement {
  const slot = photoButton(photoId).parentElement;
  if (!slot) {
    throw new Error(`Photo ${photoId} has no slot`);
  }
  return within(slot).getByRole('button', { name });
}

function photoOrderOnPage(): string[] {
  return screen
    .getAllByRole('button', { name: /^Open photo: Caption for / })
    .map((button) => button.getAttribute('aria-label')?.replace('Open photo: Caption for ', '') ?? '');
}

function liveRegion(): HTMLElement {
  const region = document.querySelector<HTMLElement>('#book-announcer');
  if (!region) {
    throw new Error('The live region is missing');
  }
  return region;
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
    vi.stubGlobal('fetch', captionPerPhoto());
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
    vi.stubGlobal('fetch', captionPerPhoto());
    await renderApp();

    act(() => screen.getAllByRole('button', { name: /^Open photo/ })[0].click());

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(describeViolations((await auditPage()).violations)).toEqual([]);
  });
});

describe('reordering without dragging', () => {
  beforeEach(() => {
    stubBrowserApis();
    vi.stubGlobal('fetch', captionPerPhoto());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('moves a photo later with its Move later button and keeps focus on that button', async () => {
    await renderApp();
    const button = moveButton('1000', 'Move later');
    button.focus();

    act(() => button.click());

    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1001', '1000', '1002', '1003']);
    expect(document.activeElement).toBe(moveButton('1000', 'Move later'));
  });

  it('moves a photo earlier with its Move earlier button', async () => {
    await renderApp();

    act(() => moveButton('1002', 'Move earlier').click());

    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1002', '1001', '1003']);
  });

  it.each([
    ['ArrowRight', ['1001', '1000', '1002', '1003']],
    ['ArrowDown', ['1001', '1000', '1002', '1003']],
  ])('moves the focused photo later with Alt+%s and keeps focus on it', async (key, order) => {
    await renderApp();
    photoButton('1000').focus();

    fireEvent.keyDown(photoButton('1000'), { key, altKey: true });

    expect(photoOrderOnPage().slice(0, 4)).toEqual(order);
    expect(document.activeElement).toBe(photoButton('1000'));
  });

  it.each(['ArrowLeft', 'ArrowUp'])('moves the focused photo earlier with Alt+%s', async (key) => {
    await renderApp();
    photoButton('1001').focus();

    fireEvent.keyDown(photoButton('1001'), { key, altKey: true });

    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1001', '1000', '1002', '1003']);
    expect(document.activeElement).toBe(photoButton('1001'));
  });

  it('does not reorder on an arrow key without Alt', async () => {
    await renderApp();
    photoButton('1001').focus();

    fireEvent.keyDown(photoButton('1001'), { key: 'ArrowLeft' });

    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1001', '1002', '1003']);
  });

  it('marks Move earlier unavailable on the first photo and keeps focus when it is pressed', async () => {
    await renderApp();
    const button = moveButton('1000', 'Move earlier');
    button.focus();

    act(() => button.click());

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBe(false);
    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1001', '1002', '1003']);
    expect(document.activeElement).toBe(button);
  });

  it('marks Move later unavailable once a photo reaches the last position, keeping focus', async () => {
    await renderApp();
    const button = moveButton('1002', 'Move later');
    button.focus();

    act(() => button.click());

    const moved = moveButton('1002', 'Move later');
    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1001', '1003', '1002']);
    expect(moved.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(moved);
  });

  it('announces the new position', async () => {
    await renderApp();

    act(() => moveButton('1000', 'Move later').click());

    expect(liveRegion().textContent?.trim()).toBe('Moved to position 2 of 4');
  });
});

describe('live region', () => {
  beforeEach(stubBrowserApis);

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is a polite status region that stays on the page while its text changes', async () => {
    let answerCaptions: () => void = () => {};
    const answered = new Promise<void>((resolve) => {
      answerCaptions = resolve;
    });
    const respond = captionPerPhoto();
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => answered.then(() => respond(input, init)));

    await renderApp();
    const region = liveRegion();
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe('Loading captions…');

    await act(async () => answerCaptions());

    expect(liveRegion()).toBe(region);
    expect(region.textContent).toBe('Captions ready');
  });

  it('announces when captions are unavailable', async () => {
    vi.stubGlobal('fetch', captionServer({}, 502));
    await renderApp();

    expect(liveRegion().textContent).toBe('Captions unavailable');
  });
});

describe('reordering in the enlarged view', () => {
  beforeEach(() => {
    stubBrowserApis();
    vi.stubGlobal('fetch', captionPerPhoto());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function enlarge(photoId: string): Promise<HTMLElement> {
    await renderApp();
    act(() => photoButton(photoId).click());
    return screen.getByRole('dialog');
  }

  it('shows the photo position on its page', async () => {
    const dialog = await enlarge('1001');

    expect(within(dialog).getByText('Position 2 of 4 on this page')).toBeTruthy();
  });

  it('moves the enlarged photo earlier, keeps it open and keeps focus on the button', async () => {
    const dialog = await enlarge('1001');
    const button = within(dialog).getByRole('button', { name: 'Move earlier' });
    button.focus();

    act(() => button.click());

    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(within(dialog).getByText('Position 1 of 4 on this page')).toBeTruthy();
    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1001', '1000', '1002', '1003']);
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('moves the enlarged photo later', async () => {
    const dialog = await enlarge('1001');

    act(() => within(dialog).getByRole('button', { name: 'Move later' }).click());

    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1002', '1001', '1003']);
  });

  it('marks Move later unavailable for the last photo on the page without disabling it', async () => {
    const dialog = await enlarge('1003');
    const button = within(dialog).getByRole('button', { name: 'Move later' });

    act(() => button.click());

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBe(false);
    expect(photoOrderOnPage().slice(0, 4)).toEqual(['1000', '1001', '1002', '1003']);
  });

  it('announces the new position inside the dialog', async () => {
    const dialog = await enlarge('1001');

    act(() => within(dialog).getByRole('button', { name: 'Move later' }).click());

    const position = within(dialog).getByText('Position 3 of 4 on this page');
    expect(position.getAttribute('aria-live')).toBe('polite');
  });
});

describe('caption tooltip', () => {
  beforeEach(() => {
    stubBrowserApis();
    vi.stubGlobal('fetch', captionPerPhoto());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function tooltip(): HTMLElement | null {
    return document.querySelector<HTMLElement>('.caption-tooltip');
  }

  function firstPageCanvas(): HTMLCanvasElement {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[role="img"]');
    if (!canvas) {
      throw new Error('No page canvas');
    }
    Object.defineProperty(canvas, 'clientWidth', { value: 400, configurable: true });
    Object.defineProperty(canvas, 'clientHeight', { value: 520, configurable: true });
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ x: 0, y: 0, width: 400, height: 520 }));
    return canvas;
  }

  function hoverFirstCaption(canvas: HTMLCanvasElement): HTMLElement {
    for (let y = 0; y < 520; y += 2) {
      fireEvent.pointerMove(canvas, { clientX: 100, clientY: y });
      const shown = tooltip();
      if (shown) {
        return shown;
      }
    }
    throw new Error('No caption found under the pointer');
  }

  it('shows the full caption when a photo gets keyboard focus', async () => {
    await renderApp();

    act(() => photoButton('1000').focus());

    expect(tooltip()?.textContent).toBe('Caption for 1000');
  });

  it('closes on Escape without moving focus, and shows again when focus comes back', async () => {
    await renderApp();
    act(() => photoButton('1000').focus());

    fireEvent.keyDown(photoButton('1000'), { key: 'Escape' });

    expect(tooltip()).toBeNull();
    expect(document.activeElement).toBe(photoButton('1000'));

    act(() => photoButton('1000').blur());
    act(() => photoButton('1000').focus());
    expect(tooltip()?.textContent).toBe('Caption for 1000');
  });

  it('closes a hovered tooltip on Escape without the pointer moving', async () => {
    await renderApp();
    hoverFirstCaption(firstPageCanvas());

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(tooltip()).toBeNull();
  });

  it('stays open while the pointer moves from the caption onto the tooltip', async () => {
    await renderApp();
    const canvas = firstPageCanvas();
    const shown = hoverFirstCaption(canvas);

    fireEvent.pointerOut(canvas, { relatedTarget: shown });
    fireEvent.pointerOver(shown, { relatedTarget: canvas });

    expect(tooltip()).toBe(shown);
  });

  it('closes once the pointer leaves the tooltip for somewhere else', async () => {
    await renderApp();
    const canvas = firstPageCanvas();
    const shown = hoverFirstCaption(canvas);
    fireEvent.pointerOut(canvas, { relatedTarget: shown });
    fireEvent.pointerOver(shown, { relatedTarget: canvas });

    fireEvent.pointerOut(shown, { relatedTarget: document.body });

    expect(tooltip()).toBeNull();
  });
});
