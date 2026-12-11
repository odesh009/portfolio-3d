/**
 * Single source of truth for the Studio 3D scene and UI token palette.
 * Every prop, surface, and accent in StudioScene and UI overlays must reference these tokens.
 */
export const STUDIO_PALETTE = {
  // Surfaces
  paper: '#F4F0E8',
  wall: '#EDE7DB',
  card: '#FBF9F4',
  cardVeil: 'rgba(251, 249, 244, 0.86)',

  // Text & Hairlines
  ink: '#14161A',
  graphite: '#232629',
  muted: '#6B6F76',
  hairline: '#E3DCCD',

  // Accent & Status
  copper: '#B7743B',
  copperSoft: '#E8D3C0',
  success: '#2E8B57',
  warning: '#B4761F',
  danger: '#A33A2B',

  // 3D Materials
  wood: '#C8A57B',
  metal: '#9AA0A8',
  shadow: '#161311',

  // Legacy StudioScene compatibility aliases
  green: '#2E8B57',
  blue: '#232629',
} as const;

export const {
  paper,
  wall,
  card,
  cardVeil,
  ink,
  graphite,
  muted,
  hairline,
  copper,
  copperSoft,
  success,
  warning,
  danger,
  wood,
  metal,
  shadow,
  green,
  blue,
} = STUDIO_PALETTE;

export type StudioPaletteColor = (typeof STUDIO_PALETTE)[keyof typeof STUDIO_PALETTE];
