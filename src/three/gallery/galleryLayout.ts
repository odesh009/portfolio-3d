import type { Vector3 } from 'three';
import type { JourneyRoom } from '@/lib/journeyContent';
import type { PhotographyFrame } from '@/lib/photographyContent';

/**
 * Night ring: one dark room, a 9 m plaster wall around the whole 360°, and a
 * visitor who drifts past it forever. The camera sits off-centre at 3.4 m, so
 * the wall sweeps away to both sides of the frame instead of reading as a
 * straight band. Stations are evenly spaced around the ring and the hang is
 * endless — θ wraps modulo 2π and walking past the last piece runs into the
 * first.
 *
 * Internally the walk is kept unwrapped so the bob and roll phases stay
 * continuous across the 2π seam; every position is derived with sin/cos, which
 * are periodic, and station selection uses the shortest angular delta.
 */

const TAU = Math.PI * 2;

/** Room */
export const RING_RADIUS = 9;
export const WALL_BOTTOM = 0.1;
export const WALL_HEIGHT = 3.2;
export const WALL_TOP = WALL_BOTTOM + WALL_HEIGHT;
export const WALL_SEGMENTS = 32;
/**
 * The 32-gon is circumscribed on the 9 m circle: every flat face is tangent at
 * 9 m and the joints stand ~4 cm proud of it. That keeps the whole interior
 * surface at radius ≥ 9, so a flat print only needs the 9 m sagitta clearance
 * and can never disappear behind a facet.
 */
export const WALL_VERTEX_RADIUS = RING_RADIUS / Math.cos(Math.PI / WALL_SEGMENTS);
export const WALL_COLOR = '#C9C3B6';
export const WALL_ROUGHNESS = 0.92;
export const WALL_METALNESS = 0;
export const WALL_BUMP_SCALE = 0.02;
export const VOID_COLOR = '#0B0C0E';

/** A 5 cm plinth under the wall, and a hairline reveal at its top edge. */
export const PLINTH_COLOR = '#16181A';
export const PLINTH_HEIGHT = 0.05;
export const REVEAL_COLOR = '#2A2C2E';
export const REVEAL_HEIGHT = 0.011;

/** Camera: 3.4 m from the centre at eye height, outward, 46° lens. */
export const CAMERA_RADIUS = 3.4;
export const CAMERA_Y = 1.55;
export const CAMERA_LOOK_Y = 1.7;
export const CAMERA_FOV = 46;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 40;

/**
 * Light: a warm ambient floor reads the plaster as a surface, one pale
 * directional fill rakes its edges, and one copper spot defines each pool.
 */
export const AMBIENT_INTENSITY = 0.45;
export const AMBIENT_COLOR = '#FFD9B8';
export const FILL_INTENSITY = 0.18;
export const FILL_COLOR = '#FFE8D2';
export const FILL_POSITION: [number, number, number] = [0, 3, 4];
export const SPOT_COLOR = '#FFB27A';
export const SPOT_INTENSITY = 14;
export const SPOT_DISTANCE = 5;
export const SPOT_DECAY = 2.0;
export const SPOT_ANGLE = 0.26;
export const SPOT_PENUMBRA = 0.5;
export const SPOT_STANDOFF = 0.45;
export const SPOT_LIFT = 0.55;
/** Aim 12 cm above centre so the cone dies before it reaches the plinth. */
export const SPOT_TARGET_RISE = 0.12;
export const MAX_STATION_LIGHTS = 8;

/** The hang: poster, photograph, poster, photograph ... from −90°. */
export const STATION_START_ANGLE = -Math.PI / 2;
/**
 * One eye line for the whole ring. Every centre is derived from this constant,
 * never from a piece's own height, so the hang reads hung rather than scattered.
 */
export const PIECE_CENTER_Y = 1.62;
export const PIECE_STANDOFF_MIN = 0.02;
/** Extra clearance so the widest print's corners stay inside the plaster. */
export const PIECE_STANDOFF_CLEARANCE = 0.003;
export const POSTER_WIDTH_BASE = 1.0;
export const POSTER_WIDTH_STEP = 0.45;
export const POSTER_ASPECT = 1.34;
export const PHOTO_WIDTH_BASE = 0.9;
export const PHOTO_WIDTH_STEP = 0.35;
export const PHOTO_PLACE = 'Pune & Sahyadris';

/**
 * Print faces are unlit: a basic material keeps the cream paper and its ink at
 * full contrast in a dark room instead of disappearing into the spot's falloff.
 * The scalar is a linear colour multiplier (0.92 poster, 0.95 photograph).
 */
export const POSTER_FACE_LIGHTNESS = 0.92;
export const PHOTO_FACE_LIGHTNESS = 0.95;

/** Mount: a 1 px copper hairline, 2 cm outside each print's edge. */
export const FRAME_GAP = 0.02;
export const FRAME_COLOR = '#C97A46';
export const FRAME_OPACITY = 0.8;
/** A 4 mm bar reads as ~1 px from the 3.4 m walk. */
export const FRAME_THICKNESS = 0.004;
export const FRAME_STANDOFF = 0.001;

/** Caption: mono 10 px uppercase on a warm grey plate, under the bottom-left. */
export const CAPTION_GAP = 0.014;
export const CAPTION_HEIGHT = 0.068;
export const CAPTION_FONT_WORLD = 0.021;
export const CAPTION_PLATE_COLOR = '#C9C2B4';
export const CAPTION_PLATE_OPACITY = 0.9;
export const CAPTION_INK = '#3A3733';

/** Clicked pose: square-on, 2.2 m out along the station's normal. */
export const FOCUS_STANDOFF = 2.2;

/** Walk */
export const WHEEL_SENSITIVITY = 0.0009;
export const DRAG_SENSITIVITY = 0.0032;
export const DAMPING_RATE = 4.2;
export const POSE_DAMPING_RATE = 5.0;
export const WALK_EPSILON = 0.0004;
export const POSE_EPSILON = 0.0004;
export const IDLE_DELAY_MS = 1200;
export const IDLE_CRAWL_SPEED = 0.0016;
export const BOB_AMPLITUDE = 0.012;
export const BOB_FREQUENCY = 7;
export const ROLL_AMPLITUDE = 0.002;
export const ROLL_FREQUENCY = 3.5;
/** Angular speed that maps to full bob and roll amplitude. */
export const MOTION_SPEED_NORM = 0.55;

export function wrapAngle(angle: number): number {
  return ((angle % TAU) + TAU) % TAU;
}

/** Signed shortest turn from `from` to `to`, in [-π, π). */
export function shortestAngleDelta(from: number, to: number): number {
  let delta = (to - from) % TAU;
  if (delta >= Math.PI) delta -= TAU;
  if (delta < -Math.PI) delta += TAU;
  return delta;
}

/** The copy of `angle` nearest to `reference`, so jumps never unwind the ring. */
export function nearestEquivalentAngle(angle: number, reference: number): number {
  return reference + shortestAngleDelta(reference, angle);
}

/**
 * Slot 0 sits at −90°; later slots run clockwise around the ring, so the
 * right-hand "next" control, the wheel and the tick ring all advance together.
 */
export function stationAngle(slot: number, total: number): number {
  return STATION_START_ANGLE - (slot * TAU) / Math.max(1, total);
}

export interface GalleryCaption {
  line1: string;
  line2: string;
}

interface GalleryPieceBase {
  id: string;
  slot: number;
  /** Station angle, unwrapped from −90°. */
  angle: number;
  /** Radial distance of the print plane from the centre. */
  radius: number;
  /** Distance the print is held off the plaster. */
  standoff: number;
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
 * A flat print on a concave wall needs clearance at its outer corners: a plane
 * tangent to the plaster at its centre would sink behind the wall at the edges.
 * This is the exact sagitta clearance for the plane's half-span, plus 3 mm.
 */
function standoffFor(halfSpan: number): number {
  const sagitta =
    RING_RADIUS - Math.sqrt(Math.max(0, RING_RADIUS * RING_RADIUS - halfSpan * halfSpan));
  return Math.max(PIECE_STANDOFF_MIN, sagitta + PIECE_STANDOFF_CLEARANCE);
}

export function getCaptionWidth(line1: string, line2: string): number {
  const chars = Math.max(line1.length, line2.length);
  // 0.63 em per mono glyph at the caption's world font size, plus 2 cm padding.
  return Math.min(0.9, Math.max(0.28, chars * CAPTION_FONT_WORLD * 0.63 + 0.02));
}

export interface CaptionPlacement {
  /** Local x on the station's face: left-aligned with the print. */
  offsetX: number;
  /** Centre height of the caption plane. */
  y: number;
  width: number;
}

export function getCaptionPlacement(piece: GalleryPiece): CaptionPlacement {
  const width = getCaptionWidth(piece.caption.line1, piece.caption.line2);
  return {
    width,
    offsetX: -piece.width * 0.5 + width * 0.5,
    y: piece.centerY - piece.height * 0.5 - CAPTION_GAP - CAPTION_HEIGHT * 0.5,
  };
}

/**
 * Builds the endless hang: n = rooms + photos stations, alternating chapter
 * poster → photograph from −90°. If one side runs out the remainder continues
 * in the same medium. Widths are deterministic, never random.
 */
export function buildGalleryPieces(
  rooms: readonly JourneyRoom[],
  photos: readonly PhotographyFrame[]
): GalleryPiece[] {
  const total = rooms.length + photos.length;
  if (total === 0) return [];

  const pieces: GalleryPiece[] = [];
  let slot = 0;
  let roomIndex = 0;
  let photoIndex = 0;
  let wantPoster = true;

  while (slot < total) {
    const angle = stationAngle(slot, total);
    const takePoster =
      (wantPoster && roomIndex < rooms.length) || photoIndex >= photos.length;

    if (takePoster && roomIndex < rooms.length) {
      const room = rooms[roomIndex];
      const width = POSTER_WIDTH_BASE + POSTER_WIDTH_STEP * ((roomIndex * 7) % 3);
      const height = width * POSTER_ASPECT;
      const standoff = standoffFor(width * 0.5 + FRAME_GAP);
      pieces.push({
        kind: 'chapter',
        id: `room:${room.id}`,
        slot,
        angle,
        radius: RING_RADIUS - standoff,
        standoff,
        width,
        height,
        centerY: PIECE_CENTER_Y,
        room,
        roomIndex,
        kicker: `CHAPTER ${room.index} · ${room.year.toUpperCase()}`,
        title: room.title,
        caption: {
          line1: room.title.toUpperCase(),
          line2: `${room.year} · ${room.place.toUpperCase()}`,
        },
      });
      roomIndex += 1;
      wantPoster = false;
    } else if (photoIndex < photos.length) {
      const frame = photos[photoIndex];
      const width = PHOTO_WIDTH_BASE + PHOTO_WIDTH_STEP * ((photoIndex * 5) % 2);
      const height = width / parseRatio(frame.ratio);
      const standoff = standoffFor(width * 0.5 + FRAME_GAP);
      pieces.push({
        kind: 'photo',
        id: `photo:${frame.id}`,
        slot,
        angle,
        radius: RING_RADIUS - standoff,
        standoff,
        width,
        height,
        centerY: PIECE_CENTER_Y,
        frame,
        photoIndex,
        kicker: `PHOTOGRAPH ${String(photoIndex + 1).padStart(2, '0')} · ${PHOTO_PLACE.toUpperCase()}`,
        title: frame.caption,
        caption: {
          line1: frame.caption.toUpperCase(),
          line2: `PHOTOGRAPH ${String(photoIndex + 1).padStart(2, '0')} · ${PHOTO_PLACE.toUpperCase()}`,
        },
      });
      photoIndex += 1;
      wantPoster = true;
    } else {
      break;
    }

    slot += 1;
  }

  return pieces;
}

/** The station whose centre is nearest the camera's current walk angle. */
export function getActivePieceIndex(
  pieces: readonly GalleryPiece[],
  theta: number
): number {
  if (pieces.length === 0) return -1;
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pieces.length; i += 1) {
    const distance = Math.abs(shortestAngleDelta(pieces[i].angle, theta));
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
 * Walk pose: on the 3.4 m circle facing the wall, with the eye-lift bob. The
 * aim is level with the hang, a touch above eye height.
 */
export function computeWalkCameraPose(
  theta: number,
  bob: number,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const angle = wrapAngle(theta);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  outPosition.set(CAMERA_RADIUS * sin, CAMERA_Y + bob, CAMERA_RADIUS * cos);
  outLookAt.set(RING_RADIUS * sin, CAMERA_LOOK_Y, RING_RADIUS * cos);
}

/**
 * Clicked pose: square-on at the print's centre height, 2.2 m out along the
 * station's inward normal.
 */
export function computeFocusCameraPose(
  piece: GalleryPiece,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const sin = Math.sin(piece.angle);
  const cos = Math.cos(piece.angle);
  const pieceRadius = RING_RADIUS - piece.standoff;
  const cameraRadius = pieceRadius - FOCUS_STANDOFF;
  outLookAt.set(pieceRadius * sin, piece.centerY, pieceRadius * cos);
  outPosition.set(cameraRadius * sin, piece.centerY, cameraRadius * cos);
}
