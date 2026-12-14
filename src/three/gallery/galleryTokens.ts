/**
 * Colours and type for the night-ring gallery. The room's plaster, copper
 * light and void are fixed in galleryLayout; these tokens only dress the paper
 * prints so they follow the site's CSS design tokens when they are available.
 */

export interface GalleryTokens {
  /** Cream poster paper (#EFEAE0). */
  posterCream: string;
  /** Poster ink, used for the chapter number and serif title. */
  posterInk: string;
  /** Softer ink for the body and foot of a poster. */
  posterInk70: string;
  /** Caption ink — the site's ink-50. */
  captionInk: string;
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
  return readCssToken(name) || fallbackHex;
}

export function resolveGalleryTokens(): GalleryTokens {
  const monoVar = readCssToken('--font-geist-mono');
  const serifVar = readCssToken('--font-instrument-serif');

  return {
    posterCream: resolveColorToken('--gallery-poster-cream', '#EFEAE0'),
    posterInk: resolveColorToken('--gallery-ink', '#1A1A18'),
    posterInk70: resolveColorToken('--gallery-ink-70', '#4C4842'),
    captionInk: resolveColorToken('--ink-50', '#7D828B'),
    copper: resolveColorToken('--copper', '#C97A46'),
    monoFont: monoVar
      ? `${monoVar}, ui-monospace, monospace`
      : 'ui-monospace, monospace',
    serifFont: serifVar
      ? `${serifVar}, ui-serif, Georgia, serif`
      : 'ui-serif, Georgia, serif',
  };
}
