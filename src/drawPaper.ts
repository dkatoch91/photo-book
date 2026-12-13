import type { PageStyle } from './pageStyle';

const TEXTURE_SIZE = 160;
const SPECKLE_COUNT = 1600;
const FIBER_COUNT = 40;
const TEXTURE_SEED = 7;

let textureTile: HTMLCanvasElement | null = null;

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawTexture(context: CanvasRenderingContext2D): void {
  const random = seededRandom(TEXTURE_SEED);
  for (let i = 0; i < SPECKLE_COUNT; i++) {
    const isDark = random() < 0.5;
    context.fillStyle = isDark
      ? `rgba(90, 70, 40, ${0.025 + random() * 0.04})`
      : `rgba(255, 255, 255, ${0.05 + random() * 0.08})`;
    context.fillRect(random() * TEXTURE_SIZE, random() * TEXTURE_SIZE, 1, 1);
  }
  context.strokeStyle = 'rgba(90, 70, 40, 0.035)';
  context.lineWidth = 0.6;
  for (let i = 0; i < FIBER_COUNT; i++) {
    const x = random() * TEXTURE_SIZE;
    const y = random() * TEXTURE_SIZE;
    const angle = random() * Math.PI;
    const length = 4 + random() * 8;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    context.stroke();
  }
}

function paperTextureTile(): HTMLCanvasElement {
  if (textureTile === null) {
    textureTile = document.createElement('canvas');
    textureTile.width = TEXTURE_SIZE;
    textureTile.height = TEXTURE_SIZE;
    const context = textureTile.getContext('2d');
    if (context) {
      drawTexture(context);
    }
  }
  return textureTile;
}

function drawShading(context: CanvasRenderingContext2D, width: number, height: number): void {
  const shading = context.createLinearGradient(0, 0, width, height);
  shading.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  shading.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  shading.addColorStop(1, 'rgba(60, 45, 20, 0.05)');
  context.fillStyle = shading;
  context.fillRect(0, 0, width, height);
}

export function drawPaper(context: CanvasRenderingContext2D, width: number, height: number, style: PageStyle): void {
  context.fillStyle = style.background;
  context.fillRect(0, 0, width, height);
  if (!style.paperTexture) {
    return;
  }
  drawShading(context, width, height);
  const texture = context.createPattern(paperTextureTile(), 'repeat');
  if (texture) {
    context.fillStyle = texture;
    context.fillRect(0, 0, width, height);
  }
}
