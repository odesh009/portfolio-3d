import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { GalleryTokens } from './galleryTokens';

const POSTER_TARGET_WIDTH = 1100;
// The foot grid below is specified in design pixels against a 400 px poster;
// scale it with the texture so the labels keep their optical size on the wall.
const POSTER_DESIGN_WIDTH = 400;
// Body copy: at the 3.5 m focused standoff a 1.55-1.6 m print is about
// 484-500 px wide at 1440x900, so 0.031 * 1100 px texture reads at roughly
// 15 px on screen.
const POSTER_BODY_FONT_RATIO = 0.031;
const POSTER_BODY_LINE_HEIGHT = 1.5;
const POSTER_BODY_WIDTH_RATIO = 0.66;
const POSTER_BODY_TOP_RATIO = 0.46;
const POSTER_BODY_MAX_CHARS = 180;
const POSTER_BODY_MAX_LINES = 4;
const POSTER_HAIRLINE_WIDTH_RATIO = 0.4;

interface CachedPosterEntry {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  room: JourneyRoom;
  total: number;
  width: number;
  height: number;
  paletteIndex: number;
  tokens: GalleryTokens;
}

interface CachedCaptionEntry {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  room: JourneyRoom;
  width: number;
  height: number;
  tokens: GalleryTokens;
}

const posterTextureCache = new Map<string, CachedPosterEntry>();
const captionTextureCache = new Map<string, CachedCaptionEntry>();
let fontsRedrawScheduled = false;
const fontRedrawCallbacks = new Set<() => void>();

/**
 * Redraws every cached canvas once when the display fonts have loaded, then
 * tells the scene to advance a still frame. Only one promise is ever created.
 */
function scheduleFontRedraw(onFontsRedraw?: () => void): void {
  if (
    fontsRedrawScheduled ||
    typeof document === 'undefined' ||
    !document.fonts?.ready
  ) {
    return;
  }
  if (onFontsRedraw) fontRedrawCallbacks.add(onFontsRedraw);

  fontsRedrawScheduled = true;
  void document.fonts.ready.then(() => {
    posterTextureCache.forEach((entry) => {
      const blockColor = getPosterBlock(entry.tokens, entry.paletteIndex);
      drawPosterToCanvas(
        entry.canvas,
        entry.room,
        entry.total,
        entry.width,
        entry.height,
        blockColor,
        entry.tokens
      );
      entry.texture.needsUpdate = true;
    });

    captionTextureCache.forEach((entry) => {
      drawCaptionToCanvas(entry.canvas, entry.room, entry.tokens);
      entry.texture.needsUpdate = true;
    });

    fontRedrawCallbacks.forEach((callback) => callback());
    fontRedrawCallbacks.clear();
  });
}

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

/** Cuts at a word boundary and marks the loss with a single ellipsis. */
function truncateAtWord(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, Math.max(0, maxChars - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/**
 * Largest word-boundary truncation (up to maxChars) that still fits maxLines.
 * The ellipse is part of the measured string, so the final line never overflows.
 */
function fitBodyParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  maxChars: number
): { lines: string[] } {
  let low = 0;
  let high = Math.min(text.length, maxChars);
  let best = '';

  while (low <= high) {
    const mid = Math.floor((low + high) * 0.5);
    const candidate = truncateAtWord(text, mid);
    const lines = wrapLines(ctx, candidate, maxWidth);
    if (lines.length <= maxLines) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const visible = best || truncateAtWord(text, Math.min(24, text.length));
  return { lines: wrapLines(ctx, visible, maxWidth) };
}

function getPosterBlock(tokens: GalleryTokens, paletteIndex: number): string {
  return tokens.posterPalette[paletteIndex % tokens.posterPalette.length] ?? tokens.posterPalette[0];
}

/**
 * Full-bleed colour-blocked gallery poster: chapter number top-left, oversized
 * cream serif title, a four-line body paragraph in the middle void, then the
 * year and place in the foot grid. Flat paint, a faint paper grain, and two
 * cream hairlines (the inset margin and the title/body divider).
 */
function drawPosterToCanvas(
  canvas: HTMLCanvasElement,
  room: JourneyRoom,
  total: number,
  width: number,
  height: number,
  blockColor: string,
  tokens: GalleryTokens
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const margin = Math.round(w * 0.07);
  const contentW = w - margin * 2;
  const aspect = width / height;
  const labelScale = w / POSTER_DESIGN_WIDTH;

  // Full-bleed paint block.
  ctx.globalAlpha = 1;
  ctx.fillStyle = blockColor;
  ctx.fillRect(0, 0, w, h);

  // Faint archival grain: a few hundred cream and ink specks, drawn once.
  const speckCount = aspect > 1 ? 2200 : 2800;
  for (let i = 0; i < speckCount; i++) {
    const x = pseudoNoise(i * 3.11 + 1) * w;
    const y = pseudoNoise(i * 3.11 + 2) * h;
    const cream = i % 3 !== 0;
    ctx.globalAlpha = cream ? 0.045 : 0.03;
    ctx.fillStyle = cream ? tokens.posterCream : tokens.galleryInk;
    const size = i % 7 === 0 ? 3 : 2;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;

  // Inset cream hairline, like a screen-printed poster margin.
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = tokens.posterCream;
  ctx.lineWidth = Math.max(1.5, w * 0.0014);
  ctx.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92);
  ctx.globalAlpha = 1;

  // Top-left chapter number in small mono.
  ctx.fillStyle = tokens.posterCream;
  ctx.globalAlpha = 0.82;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${Math.round(w * 0.026)}px ${tokens.monoFont}`;
  ctx.fillText(`CHAPTER ${room.index}`, margin, Math.round(h * 0.105));
  ctx.globalAlpha = 1;

  // Oversized cream serif title, upper-middle. A faint ink offset keeps the
  // cream edge crisp when the paint is lit brightly. The title is 12% smaller
  // than the first cuts so the body column below has room to breathe.
  const titleFontSize = Math.round(w * 0.11);
  ctx.font = `italic 400 ${titleFontSize}px ${tokens.serifFont}`;
  const titleLines = wrapLines(ctx, room.title, contentW);
  const titleLineHeight = Math.round(titleFontSize * 0.94);
  const titleStartY = Math.round(h * 0.285);

  ctx.globalAlpha = 0.22;
  ctx.fillStyle = tokens.galleryInk;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, margin + 2, titleStartY + idx * titleLineHeight + 3);
  });

  ctx.globalAlpha = 1;
  ctx.fillStyle = tokens.posterCream;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, margin, titleStartY + idx * titleLineHeight);
  });

  // A quiet paragraph in the middle void: the chapter's own body copy, held
  // to 66% of the content width and at most four lines. The 180-character
  // budget is a word-boundary truncation; it is fitted to the line cap rather
  // than shrinking the type, so the paragraph never clips or scrolls.
  const bodyFontSize = Math.round(w * POSTER_BODY_FONT_RATIO);
  const bodyLineHeight = Math.round(bodyFontSize * POSTER_BODY_LINE_HEIGHT);
  const bodyWidth = contentW * POSTER_BODY_WIDTH_RATIO;
  const bodyTopY = Math.round(h * POSTER_BODY_TOP_RATIO);
  const bodyCopy = room.body.join(' ').replace(/\s+/g, ' ').trim();

  const hairlineY = bodyTopY - Math.round(16 * labelScale);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = tokens.posterCream;
  ctx.fillRect(
    margin,
    hairlineY,
    Math.round(contentW * POSTER_HAIRLINE_WIDTH_RATIO),
    Math.max(1, Math.round(labelScale))
  );

  ctx.globalAlpha = 0.72;
  ctx.fillStyle = tokens.posterCream;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${bodyFontSize}px ${tokens.serifFont}`;
  const bodyLines = fitBodyParagraph(
    ctx,
    bodyCopy,
    bodyWidth,
    POSTER_BODY_MAX_LINES,
    POSTER_BODY_MAX_CHARS
  ).lines;
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, margin, bodyTopY + idx * bodyLineHeight);
  });
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';

  // Foot: a strict three-row grid, 26 design px apart, no shared baselines.
  const row1Baseline = h - 72 * labelScale;
  const row2Baseline = h - 46 * labelScale;
  const row3Baseline = h - 20 * labelScale;
  const row1Font = Math.round(12 * labelScale);
  const row2Font = Math.round(11 * labelScale);
  const yearFont = Math.round(12 * labelScale);
  const hairline = Math.max(1, labelScale);

  ctx.fillStyle = tokens.posterCream;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Row 1 — chapter index and city.
  ctx.globalAlpha = 1;
  ctx.font = `500 ${row1Font}px ${tokens.monoFont}`;
  ctx.fillText(
    `CHAPTER ${room.index} · ${room.place.toUpperCase()}`,
    margin,
    row1Baseline,
    contentW
  );

  // Row 2 — the chapter theme, held back to 70% so the index stays dominant.
  ctx.globalAlpha = 0.7;
  ctx.font = `500 ${row2Font}px ${tokens.monoFont}`;
  ctx.fillText(room.subtitle.toUpperCase(), margin, row2Baseline, contentW);

  // Row 3 — a 1 px cream hairline across the content box followed by the
  // year at the right end of the same row. The rule stops short of the year
  // so text and rule never share the line.
  const yearText = room.year.toUpperCase();
  ctx.globalAlpha = 0.9;
  ctx.font = `500 ${yearFont}px ${tokens.monoFont}`;
  ctx.textAlign = 'right';
  const yearWidth = ctx.measureText(yearText).width;
  const yearGap = Math.round(14 * labelScale);
  const ruleRight = w - margin - yearWidth - yearGap;

  ctx.globalAlpha = 0.5;
  ctx.fillRect(margin, row3Baseline - hairline, Math.max(0, ruleRight - margin), hairline);

  ctx.globalAlpha = 0.9;
  ctx.fillText(yearText, w - margin, row3Baseline);

  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/**
 * Draws and caches a crisp per-print CanvasTexture once per chapter and size.
 * Never redraws per frame. Re-renders once when the display fonts have loaded.
 */
export function getCachedPosterTexture(
  room: JourneyRoom,
  total: number,
  width: number,
  height: number,
  paletteIndex: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const cacheKey = `${room.id}:${width.toFixed(2)}x${height.toFixed(2)}:${paletteIndex}`;
  const existing = posterTextureCache.get(cacheKey);
  if (existing) {
    return existing.texture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_TARGET_WIDTH;
  canvas.height = Math.round(POSTER_TARGET_WIDTH * (height / width));

  const block = getPosterBlock(tokens, paletteIndex);
  drawPosterToCanvas(canvas, room, total, width, height, block, tokens);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;

  posterTextureCache.set(cacheKey, {
    canvas,
    texture,
    room,
    total,
    width,
    height,
    paletteIndex,
    tokens,
  });

  scheduleFontRedraw(onFontsRedraw);

  return texture;
}

/**
 * A small cream gallery label under a chapter print: title, chapter index and
 * year in mono. 512 px wide, with the type sized so the plate reads at roughly
 * 9–10 pt from the 2.6 m focus standoff. Cached once per chapter.
 */
function drawCaptionToCanvas(
  canvas: HTMLCanvasElement,
  room: JourneyRoom,
  tokens: GalleryTokens
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const inset = w * 0.045;

  ctx.globalAlpha = 1;
  ctx.fillStyle = tokens.galleryCard;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = tokens.galleryLine;
  ctx.lineWidth = Math.max(1, w * 0.003);
  ctx.strokeRect(inset * 0.5, inset * 0.5, w - inset, h - inset);

  // A short copper tick, echoing the chapter strip on the site.
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = tokens.copper;
  ctx.fillRect(inset, h * 0.18, w * 0.085, Math.max(1, w * 0.005));

  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tokens.galleryInk;
  ctx.font = `500 ${Math.round(w * 0.043)}px ${tokens.monoFont}`;
  ctx.fillText(room.title, inset, h * 0.47, w - inset * 2);

  ctx.fillStyle = tokens.galleryInk50;
  ctx.font = `500 ${Math.round(w * 0.029)}px ${tokens.monoFont}`;
  ctx.fillText(
    `CHAPTER ${room.index} · ${room.year}`,
    inset,
    h * 0.76,
    w - inset * 2
  );
}

export function getCachedCaptionTexture(
  room: JourneyRoom,
  width: number,
  height: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const cacheKey = `${room.id}:${width.toFixed(3)}x${height.toFixed(3)}`;
  const existing = captionTextureCache.get(cacheKey);
  if (existing) return existing.texture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(64, Math.round(512 * (height / width)));
  drawCaptionToCanvas(canvas, room, tokens);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;

  captionTextureCache.set(cacheKey, {
    canvas,
    texture,
    room,
    width,
    height,
    tokens,
  });

  scheduleFontRedraw(onFontsRedraw);
  return texture;
}

/**
 * Generates procedural plaster grain DataTextures (color + bump) with zero
 * external images. Kept very close to the base tone so the room stays bright.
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

      colorData[idx] = Math.min(255, Math.max(0, Math.round(baseR + deltaR * v * 0.55)));
      colorData[idx + 1] = Math.min(255, Math.max(0, Math.round(baseG + deltaG * v * 0.55)));
      colorData[idx + 2] = Math.min(255, Math.max(0, Math.round(baseB + deltaB * v * 0.55)));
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
  colorMap.repeat.set(14, 3);
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, width, height, THREE.RGBAFormat);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(14, 3);
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

/**
 * Soft radial floor wash: warm and slightly deeper underfoot, lifting toward
 * the wall so there is no black hole beneath the prints.
 */
export function createFloorGradientTexture(
  centerHex: string,
  midHex: string,
  edgeHex: string
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create floor gradient canvas context');
  }

  const center = size * 0.5;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  // RingGeometry maps the full floor disc into this square, so the inner edge
  // of the 3 m floor band sits at 0.5. Hold the darker wash through that line
  // (the side nearest the camera) and fade to the wall tone by the outer edge.
  gradient.addColorStop(0, centerHex);
  gradient.addColorStop(0.52, centerHex);
  gradient.addColorStop(0.78, midHex);
  gradient.addColorStop(1, edgeHex);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // A whisper of floor grain, drawn once.
  for (let i = 0; i < 1600; i++) {
    const x = pseudoNoise(i * 2.7 + 4) * size;
    const y = pseudoNoise(i * 2.7 + 5) * size;
    ctx.globalAlpha = i % 2 === 0 ? 0.025 : 0.018;
    ctx.fillStyle = i % 2 === 0 ? centerHex : edgeHex;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3 ? clean.split('').map((c) => `${c}${c}`).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return [184, 176, 162];
  const value = Number.parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Soft contact shadow under a frame: a radial wash in the shadow tone at alpha
 * 0.3 that fades to zero at the plane edge, so the print sits on the plaster.
 */
export function createContactShadowTexture(
  colorHex: string,
  alpha = 0.3
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create contact shadow canvas context');
  }

  const [r, g, b] = parseHexRgb(colorHex);
  const center = size * 0.5;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
  // Hold the contact tone under the frame, then fall radially to zero by the
  // plane edge so the frame visibly meets the plaster instead of floating.
  gradient.addColorStop(0.78, `rgba(${r}, ${g}, ${b}, ${alpha})`);
  gradient.addColorStop(0.86, `rgba(${r}, ${g}, ${b}, ${alpha * 0.82})`);
  gradient.addColorStop(0.92, `rgba(${r}, ${g}, ${b}, ${alpha * 0.5})`);
  gradient.addColorStop(0.97, `rgba(${r}, ${g}, ${b}, ${alpha * 0.18})`);
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
