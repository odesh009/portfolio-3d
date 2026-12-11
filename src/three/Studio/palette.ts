/**
 * Single source of truth for the Studio 3D scene palette.
 * Every prop, surface, and accent in StudioScene must reference these tokens.
 */
export const STUDIO_PALETTE = {
  paper: '#F2EFE9',
  wall: '#EFE9DF',
  ink: '#14161A',
  graphite: '#24262B',
  metal: '#8A8F98',
  copper: '#B87333',
  green: '#3DDC84',
  blue: '#2F5BFF',
  wood: '#C9A480',
  shadow: '#161311',
} as const;

export type StudioPaletteColor = (typeof STUDIO_PALETTE)[keyof typeof STUDIO_PALETTE];
