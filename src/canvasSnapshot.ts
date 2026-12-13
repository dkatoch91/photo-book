export function paint(target: HTMLCanvasElement, source: HTMLCanvasElement): void {
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d')?.drawImage(source, 0, 0);
}

// Copies pixels canvas-to-canvas: toDataURL would throw, because the cross-origin photos taint the page canvas.
export function copyCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement('canvas');
  paint(copy, source);
  return copy;
}
