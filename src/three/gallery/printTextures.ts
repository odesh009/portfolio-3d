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
 * A small light gallery plate under each piece: two serif lines at 8 pt in
 * #6B6660 and a smaller grey meta line, all on #EFEDE8 with no border. The
 * canvas is 10:4, the plate's physical ratio, so type scales with the plate.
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
  // 8 pt on a 10 cm plate is 0.0282 of the plate width.
  const serifPx = Math.max(10, Math.round(w * 0.0282));
  // The third line is a quiet 6.5 pt meta, held back from the serif copy.
  const metaPx = Math.max(8, Math.round(w * 0.0197));

  ctx.globalAlpha = 1;
  ctx.fillStyle = tokens.galleryCaptionPlate;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = tokens.galleryCaptionInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${serifPx}px ${tokens.serifFont}`;
  ctx.fillText(line1, paddingX, Math.round(h * 0.25), textWidth);
  ctx.fillText(line2, paddingX, Math.round(h * 0.52), textWidth);

  ctx.globalAlpha = 0.62;
  ctx.font = `500 ${metaPx}px ${tokens.monoFont}`;
  ctx.fillText(
    line3.toUpperCase(),
    paddingX,
    Math.round(h * 0.79),
    textWidth
  );
  ctx.globalAlpha = 1;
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
 * Soft white spotlight pool painted on the plaster behind each piece. The map
 * holds a full-strength radial falloff; the material applies the 0.12 alpha
 * from the ring spec, so the centre never blows out the plaster it sits on.
 * Additive blending lifts the plaster into a halo without tinting it.
 */
export function createSpotlightGlowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create spotlight glow canvas context');
  }

  const center = size * 0.5;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.62)');
  gradient.addColorStop(0.72, 'rgba(255, 255, 255, 0.22)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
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

interface GradientStop {
  t: number;
  rgb: [number, number, number];
}

function sampleGradient(stops: readonly GradientStop[], t: number): [number, number, number] {
  const clamped = Math.min(1, Math.max(0, t));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped <= b.t) {
      const span = b.t - a.t;
      const local = span > 0 ? (clamped - a.t) / span : 0;
      const eased = local * local * (3 - 2 * local);
      return [
        Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * eased),
        Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * eased),
        Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * eased),
      ];
    }
  }
  return stops[stops.length - 1].rgb;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function angularDistance(a: number, b: number): number {
  const tau = Math.PI * 2;
  return Math.abs((((a - b + Math.PI) % tau) + tau) % tau - Math.PI);
}

/**
 * The unlit plaster map for the closed ring. A vertical wash sets the tone:
 * its brightest band is 1.4–2.2 m (the eye-to-crown zone), and above and below
 * it the wall settles to #2A2B2E so the ribbon melts into the void. Because a
 * meshBasicMaterial wall cannot receive the spotlights, the horizontal pool
 * mask is baked here as well, derived from the actual piece angles: bright
 * plaster at each hang, #2A2B2E between them. U wraps at 2π and the pool
 * distance is periodic, so the 24-segment cylinder's seam is invisible.
 * `v = 0` is the wall foot.
 */
export function createRingWallGradientTexture(
  poolAngles: readonly number[] = [],
  bandHex: string = '#DEDBD5',
  edgeHex: string = '#2A2B2E'
): THREE.DataTexture {
  const width = 1024;
  const height = 512;
  const data = new Uint8Array(width * height * 4);
  const edge = parseHexRgb(edgeHex);
  const stops: GradientStop[] = [
    { t: 0, rgb: edge },
    { t: 0.05, rgb: [51, 52, 55] },
    { t: 0.14, rgb: [94, 92, 88] },
    { t: 0.24, rgb: [158, 153, 144] },
    { t: 0.34, rgb: [205, 200, 190] },
    { t: 0.38, rgb: parseHexRgb(bandHex) },
    { t: 0.6, rgb: parseHexRgb(bandHex) },
    { t: 0.67, rgb: [201, 196, 186] },
    { t: 0.76, rgb: [148, 143, 134] },
    { t: 0.87, rgb: [79, 78, 74] },
    { t: 0.95, rgb: [47, 48, 51] },
    { t: 1, rgb: edge },
  ];

  const poolStep =
    poolAngles.length > 0 ? (Math.PI * 2) / poolAngles.length : 0;
  const columnPool = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    if (poolStep === 0) {
      columnPool[x] = 1;
      continue;
    }
    // CylinderGeometry maps U to theta = 2πu and places the vertex at
    // (R sin θ, R cos θ), so the world angle is π/2 − 2πu. Account for that
    // offset/mirror here or the baked pools would sit 90° off the hang.
    const angle = Math.PI * 0.5 - (x / width) * Math.PI * 2;
    let nearest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < poolAngles.length; i++) {
      const distance = angularDistance(angle, poolAngles[i]);
      if (distance < nearest) nearest = distance;
    }
    // Full brightness across the piece, falling to the dark plaster halfway
    // to the next hang. The glow quad adds the local core on top.
    columnPool[x] = 1 - smoothstep(0.2, 0.5, nearest / poolStep);
  }

  for (let y = 0; y < height; y++) {
    const [baseR, baseG, baseB] = sampleGradient(stops, y / (height - 1));
    for (let x = 0; x < width; x++) {
      const pool = columnPool[x];
      const idx = (y * width + x) * 4;
      data[idx] = Math.round(edge[0] + (baseR - edge[0]) * pool);
      data[idx + 1] = Math.round(edge[1] + (baseG - edge[1]) * pool);
      data[idx + 2] = Math.round(edge[2] + (baseB - edge[2]) * pool);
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
