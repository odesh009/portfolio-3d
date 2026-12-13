import * as THREE from 'three';

export interface GalleryTokens {
  ground: string;
  surface: string;
  surface2: string;
  ink: string;
  ink70: string;
  ink50: string;
  line: string;
  lineStrong: string;
  copper: string;
  copperBright: string;
  copperInk: string;
  paper: string;
  posterPaper: string;
  paperInk: string;
  paperInk70: string;
  paperInk50: string;
  paperLine: string;
  paperLineStrong: string;
  warmSpot: string;
  coolFill: string;
  sansFont: string;
  monoFont: string;
  serifFont: string;
}

// Derived cream paper tone (~2% warmer/deeper than --paper)
const DERIVED_POSTER_PAPER = '#EDEAE3';

function readCssToken(name: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }
  const bodyVal = getComputedStyle(document.body).getPropertyValue(name).trim();
  if (bodyVal) return bodyVal;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function resolveColorToken(name: string, fallbackRgb: string): string {
  const val = readCssToken(name);
  return val || fallbackRgb;
}

function mixColors(colorA: string, colorB: string, t: number): string {
  const a = new THREE.Color().setStyle(colorA);
  const b = new THREE.Color().setStyle(colorB);
  a.lerp(b, t);
  return `#${a.getHexString()}`;
}

function scaleColorBrightness(hexOrCss: string, factor: number): string {
  const c = new THREE.Color().setStyle(hexOrCss);
  c.multiplyScalar(factor);
  c.r = Math.min(1, c.r);
  c.g = Math.min(1, c.g);
  c.b = Math.min(1, c.b);
  return `#${c.getHexString()}`;
}

/**
 * Resolves gallery scene colors and font families from CSS design tokens (`src/styles/tokens.css`).
 * Derives the poster cream paper tone (#EDEAE3-adjacent), lighting tints, and +8% focused copper.
 */
export function resolveGalleryTokens(): GalleryTokens {
  const ground = resolveColorToken('--ground', 'rgb(11, 12, 14)');
  const surface = resolveColorToken('--surface', 'rgb(18, 20, 23)');
  const surface2 = resolveColorToken('--surface-2', 'rgb(23, 26, 30)');
  const ink = resolveColorToken('--ink', 'rgb(236, 237, 239)');
  const ink70 = resolveColorToken('--ink-70', 'rgb(168, 172, 179)');
  const ink50 = resolveColorToken('--ink-50', 'rgb(125, 130, 139)');
  const line = resolveColorToken('--line', 'rgb(35, 38, 43)');
  const lineStrong = resolveColorToken('--line-strong', 'rgb(51, 56, 64)');
  const copper = resolveColorToken('--copper', 'rgb(201, 122, 70)');
  const copperInk = resolveColorToken('--copper-ink', 'rgb(138, 74, 36)');
  const blue = resolveColorToken('--blue', 'rgb(107, 140, 255)');
  const paper = resolveColorToken('--paper', 'rgb(242, 239, 233)');
  const paperInk = resolveColorToken('--paper-ink', 'rgb(11, 12, 14)');
  const paperInk70 = resolveColorToken('--paper-ink-70', 'rgb(62, 67, 75)');
  const paperInk50 = resolveColorToken('--paper-ink-50', 'rgb(91, 96, 105)');
  const paperLine = resolveColorToken('--paper-line', 'rgb(213, 208, 197)');
  const paperLineStrong = resolveColorToken('--paper-line-strong', 'rgb(181, 174, 160)');

  // Derive #EDEAE3-adjacent paper tone by stepping 16% from --paper toward --paper-line
  const posterPaper = readCssToken('--paper')
    ? mixColors(paper, paperLine, 0.16)
    : DERIVED_POSTER_PAPER;

  // Frame brightens 8% when focused
  const copperBright = scaleColorBrightness(copper, 1.08);

  // Warm halogen gallery spot and faint cool fill derived strictly from palette tokens
  const warmSpot = mixColors(paper, copper, 0.22);
  const coolFill = mixColors(ink, blue, 0.28);

  const sansVar = readCssToken('--font-geist-sans');
  const monoVar = readCssToken('--font-geist-mono');
  const serifVar = readCssToken('--font-instrument-serif');

  return {
    ground,
    surface,
    surface2,
    ink,
    ink70,
    ink50,
    line,
    lineStrong,
    copper,
    copperBright,
    copperInk,
    paper,
    posterPaper,
    paperInk,
    paperInk70,
    paperInk50,
    paperLine,
    paperLineStrong,
    warmSpot,
    coolFill,
    sansFont: sansVar
      ? `${sansVar}, ui-sans-serif, system-ui, sans-serif`
      : 'ui-sans-serif, system-ui, sans-serif',
    monoFont: monoVar
      ? `${monoVar}, ui-monospace, monospace`
      : 'ui-monospace, monospace',
    serifFont: serifVar
      ? `${serifVar}, ui-serif, Georgia, serif`
      : 'ui-serif, Georgia, serif',
  };
}
