export type Rect = { left: number; top: number; width: number; height: number };
export type FlipTransform = { x: number; y: number; scaleX: number; scaleY: number };

function hasSize({ width, height }: Rect): boolean {
  return width > 0 && height > 0;
}

// The transform (origin top-left) that makes a box drawn at `to` appear at `from`.
export function flipTransform(from: Rect, to: Rect): FlipTransform {
  const canScale = hasSize(to);
  return {
    x: from.left - to.left,
    y: from.top - to.top,
    scaleX: canScale ? from.width / to.width : 1,
    scaleY: canScale ? from.height / to.height : 1,
  };
}

export function toCssTransform({ x, y, scaleX, scaleY }: FlipTransform): string {
  return `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`;
}
