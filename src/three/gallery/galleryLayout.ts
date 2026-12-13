import type { Vector3 } from 'three';
import type { JourneyRoom } from '@/lib/journeyContent';
import type { PhotographyFrame } from '@/lib/photographyContent';

/**
 * Parabolic gallery wall for /journey.
 *
 * The reference site's own constants: a 30 m parabola, `drop` 1.35, a 42°
 * lens 10 m back, and a white ribbon at 0.45 opacity over a #1B1815 void.
 * The wall is that parabola in plan — 60 segments, z = -drop·(1 - s²) — swept
 * vertically from y 0.1 to 3.5. The middle of the wall recedes 1.35 m, so the
 * band visibly bows away at the centre of the frame, and every piece hung on
 * it turns with the local normal toward the mean camera position.
 *
 * The walk is one metre parameter, u ∈ [-15, 15), along the wall. Input moves
 * the target; the scene damps the current value toward it. u wraps modulo 30,
 * so walking past one end reappears at the other — the endless loop.
 */

/** 30 m wall in 60 segments, exactly the reference's ribbon. */
export const WALL_WIDTH = 30;
export const WALL_HALF = WALL_WIDTH / 2;
export const WALL_DROP = 1.35;
export const WALL_SEGMENTS = 60;
export const WALL_HEIGHT = 3.4;
export const WALL_BOTTOM = 0.1;
export const WALL_TOP = WALL_BOTTOM + WALL_HEIGHT;
export const WALL_COLOR = '#FFFFFF';
export const WALL_OPACITY = 0.45;
/** A second copy 5 cm behind fakes thickness at the silhouette. */
export const WALL_BACK_DEPTH = 0.05;
export const WALL_BACK_OPACITY = 0.12;
export const VOID_COLOR = '#1B1815';

/** The reference camera: fov 42, 10 m back, just above the hang's centre. */
export const CAMERA_FOV = 42;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 60;
export const CAMERA_Y = 1.55;
export const CAMERA_Z = 10;
export const CAMERA_LOOK_Y = 1.7;
/** z = 10 - 0.08·(u² / 15): a small step closer at the ends. */
export const CAMERA_BOW = 0.08;

/** Clicked pose: 2.4 m off the wall on the piece's own normal. */
export const FOCUS_STANDOFF = 2.4;

export const WALK_HALF = 15;
export const WALK_SPAN = 30;
export const START_WALK = 0;
export const AUTO_WALK_IDLE_MS = 1200;
/** Idle drift along the wall, metres per second. */
export const AUTO_WALK_SPEED = 0.55;

/** The hang spans 24 m of the 30 m wall, one slot per piece. */
export const HANG_WIDTH = 24;
export const HANG_HALF = HANG_WIDTH / 2;
export const PIECE_CENTER_Y = 1.62;
/** Pieces sit 1 cm off the plaster; the pool is 2 mm off it. */
export const PIECE_STANDOFF = 0.01;
export const GLOW_STANDOFF = 0.002;
export const GLOW_SCALE_WIDTH = 1.05;
export const GLOW_SCALE_HEIGHT = 1.25;
/** A 13 × 4.8 cm plate, legible from the walk without becoming a placard. */
export const CAPTION_WIDTH = 0.13;
export const CAPTION_HEIGHT = 0.048;
export const CAPTION_GAP = 0.014;

export const PHOTO_PLACE = 'Pune & Sahyadris';

/** Wall depth at `u`: the reference's y = -drop·(1 - s²), rotated into plan. */
export function wallZAt(u: number): number {
  const half = WALL_HALF;
  const s = Math.min(1, Math.max(-1, u / half));
  return -WALL_DROP * (1 - s * s);
}

/** Local normal turn, in radians about +Y, toward the mean camera position. */
export function getWallRotationY(u: number): number {
  const clamped = Math.min(WALL_HALF, Math.max(-WALL_HALF, u));
  const slope = (2 * WALL_DROP * clamped) / (WALL_HALF * WALL_HALF);
  return Math.atan2(-slope, 1);
}

/** Wraps any walk value into [-15, 15). */
export function wrapWalk(walk: number): number {
  return ((walk + WALK_HALF) % WALK_SPAN + WALK_SPAN) % WALK_SPAN - WALK_HALF;
}

/** Signed shortest step from one walk value to another, in [-15, 15). */
export function shortestWalkDelta(from: number, to: number): number {
  let delta = (to - from) % WALK_SPAN;
  if (delta >= WALK_HALF) delta -= WALK_SPAN;
  if (delta < -WALK_HALF) delta += WALK_SPAN;
  return delta;
}

export interface GalleryCaption {
  line1: string;
  line2: string;
  meta: string;
}

interface GalleryPieceBase {
  id: string;
  slot: number;
  /** Metres along the wall, in [-15, 15). */
  u: number;
  /** Depth on the parabola at `u`. */
  z: number;
  /** Turn about +Y so the piece follows the wall's normal. */
  rotationY: number;
  width: number;
  height: number;
  centerY: number;
  kicker: string;
  title: string;
  caption: GalleryCaption;
}

export interface ChapterGalleryPiece extends GalleryPieceBase {
  kind: 'chapter';
  room: JourneyRoom;
  roomIndex: number;
}

export interface PhotoGalleryPiece extends GalleryPieceBase {
  kind: 'photo';
  frame: PhotographyFrame;
  photoIndex: number;
}

export type GalleryPiece = ChapterGalleryPiece | PhotoGalleryPiece;

function parseRatio(ratio: string): number {
  const [width, height] = ratio.split(':').map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || height <= 0) {
    return 1;
  }
  return width / height;
}

/**
 * Builds the full hang from content: 24 m of the wall, evenly spaced, with
 * chapter posters and photographs alternating one slot each. Widths are
 * deterministic from the content index, never random. The first piece sits at
 * u = -12 and the last at u = +12, leaving 3 m of bare wall at either end.
 */
export function buildGalleryPieces(
  rooms: readonly JourneyRoom[],
  photos: readonly PhotographyFrame[]
): GalleryPiece[] {
  const total = rooms.length + photos.length;
  if (total === 0) return [];

  const stepU = total > 1 ? HANG_WIDTH / (total - 1) : 0;
  const startU = total > 1 ? -HANG_HALF : 0;
  const pieces: GalleryPiece[] = [];
  let slot = 0;
  const pairs = Math.max(rooms.length, photos.length);

  for (let i = 0; i < pairs; i++) {
    if (i < rooms.length) {
      const room = rooms[i];
      const u = startU + slot * stepU;
      const width = 0.95 + 0.4 * ((i * 7) % 3);
      const height = width * 1.35;
      pieces.push({
        kind: 'chapter',
        id: `room:${room.id}`,
        slot,
        u,
        z: wallZAt(u),
        rotationY: getWallRotationY(u),
        width,
        height,
        centerY: PIECE_CENTER_Y,
        room,
        roomIndex: i,
        kicker: `CHAPTER ${room.index} · ${room.place.toUpperCase()}`,
        title: room.title,
        caption: {
          line1: room.title,
          line2: room.subtitle,
          meta: `${room.year} · ${room.place.toUpperCase()}`,
        },
      });
      slot += 1;
    }

    if (i < photos.length) {
      const frame = photos[i];
      const u = startU + slot * stepU;
      const width = 0.8 + 0.3 * ((i * 5) % 2);
      const rat = parseRatio(frame.ratio);
      const height = width / rat;
      pieces.push({
        kind: 'photo',
        id: `photo:${frame.id}`,
        slot,
        u,
        z: wallZAt(u),
        rotationY: getWallRotationY(u),
        width,
        height,
        centerY: PIECE_CENTER_Y,
        frame,
        photoIndex: i,
        kicker: `PHOTOGRAPH ${String(i + 1).padStart(2, '0')} · ${PHOTO_PLACE.toUpperCase()}`,
        title: frame.caption,
        caption: {
          line1: frame.caption,
          line2: PHOTO_PLACE,
          meta: 'PHOTOGRAPH · 2026',
        },
      });
      slot += 1;
    }
  }

  return pieces;
}

/** The piece whose u is nearest the camera's walk position. */
export function getCenteredPieceIndex(
  pieces: readonly GalleryPiece[],
  walk: number
): number {
  if (pieces.length === 0) return -1;
  const current = wrapWalk(walk);
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pieces.length; i++) {
    const distance = Math.abs(shortestWalkDelta(pieces[i].u, current));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

export function getPieceAriaLabel(piece: GalleryPiece): string {
  return piece.kind === 'chapter'
    ? `Chapter ${piece.room.index}: ${piece.room.title}`
    : `Photograph: ${piece.frame.caption}`;
}

/**
 * Walk pose: x is u, z steps 1.2 m closer at the ends. The aim stays level and
 * faces straight down the wall, so walking is a lateral slide along the hang;
 * `bob` lifts the eye without changing the aim.
 */
export function computeWalkCameraPose(
  walk: number,
  bob: number,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const u = wrapWalk(walk);
  const z = CAMERA_Z - CAMERA_BOW * ((u * u) / WALK_HALF);
  outPosition.set(u, CAMERA_Y + bob, z);
  outLookAt.set(u, CAMERA_LOOK_Y, 0);
}

/**
 * Clicked pose: 2.4 m out along the piece's normal, at its centre height,
 * looking square-on at the artwork.
 */
export function computeFocusCameraPose(
  piece: GalleryPiece,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const nX = Math.sin(piece.rotationY);
  const nZ = Math.cos(piece.rotationY);
  outLookAt.set(piece.u, piece.centerY, piece.z);
  outPosition.set(
    piece.u + nX * FOCUS_STANDOFF,
    piece.centerY,
    piece.z + nZ * FOCUS_STANDOFF
  );
}

export interface CaptionPlacement {
  /** Local x on the piece's face: left-aligned with the print. */
  offsetX: number;
  /** World-space height of the plate's centre. */
  y: number;
}

/**
 * Caption centre: the plate is left-aligned with the piece, 1.4 cm below its
 * bottom edge.
 */
export function getCaptionPlacement(piece: GalleryPiece): CaptionPlacement {
  return {
    offsetX: -piece.width * 0.5 + CAPTION_WIDTH * 0.5,
    y: piece.centerY - piece.height * 0.5 - CAPTION_GAP - CAPTION_HEIGHT * 0.5,
  };
}
