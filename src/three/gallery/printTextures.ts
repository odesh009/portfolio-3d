import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { GalleryTokens } from './galleryTokens';

const POSTER_WIDTH = 1024;
const POSTER_HEIGHT = 1380;

interface CachedPosterEntry {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  room: JourneyRoom;
  total: number;
}

const posterTextureCache = new Map<string, CachedPosterEntry>();
let fontsRedrawScheduled = false;

function pseudoNoise(index: number): number {
  const n = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawPosterToCanvas(
  canvas: HTMLCanvasElement,
  room: JourneyRoom,
  total: number,
  tokens: GalleryTokens
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = POSTER_WIDTH;
  const h = POSTER_HEIGHT;
  const marginX = 96;
  const contentW = w - marginX * 2;

  // Derived warm cream paper ground
  ctx.fillStyle = tokens.posterPaper;
  ctx.fillRect(0, 0, w, h);

  // Subtle deterministic paper grain (no external images)
  for (let i = 0; i < 2400; i++) {
    const x = pseudoNoise(i * 3) * w;
    const y = pseudoNoise(i * 3 + 1) * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(11, 12, 14, 0.022)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle inner archival margin hairline
  ctx.strokeStyle = tokens.paperLine;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Top-left: chapter number in small mono
  ctx.fillStyle = tokens.copperInk;
  ctx.font = `500 24px ${tokens.monoFont}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(`NO. ${room.index}`, marginX, 114);

  // Top-right: year + place in small mono
  ctx.fillStyle = tokens.paperInk50;
  ctx.font = `500 22px ${tokens.monoFont}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${room.year}  ·  ${room.place.toUpperCase()}`, w - marginX, 114);
  ctx.textAlign = 'left';

  // Top rule + short copper accent tick
  ctx.fillStyle = tokens.paperLineStrong;
  ctx.fillRect(marginX, 144, contentW, 1.5);
  ctx.fillStyle = tokens.copper;
  ctx.fillRect(marginX, 142, 72, 4);

  // Exhibition title in site display face
  ctx.fillStyle = tokens.paperInk;
  ctx.font = `500 92px ${tokens.sansFont}`;
  const titleLines = wrapLines(ctx, room.title, contentW);
  let cursorY = 276;
  const titleLineHeight = 104;
  for (const line of titleLines) {
    ctx.fillText(line, marginX, cursorY);
    cursorY += titleLineHeight;
  }

  // Serif subtitle beneath title
  cursorY += 16;
  ctx.fillStyle = tokens.paperInk70;
  ctx.font = `italic 400 44px ${tokens.serifFont}`;
  const subtitleLines = wrapLines(ctx, room.subtitle, contentW);
  const subtitleLineHeight = 56;
  for (const line of subtitleLines) {
    ctx.fillText(line, marginX, cursorY);
    cursorY += subtitleLineHeight;
  }

  // Lower-third exhibition kicker quote with copper vertical hairline
  const kickerText = room.guide ? `“${room.guide}”` : room.subtitle;
  ctx.font = `italic 400 38px ${tokens.serifFont}`;
  const kickerLines = wrapLines(ctx, kickerText, contentW - 36);
  const kickerLineHeight = 52;
  const kickerBlockHeight = Math.max(1, kickerLines.length) * kickerLineHeight;
  const kickerStartY = 1170 - kickerBlockHeight;

  ctx.fillStyle = tokens.copper;
  ctx.fillRect(marginX, kickerStartY - 34, 4, kickerBlockHeight + 12);

  ctx.fillStyle = tokens.paperInk;
  kickerLines.forEach((line, idx) => {
    ctx.fillText(line, marginX + 32, kickerStartY + idx * kickerLineHeight);
  });

  // Footer colophon
  ctx.fillStyle = tokens.paperLine;
  ctx.fillRect(marginX, 1234, contentW, 1.5);

  ctx.fillStyle = tokens.paperInk50;
  ctx.font = `500 20px ${tokens.monoFont}`;
  ctx.textAlign = 'left';
  ctx.fillText('OM DESHMUKH  —  THE JOURNEY', marginX, 1278);

  ctx.textAlign = 'right';
  ctx.fillText(
    `${room.index} / ${String(total).padStart(2, '0')}`,
    w - marginX,
    1278
  );
  ctx.textAlign = 'left';
}

/**
 * Draws and caches a crisp 1024x1380 CanvasTexture once per chapter.
 * Never redraws per frame.
 */
export function getCachedPosterTexture(
  room: JourneyRoom,
  total: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const existing = posterTextureCache.get(room.id);
  if (existing) {
    return existing.texture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  drawPosterToCanvas(canvas, room, total, tokens);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;

  posterTextureCache.set(room.id, { canvas, texture, room, total });

  if (!fontsRedrawScheduled && typeof document !== 'undefined' && document.fonts?.ready) {
    fontsRedrawScheduled = true;
    void document.fonts.ready.then(() => {
      posterTextureCache.forEach((entry) => {
        drawPosterToCanvas(entry.canvas, entry.room, entry.total, tokens);
        entry.texture.needsUpdate = true;
      });
      onFontsRedraw?.();
    });
  }

  return texture;
}

/**
 * Generates procedural vertical plaster grain DataTextures (color + bump) with zero external images.
 */
export function createPlasterGrainTextures(
  baseHex: string,
  accentHex: string
): { colorMap: THREE.DataTexture; bumpMap: THREE.DataTexture } {
  const width = 256;
  const height = 256;
  const colorData = new Uint8Array(width * height * 4);
  const bumpData = new Uint8Array(width * height * 4);

  const base = new THREE.Color().setStyle(baseHex);
  const accent = new THREE.Color().setStyle(accentHex);

  const baseR = Math.round(base.r * 255);
  const baseG = Math.round(base.g * 255);
  const baseB = Math.round(base.b * 255);
  const deltaR = Math.round(accent.r * 255) - baseR;
  const deltaG = Math.round(accent.g * 255) - baseG;
  const deltaB = Math.round(accent.b * 255) - baseB;

  // Vertical column streaks + fine plaster micro-grain
  const columnBias = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const low = Math.sin(x * 0.27) * 0.5 + 0.5;
    const fine = pseudoNoise(x * 19 + 7);
    columnBias[x] = low * 0.55 + fine * 0.45;
  }

  for (let y = 0; y < height; y++) {
    const rowWave = Math.sin(y * 0.08) * 0.12;
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const micro = pseudoNoise(y * width + x) * 0.35;
      const v = Math.min(1, Math.max(0, columnBias[x] * 0.72 + micro + rowWave));

      colorData[idx] = Math.min(255, Math.max(0, Math.round(baseR + deltaR * v * 0.65)));
      colorData[idx + 1] = Math.min(255, Math.max(0, Math.round(baseG + deltaG * v * 0.65)));
      colorData[idx + 2] = Math.min(255, Math.max(0, Math.round(baseB + deltaB * v * 0.65)));
      colorData[idx + 3] = 255;

      const bumpByte = Math.round(112 + v * 64);
      bumpData[idx] = bumpByte;
      bumpData[idx + 1] = bumpByte;
      bumpData[idx + 2] = bumpByte;
      bumpData[idx + 3] = 255;
    }
  }

  const colorMap = new THREE.DataTexture(colorData, width, height, THREE.RGBAFormat);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(16, 2);
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, width, height, THREE.RGBAFormat);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 2);
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

/**
 * Generates a soft procedural radial floor-pool DataTexture under each framed print.
 */
export function createFloorPoolTexture(tintHex: string): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const tint = new THREE.Color().setStyle(tintHex);
  const rByte = Math.round(tint.r * 255);
  const gByte = Math.round(tint.g * 255);
  const bByte = Math.round(tint.b * 255);
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const falloff = Math.max(0, 1 - dist);
      const alpha = Math.pow(falloff, 2.2) * 0.42;

      const idx = (y * size + x) * 4;
      data[idx] = rByte;
      data[idx + 1] = gByte;
      data[idx + 2] = bByte;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
