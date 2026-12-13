import * as THREE from 'three';
import type { JourneyRoom } from '@/lib/journeyContent';
import type { GalleryTokens } from './galleryTokens';
import {
  CAPTION_FONT_WORLD,
  CAPTION_INK,
  CAPTION_PLATE_COLOR,
  CAPTION_PLATE_OPACITY,
} from './galleryLayout';

const POSTER_TARGET_WIDTH = 1100;
// The foot grid is specified in design pixels against a 400 px poster; scale it
// with the texture so labels keep their optical size on the wall.
const POSTER_DESIGN_WIDTH = 400;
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
  width: number;
  height: number;
  tokens: GalleryTokens;
}

interface CachedCaptionEntry {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  line1: string;
  line2: string;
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
      drawPosterToCanvas(
        entry.canvas,
        entry.room,
        entry.width,
        entry.height,
        entry.tokens
      );
      entry.texture.needsUpdate = true;
    });

    captionTextureCache.forEach((entry) => {
      drawCaptionToCanvas(
        entry.canvas,
        entry.line1,
        entry.line2,
        entry.width,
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
 * The ellipsis is part of the measured string, so the final line never overflows.
 */
function fitBodyParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  maxChars: number
): string[] {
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
  return wrapLines(ctx, visible, maxWidth);
}

/**
 * A cream chapter sheet: mono number, oversized italic serif title, a short
 * body column, and a strict three-row foot grid. Flat ink on #EFEAE0 paper
 * with a faint grain and two quiet hairlines. The copper comes from the room's
 * light and the hairline frame, never from the print itself.
 */
function drawPosterToCanvas(
  canvas: HTMLCanvasElement,
  room: JourneyRoom,
  width: number,
  height: number,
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

  ctx.globalAlpha = 1;
  ctx.fillStyle = tokens.posterCream;
  ctx.fillRect(0, 0, w, h);

  // Faint archival grain: a few hundred ink specks, drawn once.
  const speckCount = aspect > 1 ? 2200 : 2800;
  for (let i = 0; i < speckCount; i += 1) {
    const x = pseudoNoise(i * 3.11 + 1) * w;
    const y = pseudoNoise(i * 3.11 + 2) * h;
    ctx.globalAlpha = i % 4 === 0 ? 0.035 : 0.022;
    ctx.fillStyle = tokens.posterInk;
    const size = i % 7 === 0 ? 3 : 2;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;

  // Inset ink hairline, like a letterpress margin.
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = tokens.posterInk;
  ctx.lineWidth = Math.max(1, w * 0.001);
  ctx.strokeRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92);
  ctx.globalAlpha = 1;

  // Top-left chapter number in small mono.
  ctx.fillStyle = tokens.posterInk;
  ctx.globalAlpha = 0.7;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${Math.round(w * 0.026)}px ${tokens.monoFont}`;
  ctx.fillText(`CHAPTER ${room.index}`, margin, Math.round(h * 0.105));
  ctx.globalAlpha = 1;

  // Oversized italic serif title, upper-middle.
  const titleFontSize = Math.round(w * 0.1);
  ctx.font = `italic 400 ${titleFontSize}px ${tokens.serifFont}`;
  const titleLines = wrapLines(ctx, room.title, contentW);
  const titleLineHeight = Math.round(titleFontSize * 0.94);
  const titleStartY = Math.round(h * 0.275);

  ctx.fillStyle = tokens.posterInk;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, margin, titleStartY + idx * titleLineHeight);
  });

  // A quiet paragraph in the middle void: the chapter's own body copy, held to
  // 66% of the content width and at most four lines. The 180-character budget
  // is a word-boundary truncation; it is fitted to the line cap rather than
  // shrinking the type, so the paragraph never clips or scrolls.
  const bodyFontSize = Math.round(w * POSTER_BODY_FONT_RATIO);
  const bodyLineHeight = Math.round(bodyFontSize * POSTER_BODY_LINE_HEIGHT);
  const bodyWidth = contentW * POSTER_BODY_WIDTH_RATIO;
  const bodyTopY = Math.round(h * POSTER_BODY_TOP_RATIO);
  const bodyCopy = room.body.join(' ').replace(/\s+/g, ' ').trim();

  const hairlineY = bodyTopY - Math.round(16 * labelScale);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = tokens.posterInk;
  ctx.fillRect(
    margin,
    hairlineY,
    Math.round(contentW * POSTER_HAIRLINE_WIDTH_RATIO),
    Math.max(1, Math.round(labelScale))
  );

  ctx.globalAlpha = 0.82;
  ctx.fillStyle = tokens.posterInk70;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${bodyFontSize}px ${tokens.serifFont}`;
  const bodyLines = fitBodyParagraph(
    ctx,
    bodyCopy,
    bodyWidth,
    POSTER_BODY_MAX_LINES,
    POSTER_BODY_MAX_CHARS
  );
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

  ctx.fillStyle = tokens.posterInk70;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Row 1 — chapter index and city.
  ctx.globalAlpha = 0.9;
  ctx.font = `500 ${row1Font}px ${tokens.monoFont}`;
  ctx.fillText(
    `CHAPTER ${room.index} · ${room.place.toUpperCase()}`,
    margin,
    row1Baseline,
    contentW
  );

  // Row 2 — the chapter theme, held back so the index stays dominant.
  ctx.globalAlpha = 0.68;
  ctx.font = `500 ${row2Font}px ${tokens.monoFont}`;
  ctx.fillText(room.subtitle.toUpperCase(), margin, row2Baseline, contentW);

  // Row 3 — a 1 px ink hairline across the content box followed by the year at
  // the right end of the same row. The rule stops short of the year so text
  // and rule never share the line.
  const yearText = room.year.toUpperCase();
  ctx.globalAlpha = 0.9;
  ctx.font = `500 ${yearFont}px ${tokens.monoFont}`;
  ctx.textAlign = 'right';
  const yearWidth = ctx.measureText(yearText).width;
  const yearGap = Math.round(14 * labelScale);
  const ruleRight = w - margin - yearWidth - yearGap;

  ctx.globalAlpha = 0.38;
  ctx.fillStyle = tokens.posterInk;
  ctx.fillRect(margin, row3Baseline - hairline, Math.max(0, ruleRight - margin), hairline);

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = tokens.posterInk70;
  ctx.fillText(yearText, w - margin, row3Baseline);

  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/**
 * Draws and caches a crisp per-chapter poster texture once per size. Never
 * redraws per frame. Re-renders once when the display fonts have loaded.
 */
export function getCachedPosterTexture(
  room: JourneyRoom,
  width: number,
  height: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const cacheKey = `${room.id}:${width.toFixed(2)}x${height.toFixed(2)}`;
  const existing = posterTextureCache.get(cacheKey);
  if (existing) {
    return existing.texture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_TARGET_WIDTH;
  canvas.height = Math.round(POSTER_TARGET_WIDTH * (height / width));

  drawPosterToCanvas(canvas, room, width, height, tokens);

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
    width,
    height,
    tokens,
  });

  scheduleFontRedraw(onFontsRedraw);
  return texture;
}

/**
 * Two lines of mono uppercase ink on a warm grey plate. The plate is baked at
 * 90% alpha so it sits over the plaster without becoming a bright card, and the
 * text stays solid #3A3733. The canvas matches the caption plane's world aspect,
 * so the 10 px optical size is derived from the plane width rather than a fixed
 * pixel count.
 */
function drawCaptionToCanvas(
  canvas: HTMLCanvasElement,
  line1: string,
  line2: string,
  width: number,
  tokens: GalleryTokens
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const fontPx = Math.max(1, Math.round(w * (CAPTION_FONT_WORLD / width)));
  const lineHeight = fontPx * 1.4;
  const totalHeight = lineHeight * 2;
  const top = Math.max(0, (h - totalHeight) * 0.5);
  const padX = Math.max(0, Math.round(w * (0.01 / width)));

  ctx.clearRect(0, 0, w, h);
  ctx.globalAlpha = CAPTION_PLATE_OPACITY;
  ctx.fillStyle = CAPTION_PLATE_COLOR;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = CAPTION_INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 ${fontPx}px ${tokens.monoFont}`;

  ctx.fillText(line1.toUpperCase(), padX, top + lineHeight * 0.5, w - padX * 2);
  ctx.fillText(line2.toUpperCase(), padX, top + lineHeight * 1.5, w - padX * 2);
}

export function getCachedCaptionTexture(
  line1: string,
  line2: string,
  width: number,
  height: number,
  tokens: GalleryTokens,
  maxAnisotropy: number,
  onFontsRedraw?: () => void
): THREE.CanvasTexture {
  const cacheKey = `${line1}|${line2}:${width.toFixed(3)}x${height.toFixed(3)}`;
  const existing = captionTextureCache.get(cacheKey);
  if (existing) return existing.texture;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.max(64, Math.round(1024 * (height / width)));
  drawCaptionToCanvas(canvas, line1, line2, width, tokens);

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
    width,
    height,
    tokens,
  });

  scheduleFontRedraw(onFontsRedraw);
  return texture;
}

/**
 * Procedural plaster grain as a bump map (no external images). The base tone
 * stays the material's own #C9C3B6; this only perturbs the normal a little.
 *
 * Every octave is a whole-number wave around the texture, so the map tiles
 * seamlessly both ways — important because the 360° wall is one 14 × 3 repeat
 * and any random edge would draw a seam down a pool.
 */
export function createPlasterBumpTexture(
  repeatX = 14,
  repeatY = 3
): THREE.DataTexture {
  const width = 256;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  const TAU = Math.PI * 2;

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const grain =
        0.5 +
        0.16 * Math.sin(TAU * (3 * u + 2 * v) + 0.7) +
        0.11 * Math.sin(TAU * (7 * u - 4 * v) + 2.1) +
        0.08 * Math.cos(TAU * (17 * u + 11 * v) + 1.3) +
        0.06 * Math.sin(TAU * (31 * u - 13 * v) + 0.4) +
        0.04 * Math.cos(TAU * (67 * u + 41 * v) + 2.9) +
        0.03 * Math.sin(TAU * (113 * u - 73 * v) + 1.1) +
        0.02 * Math.cos(TAU * (149 * u + 97 * v) + 0.6);
      const clamped = Math.min(1, Math.max(0, grain));
      const idx = (y * width + x) * 4;
      const bumpByte = Math.round(96 + clamped * 96);

      data[idx] = bumpByte;
      data[idx + 1] = bumpByte;
      data[idx + 2] = bumpByte;
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
