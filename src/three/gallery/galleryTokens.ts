import * as THREE from 'three';

export interface GalleryTokens {
  /** Daylight room surfaces */
  galleryWall: string;
  galleryFloor: string;
  galleryCard: string;
  galleryFrame: string;
  galleryFrameFocus: string;
  galleryPhotoFrame: string;
  galleryInk: string;
  galleryInk70: string;
  galleryInk50: string;
  galleryLine: string;
  galleryFloorCenter: string;
  galleryFloorEdge: string;
  galleryWallAccent: string;
  gallerySkirting: string;
  galleryFloorLine: string;
  galleryPictureRail: string;
  galleryCeiling: string;
  galleryContactShadow: string;
  galleryCaptionPlate: string;
  galleryCaptionInk: string;
  galleryCaptionMeta: string;
  galleryVeil: string;

  /** Lighting */
  gallerySky: string;
  galleryBounce: string;

  /** Poster ink and the five rotating paint blocks */
  posterCream: string;
  posterPalette: string[];

  /** Shared accents and fonts */
  copper: string;
  monoFont: string;
  serifFont: string;
}

function readCssToken(name: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }
  const bodyVal = getComputedStyle(document.body).getPropertyValue(name).trim();
  if (bodyVal) return bodyVal;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function resolveColorToken(name: string, fallbackHex: string): string {
  const val = readCssToken(name);
  return val || fallbackHex;
}

function mixColors(colorA: string, colorB: string, t: number): string {
  const a = new THREE.Color().setStyle(colorA);
  const b = new THREE.Color().setStyle(colorB);
  a.lerp(b, t);
  return `#${a.getHexString()}`;
}

/**
 * Resolves the daylight gallery palette from CSS design tokens. Poster paints
 * use deeper gallery pigments of the site's copper/blue/green signals plus two
 * warm neutrals, so cream serif type keeps its edge under the bright lights.
 */
export function resolveGalleryTokens(): GalleryTokens {
  const galleryWall = resolveColorToken('--gallery-wall', '#FCFBF8');
  const galleryFloor = resolveColorToken('--gallery-floor', '#D3D1CC');
  const galleryFloorEdge = resolveColorToken('--gallery-floor-edge', '#C9C6BF');
  const gallerySkirting = resolveColorToken('--gallery-skirting', '#DCD6CC');
  const galleryFloorLine = resolveColorToken('--gallery-floor-line', '#C9C2B6');
  const galleryPictureRail = resolveColorToken('--gallery-picture-rail', '#DCD6CC');
  const galleryCeiling = resolveColorToken('--gallery-ceiling', '#F2F2EF');
  const galleryContactShadow = resolveColorToken('--gallery-contact-shadow', '#B9B2A6');
  const galleryCaptionPlate = resolveColorToken('--gallery-caption-plate', '#E9E6DF');
  const galleryCaptionInk = resolveColorToken('--gallery-caption-ink', '#4F4B46');
  const galleryCaptionMeta = resolveColorToken('--gallery-caption-meta', '#8A857E');
  const galleryCard = resolveColorToken('--gallery-card', '#F6F2EA');
  const galleryFrame = resolveColorToken('--gallery-frame', '#A98A66');
  const galleryPhotoFrame = resolveColorToken('--gallery-photo-frame', '#B9A489');
  const galleryInk = resolveColorToken('--gallery-ink', '#1A1A18');
  const galleryInk70 = resolveColorToken('--gallery-ink-70', '#4C4842');
  const galleryInk50 = resolveColorToken('--gallery-ink-50', '#7A746A');
  const galleryLine = resolveColorToken('--gallery-line', '#D8D1C4');
  const galleryVeil = resolveColorToken('--gallery-veil', 'rgba(246, 242, 234, 0.68)');
  const gallerySky = resolveColorToken('--gallery-sky', '#FFF7EC');
  const galleryBounce = resolveColorToken('--gallery-bounce', '#CBD3CC');
  const copper = resolveColorToken('--copper', '#C97A46');
  const posterCream = resolveColorToken('--gallery-poster-cream', '#F8F2E6');

  const posterCopper = resolveColorToken('--gallery-poster-copper', '#B2603A');
  const posterBlue = resolveColorToken('--gallery-poster-blue', '#465B9E');
  const posterGreen = resolveColorToken('--gallery-poster-green', '#2F6249');
  const posterSand = resolveColorToken('--gallery-poster-sand', '#B18A63');
  const posterClay = resolveColorToken('--gallery-poster-clay', '#8B6852');

  const monoVar = readCssToken('--font-geist-mono');
  const serifVar = readCssToken('--font-instrument-serif');

  return {
    galleryWall,
    galleryFloor,
    galleryCard,
    galleryFrame,
    // A whisper of lift marks the focused print without washing the oak out.
    galleryFrameFocus: mixColors(galleryFrame, posterCream, 0.12),
    galleryPhotoFrame,
    galleryInk,
    galleryInk70,
    galleryInk50,
    galleryLine,
    galleryFloorCenter: galleryFloor,
    galleryFloorEdge,
    galleryWallAccent: mixColors(galleryWall, galleryInk70, 0.035),
    gallerySkirting,
    galleryFloorLine,
    galleryPictureRail,
    galleryCeiling,
    galleryContactShadow,
    galleryCaptionPlate,
    galleryCaptionInk,
    galleryCaptionMeta,
    galleryVeil,

    gallerySky,
    galleryBounce,

    posterCream,
    posterPalette: [posterCopper, posterBlue, posterGreen, posterSand, posterClay],

    copper,
    monoFont: monoVar
      ? `${monoVar}, ui-monospace, monospace`
      : 'ui-monospace, monospace',
    serifFont: serifVar
      ? `${serifVar}, ui-serif, Georgia, serif`
      : 'ui-serif, Georgia, serif',
  };
}
