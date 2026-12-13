import type { Vector3 } from 'three';
import type { JourneyRoom } from '@/lib/journeyContent';
import type { PhotographyFrame } from '@/lib/photographyContent';

/**
 * Closed ring gallery for /journey.
 *
 * The room is one 24-segment cylinder of plaster, radius 7.5 m and 3.4 m tall,
 * with no floor, no ceiling and no caps. The camera walks inside it at radius
 * 4.3 m and always looks outward, so the wall fills the frame and every piece
 * eventually comes round again. The hang is derived entirely from the content:
 * chapter posters and photographs alternate around the circle, one slot each,
 * with `step = 2π / (rooms.length + photos.length)`. Adding a room simply
 * tightens every slot; there is no z table or angle table to edit.
 *
 * All angles are radians in [0, 2π), measured around +Y from +X. The first
 * slot starts at -90° (the camera's initial view direction), so the first
 * chapter is square-on when the walk begins.
 */

export const RING_RADIUS = 7.5;
/** Twenty-four flat bays; smooth circular normals and a continuous UV wrap. */
export const RING_SEGMENTS = 24;
export const WALL_HEIGHT = 3.4;
export const WALL_BOTTOM = 0.15;
export const WALL_TOP = WALL_BOTTOM + WALL_HEIGHT;
export const WALL_CENTER_Y = (WALL_BOTTOM + WALL_TOP) / 2;
export const PLINTH_HEIGHT = 0.06;
export const PLINTH_COLOR = '#141518';
export const WALL_EDGE_COLOR = '#2A2B2E';
/** Plaster tone at the bright band; the glow quads lift it to ~rgb(255,250,243). */
export const WALL_BAND_COLOR = '#DEDBD5';

export const CAMERA_RADIUS = 4.3;
export const CAMERA_Y = 1.55;
export const CAMERA_FOV = 58;
export const CAMERA_LOOK_DISTANCE = 4.5;
export const FOCUS_STANDOFF = 2.4;

export const PIECE_CENTER_Y = 1.62;
export const CAPTION_WIDTH = 0.1;
export const CAPTION_HEIGHT = 0.04;
export const CAPTION_GAP = 0.012;
export const CAPTION_PLATE_COLOR = '#EFEDE8';
export const GLOW_SCALE = 1.1;
export const GLOW_ALPHA = 0.12;

export const START_ANGLE = -Math.PI / 2;
export const AUTO_WALK_IDLE_MS = 1200;
/** Station units per second; one unit is one piece slot. */
export const AUTO_WALK_UNITS_PER_SECOND = 0.09;

/**
 * Apothem of the 24-gon. Flat and gently curved pieces must sit inside the
 * nearest chord, otherwise the polygon wall would occlude their edges.
 */
export const WALL_APOTHEM = RING_RADIUS * Math.cos(Math.PI / RING_SEGMENTS);
export const PIECE_RADIUS = WALL_APOTHEM - 0.004;
/** The glow sits 2 mm behind the piece but still ahead of the plaster. */
export const GLOW_RADIUS = PIECE_RADIUS + 0.002;

export const PHOTO_PLACE = 'Pune & Sahyadris';

export interface RingCaption {
  line1: string;
  line2: string;
  meta: string;
}

interface RingPieceBase {
  id: string;
  slot: number;
  angle: number;
  width: number;
  height: number;
  centerY: number;
  kicker: string;
  title: string;
  caption: RingCaption;
}

export interface ChapterRingPiece extends RingPieceBase {
  kind: 'chapter';
  room: JourneyRoom;
  roomIndex: number;
}

export interface PhotoRingPiece extends RingPieceBase {
  kind: 'photo';
  frame: PhotographyFrame;
  photoIndex: number;
}

export type RingPiece = ChapterRingPiece | PhotoRingPiece;

const TWO_PI = Math.PI * 2;

/** Normalises any angle into [0, 2π). */
export function wrapTheta(theta: number): number {
  return ((theta % TWO_PI) + TWO_PI) % TWO_PI;
}

/** Signed shortest turn from `from` to `to`, in [-π, π). */
export function shortestAngle(from: number, to: number): number {
  let delta = (to - from) % TWO_PI;
  if (delta >= Math.PI) delta -= TWO_PI;
  if (delta < -Math.PI) delta += TWO_PI;
  return delta;
}

export function getRingStep(pieceCount: number): number {
  return pieceCount > 0 ? TWO_PI / pieceCount : 0;
}

function parseRatio(ratio: string): number {
  const [width, height] = ratio.split(':').map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || height <= 0) {
    return 1;
  }
  return width / height;
}

/**
 * Builds the full hang from content. Chapter posters take even slots and
 * photographs odd slots; if one list is longer, the leftovers follow in order.
 * Widths are deterministic from the content index, never random.
 */
export function buildRingPieces(
  rooms: readonly JourneyRoom[],
  photos: readonly PhotographyFrame[]
): RingPiece[] {
  const total = rooms.length + photos.length;
  if (total === 0) return [];

  const step = getRingStep(total);
  const pieces: RingPiece[] = [];
  let slot = 0;
  const pairs = Math.max(rooms.length, photos.length);

  for (let i = 0; i < pairs; i++) {
    if (i < rooms.length) {
      const room = rooms[i];
      const width = 0.85 + 0.35 * ((i * 7) % 3);
      const height = width * 1.3;
      pieces.push({
        kind: 'chapter',
        id: `room:${room.id}`,
        slot,
        angle: wrapTheta(START_ANGLE + slot * step),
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
      const width = 0.75 + 0.2 * ((i * 7) % 3);
      const rat = parseRatio(frame.ratio);
      const height = width / rat;
      pieces.push({
        kind: 'photo',
        id: `photo:${frame.id}`,
        slot,
        angle: wrapTheta(START_ANGLE + slot * step),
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

/** The piece whose angle is nearest a wrapped θ. Returns -1 for an empty ring. */
export function getNearestPieceIndex(pieces: readonly RingPiece[], theta: number): number {
  if (pieces.length === 0) return -1;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pieces.length; i++) {
    const distance = Math.abs(shortestAngle(theta, pieces[i].angle));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

export function getPieceAriaLabel(piece: RingPiece): string {
  return piece.kind === 'chapter'
    ? `Chapter ${piece.room.index}: ${piece.room.title}`
    : `Photograph: ${piece.frame.caption}`;
}

/**
 * Orbit pose: the camera sits inside the ring at 4.3 m and looks radially
 * outward at the plaster. `bob` moves the eye height without changing the
 * aim, so the wall gently breathes as the walk moves.
 */
export function computeOrbitCameraPose(
  theta: number,
  bob: number,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const x = CAMERA_RADIUS * cos;
  const z = CAMERA_RADIUS * sin;
  outPosition.set(x, CAMERA_Y + bob, z);
  outLookAt.set(
    x + cos * CAMERA_LOOK_DISTANCE,
    CAMERA_Y + bob,
    z + sin * CAMERA_LOOK_DISTANCE
  );
}

/**
 * Clicked pose: 2.4 m off the piece on its inward normal, at its centre
 * height, looking square-on at the artwork.
 */
export function computeFocusCameraPose(
  piece: RingPiece,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const cos = Math.cos(piece.angle);
  const sin = Math.sin(piece.angle);
  const wallX = PIECE_RADIUS * cos;
  const wallZ = PIECE_RADIUS * sin;
  outLookAt.set(wallX, piece.centerY, wallZ);
  outPosition.set(
    wallX - cos * FOCUS_STANDOFF,
    piece.centerY,
    wallZ - sin * FOCUS_STANDOFF
  );
}

export interface CaptionPlacement {
  angle: number;
  y: number;
  radius: number;
  rotationY: number;
}

/**
 * Caption centre. The plate is left-aligned with the piece, 1.2 cm below its
 * bottom edge; the angle offset converts that horizontal offset to the arc.
 */
export function getCaptionPlacement(piece: RingPiece): CaptionPlacement {
  const angle =
    piece.angle + (-piece.width * 0.5 + CAPTION_WIDTH * 0.5) / PIECE_RADIUS;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    angle,
    y: piece.centerY - piece.height * 0.5 - CAPTION_GAP - CAPTION_HEIGHT * 0.5,
    radius: PIECE_RADIUS - 0.001,
    rotationY: Math.atan2(-cos, -sin),
  };
}

export interface SpotlightPlacement {
  position: [number, number, number];
  target: [number, number, number];
}

/** 0.6 m off the plaster and 1.0 m above the piece, aimed at its centre. */
export function getSpotlightPlacement(piece: RingPiece): SpotlightPlacement {
  const cos = Math.cos(piece.angle);
  const sin = Math.sin(piece.angle);
  const lightRadius = RING_RADIUS - 0.6;
  return {
    position: [
      lightRadius * cos,
      piece.centerY + 1.0,
      lightRadius * sin,
    ],
    target: [PIECE_RADIUS * cos, piece.centerY, PIECE_RADIUS * sin],
  };
}
