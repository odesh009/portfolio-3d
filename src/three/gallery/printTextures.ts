import * as THREE from 'three';
import { JourneyRoom } from '@/lib/journeyContent';
import { GalleryTokens } from './galleryTokens';
import { WALL_BOTTOM, WALL_HEIGHT } from './galleryLayout';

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
  line1: string;
  line2: string;
  line3: string;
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
      drawCaptionToCanvas(
        entry.canvas,
        entry.line1,
        entry.line2,
        entry.line3,
        entry.tokens
      );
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
  ctx.lineWidth = Math.max(1, w * 0.001);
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
 * A light gallery plate under each piece: two serif lines at 9 pt in #4F4B46
 * and a smaller #8A857E third line on #E9E6DF with no border. The canvas
 * matches the 13 × 4.8 cm plate, so type scales with the plate.
 */
function drawCaptionToCanvas(
  canvas: HTMLCanvasElement,
  line1: string,
  line2: string,
  line3: string,
  tokens: GalleryTokens
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const paddingX = Math.round(w * 0.055);
  const textWidth = w - paddingX * 2;
  // 9 pt on a 13 cm plate is 3.175 mm, or 0.0244 of the plate width.
  const serifPx = Math.max(12, Math.round(w * 0.0244));
  // The third line is a quiet 6.5 pt meta, held back from the serif copy.
  const metaPx = Math.max(9, Math.round(w * 0.0176));

  ctx.globalAlpha = 1;
  ctx.fillStyle = tokens.galleryCaptionPlate;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = tokens.galleryCaptionInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${serifPx}px ${tokens.serifFont}`;
  ctx.fillText(line1, paddingX, Math.round(h * 0.25), textWidth);
  ctx.fillText(line2, paddingX, Math.round(h * 0.52), textWidth);

  ctx.fillStyle = tokens.galleryCaptionMeta;
  ctx.font = `500 ${metaPx}px ${tokens.monoFont}`;
  ctx.fillText(
    line3.toUpperCase(),
    paddingX,
    Math.round(h * 0.79),
    textWidth
  );
}

export function getCachedCaptionTexture(
  line1: string,
  line2: string,
  line3: string,
  width: number,
  height: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const cacheKey = `${line1}|${line2}|${line3}:${width.toFixed(3)}x${height.toFixed(3)}`;
  const existing = captionTextureCache.get(cacheKey);
  if (existing) return existing.texture;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.max(64, Math.round(1024 * (height / width)));
  drawCaptionToCanvas(canvas, line1, line2, line3, tokens);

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
    line1,
    line2,
    line3,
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
 * Baked floor wash: #EFECE7 down the centre of the corridor, deepening to
 * #E2DDD2 where the floor meets either wall. The floor strip's U coordinate
 * runs wall to wall, so one horizontal gradient covers the whole floor.
 */
export function createFloorGradientTexture(
  centerHex: string,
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

  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, edgeHex);
  gradient.addColorStop(0.5, centerHex);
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

/**
 * Baked plaster wash for the unlit corridor walls: #FCFBF8 at eye height,
 * #F1EFEA into the top and bottom edges, #EDEAE4 down the far end of the
 * corridor. A little baked grain keeps the plaster from reading as flat paint.
 * DataTexture rows start at v = 0, so row 0 is the floor edge.
 */
export function createWallGradientTexture(
  eyeHex: string,
  edgeHex: string,
  farHex: string,
  eyeRatio: number
): THREE.DataTexture {
  const width = 1024;
  const height = 512;
  const data = new Uint8Array(width * height * 4);
  const eye = parseHexRgb(eyeHex);
  const edge = parseHexRgb(edgeHex);
  const far = parseHexRgb(farHex);
  const eyeClamp = Math.min(0.9, Math.max(0.1, eyeRatio));

  for (let y = 0; y < height; y++) {
    const fromBottom = y / (height - 1);
    const distance =
      fromBottom < eyeClamp
        ? (eyeClamp - fromBottom) / eyeClamp
        : (fromBottom - eyeClamp) / (1 - eyeClamp);
    const t = Math.min(1, Math.max(0, distance));
    const edgeMix = t * t * (3 - 2 * t);
    const baseR = eye[0] + (edge[0] - eye[0]) * edgeMix;
    const baseG = eye[1] + (edge[1] - eye[1]) * edgeMix;
    const baseB = eye[2] + (edge[2] - eye[2]) * edgeMix;

    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      const farT = Math.min(1, Math.max(0, (u - 0.55) / 0.45));
      const farMix = farT * farT * (3 - 2 * farT);
      const grain = (pseudoNoise(y * width + x) - 0.5) * 4;
      const idx = (y * width + x) * 4;

      data[idx] = Math.max(
        0,
        Math.min(255, Math.round(baseR + (far[0] - baseR) * farMix + grain))
      );
      data[idx + 1] = Math.max(
        0,
        Math.min(255, Math.round(baseG + (far[1] - baseG) * farMix + grain))
      );
      data[idx + 2] = Math.max(
        0,
        Math.min(255, Math.round(baseB + (far[2] - baseB) * farMix + grain))
      );
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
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
 * Soft contact shadow behind a frameless print: a radial wash in the shadow
 * tone that fades to zero at the plane edge, so the piece sits on the plaster.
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
  // Soft baked falloff: hold the tone under the print, then dissolve to zero
  // by the plane edge so the piece meets the plaster instead of floating.
  gradient.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${alpha})`);
  gradient.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, ${alpha * 0.55})`);
  gradient.addColorStop(0.9, `rgba(${r}, ${g}, ${b}, ${alpha * 0.18})`);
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

/**
 * Soft elliptical spotlight pool painted on the plaster behind each piece.
 * The canvas is 256 × 320 and the radial gradient is measured on the short
 * axis, then stretched 1.25× vertically so the falloff fills the full ellipse.
 * Alpha runs 0.55 → 0.34 → 0.12 → 0 at radii 0 → 0.35 → 0.62 → 1: additive
 * over the #6E6D68 plaster lifts it to roughly #FDFBF4 at the core.
 */
export function createSpotlightGlowTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create spotlight glow canvas context');
  }

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(1, height / width);
  const radius = width * 0.5;
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.34)');
  gradient.addColorStop(0.62, 'rgba(255, 255, 255, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface WallWashStop {
  y: number;
  rgb: [number, number, number];
}

/**
 * The plaster's vertical wash, in metres. #6E6D68 holds from 0.9 to 2.6 m,
 * darkens to #4A4945 at 0.4 and 3.0 m, and reaches the #0B0C0E void at 0.2
 * and 3.3 m. The additive pool quads supply the local light; nothing
 * horizontal is baked, so the plaster stays a visible mid grey between hangs.
 */
const WALL_WASH_STOPS: readonly WallWashStop[] = [
  { y: 0.2, rgb: parseHexRgb('#0B0C0E') },
  { y: 0.4, rgb: parseHexRgb('#4A4945') },
  { y: 0.9, rgb: parseHexRgb('#6E6D68') },
  { y: 2.6, rgb: parseHexRgb('#6E6D68') },
  { y: 3.0, rgb: parseHexRgb('#4A4945') },
  { y: 3.3, rgb: parseHexRgb('#0B0C0E') },
];

function sampleWallWash(worldY: number): [number, number, number] {
  const first = WALL_WASH_STOPS[0];
  if (worldY <= first.y) return first.rgb;
  for (let i = 1; i < WALL_WASH_STOPS.length; i++) {
    const next = WALL_WASH_STOPS[i];
    if (worldY <= next.y) {
      const prev = WALL_WASH_STOPS[i - 1];
      const t = smoothstep(prev.y, next.y, worldY);
      return [
        prev.rgb[0] + (next.rgb[0] - prev.rgb[0]) * t,
        prev.rgb[1] + (next.rgb[1] - prev.rgb[1]) * t,
        prev.rgb[2] + (next.rgb[2] - prev.rgb[2]) * t,
      ];
    }
  }
  return WALL_WASH_STOPS[WALL_WASH_STOPS.length - 1].rgb;
}

/**
 * Unlit plaster map for the closed ring. The vertical wash above keeps the
 * wall face a readable mid grey between hangs, so the pieces sit on plaster
 * rather than floating on black. The additive glow quads brighten the grey to
 * near white at each piece; the cylinder's U seam is irrelevant because the
 * wash never varies horizontally. `v = 0` is the wall foot.
 */
export function createRingWallGradientTexture(): THREE.DataTexture {
  const width = 1024;
  const height = 512;
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const worldY = WALL_BOTTOM + (y / (height - 1)) * WALL_HEIGHT;
    const [baseR, baseG, baseB] = sampleWallWash(worldY);

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = Math.round(baseR);
      data[idx + 1] = Math.round(baseG);
      data[idx + 2] = Math.round(baseB);
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
