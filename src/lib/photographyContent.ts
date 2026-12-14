import photographyData from '../../content/photography.json';

export type PhotoRatio = '1:1' | '16:9' | '4:5' | '3:4' | '3:2' | '16:10';

export interface PhotographyFrame {
  id: string;
  src: string;
  webp?: string;
  ratio: PhotoRatio;
  alt: string;
  caption: string;
}

export interface PhotographyFarmingSlot {
  src: string;
  webp?: string;
  alt: string;
  caption: string;
}

export interface PhotographyContent {
  meta: {
    title: string;
    kicker: string;
    display: string;
    deck: string;
    footer: string;
    frames: PhotographyFrame[];
    farming: PhotographyFarmingSlot;
  };
}

export const photographyContent = photographyData as PhotographyContent;

const RATIO_CLASS_MAP: Record<PhotoRatio, string> = {
  '1:1': 'aspect-square',
  '16:9': 'aspect-[16/9]',
  '4:5': 'aspect-[4/5]',
  '3:4': 'aspect-[3/4]',
  '3:2': 'aspect-[3/2]',
  '16:10': 'aspect-[16/10]',
};

const FRAME_DIMENSIONS_MAP: Record<string, { width: number; height: number }> = {
  beach: { width: 1080, height: 571 },
  trek: { width: 1280, height: 1600 },
  snail: { width: 1080, height: 1080 },
  andharban: { width: 720, height: 960 },
  tikona: { width: 1080, height: 1350 },
};

const RATIO_DIMENSIONS_MAP: Record<PhotoRatio, { width: number; height: number }> = {
  '1:1': { width: 1080, height: 1080 },
  '16:9': { width: 1080, height: 608 },
  '4:5': { width: 1280, height: 1600 },
  '3:4': { width: 720, height: 960 },
  '3:2': { width: 1200, height: 800 },
  '16:10': { width: 1280, height: 800 },
};

/**
 * Return the Tailwind aspect-ratio class for a photography frame ratio string.
 */
export function getPhotoRatioClass(ratio: PhotoRatio): string {
  return RATIO_CLASS_MAP[ratio] ?? 'aspect-square';
}

/**
 * Return intrinsic pixel dimensions for a photography frame.
 */
export function getPhotoDimensions(frame: Pick<PhotographyFrame, 'id' | 'ratio'>): {
  width: number;
  height: number;
} {
  return FRAME_DIMENSIONS_MAP[frame.id] ?? RATIO_DIMENSIONS_MAP[frame.ratio] ?? { width: 1080, height: 1080 };
}
