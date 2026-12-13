import type { Vector3 } from 'three';

/**
 * Two-wall daylight corridor for /journey.
 *
 * The room is 34 m long, 6.2 m wide and 3.4 m tall. Its centreline bows very
 * gently to the right, x = 0.9 sin(z / 26); each wall sits 3.1 m out along the
 * local normal. The bow peaks at 0.9 m and starts at a slope of 0.0346 at
 * z = 0, so it reads as architecture rather than a snake. Seven chapter
 * posters alternate left/right at a 4.5 m station pitch, with one photograph
 * on the opposite wall at each of the first six stations.
 *
 * The walk parameter is metres along z, 0..32, from the camera's z = 1.2 start
 * to z = 33.2. Everything below is pure math so the render loop can read it
 * without allocating.
 */

export const ROOM_LENGTH = 34;
export const ROOM_WIDTH = 6.2;
export const HALF_WIDTH = ROOM_WIDTH / 2;
export const WALL_HEIGHT = 3.4;

export const WALK_START_Z = 1.2;
export const WALK_MAX = 32;
export const CAMERA_Y = 1.55;
export const CAMERA_FOV = 40;
/** Portrait canvases need a wider vertical fov to fit a 1.15 m print at 2.6 m. */
export const CAMERA_PORTRAIT_FOV = 56;
export const YAW_DEG = 12;
export const YAW_RAD = (YAW_DEG * Math.PI) / 180;
export const CAMERA_LOOK_AHEAD = 4.5;

/** Click framing: square-on, 2.6 m out from the print's wall plane. */
export const FOCUS_STANDOFF = 2.6;

export const POSTER_Z = [6, 10.5, 15, 19.5, 24, 28, 31.5] as const;
/** Walking direction is +z; -1 is the wall on the left, +1 the wall on the right. */
export const POSTER_SIDES = [-1, 1, -1, 1, -1, 1, -1] as const;
export const POSTER_WIDTH = 1.15;
export const POSTER_HEIGHT = 1.5;
export const POSTER_CENTER_Y = 1.6;

/** Prints hang flush on the plaster; this is their offset from the wall plane. */
export const PRINT_OFFSET = 0.002;
/** The baked contact shadow sits just behind the print, 2 cm down and right. */
export const CONTACT_SHADOW_OFFSET = 0.02;
export const CONTACT_SHADOW_SCALE = 1.08;

/**
 * Caption plate: 11 x 4.5 cm, sitting 1.5 cm under the print's bottom-left.
 * The plate is left-aligned with the print edge, not centred under it.
 */
export const CAPTION_WIDTH = 0.11;
export const CAPTION_HEIGHT = 0.045;
export const CAPTION_GAP = 0.015;

export const PHOTO_CENTER_Y = 1.55;

export const WALL_INSET = 0.002;
export const SKIRTING_HEIGHT = 0.07;
export const JUNCTION_LINE_HEIGHT = 0.008;
export const TRIM_INSET = 0.004;
/** Number of wall quads per side following the spline. */
export const WALL_SEGMENTS = 12;

/**
 * The collection's published location line. The photography page already
 * describes the frames as "Pune & Sahyadris"; use that on the photo plates
 * rather than inventing a location for each frame.
 */
export const PHOTO_CAPTION_PLACE = 'Pune & Sahyadris';

export interface PhotoHangSource {
  id: string;
  src: string;
  webp?: string;
  ratio: string;
  caption: string;
}

export interface PhotoHangDefinition {
  frameId: string;
  z: number;
  side: -1 | 1;
  width: number;
}

/**
 * Six photographs, chosen from content/photography.json, on the wall opposite
 * the chapter print at the same z. Width varies 0.9–1.3 m; the height always
 * follows the frame's own ratio so nothing is stretched.
 */
export const PHOTO_HANGS: readonly PhotoHangDefinition[] = [
  { frameId: 'eagle', z: 6, side: 1, width: 1.0 },
  { frameId: 'beach', z: 10.5, side: -1, width: 1.3 },
  { frameId: 'ants', z: 15, side: 1, width: 0.9 },
  { frameId: 'snail', z: 19.5, side: -1, width: 0.95 },
  { frameId: 'andharban', z: 24, side: 1, width: 1.1 },
  { frameId: 'tikona', z: 28, side: -1, width: 1.0 },
];

export interface CurveFrame {
  x: number;
  z: number;
  /** Unit tangent, heading down the corridor (+z). */
  tx: number;
  tz: number;
  /** Unit normal pointing to the right-hand wall. */
  nx: number;
  nz: number;
}

export interface ChapterHangSpec {
  index: number;
  z: number;
  side: -1 | 1;
  wallX: number;
  wallZ: number;
  inwardX: number;
  inwardZ: number;
  rotationY: number;
  width: number;
  height: number;
  centerY: number;
}

export interface PhotoHangSpec {
  index: number;
  frameId: string;
  textureUrl: string;
  caption: string;
  place: string;
  z: number;
  side: -1 | 1;
  wallX: number;
  wallZ: number;
  inwardX: number;
  inwardZ: number;
  rotationY: number;
  width: number;
  height: number;
  centerY: number;
}

export function clampWalk(walk: number): number {
  return Math.min(WALK_MAX, Math.max(0, walk));
}

/**
 * Gentle 0.9 m lateral bow across the room: 0.9 sin(z / 26). Slope at z = 0
 * is 0.9 / 26 = 0.0346.
 */
export function curveX(z: number): number {
  return 0.9 * Math.sin(z / 26);
}

export function curveSlope(z: number): number {
  return (0.9 / 26) * Math.cos(z / 26);
}

/** Writes the local tangent/normal frame; pass `out` to stay allocation-free. */
export function getCurveFrame(z: number, out?: CurveFrame): CurveFrame {
  const slope = curveSlope(z);
  const invLen = 1 / Math.sqrt(1 + slope * slope);
  const frame = out ?? ({} as CurveFrame);
  frame.x = curveX(z);
  frame.z = z;
  frame.tx = slope * invLen;
  frame.tz = invLen;
  frame.nx = invLen;
  frame.nz = -slope * invLen;
  return frame;
}

export function getNearestChapterIndex(z: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < POSTER_Z.length; i++) {
    const distance = Math.abs(z - POSTER_Z[i]);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

export function getActiveChapterIndexFromWalk(walk: number): number {
  return getNearestChapterIndex(WALK_START_Z + clampWalk(walk));
}

/** The walk value that puts the camera level with a chapter's wall station. */
export function getPrintWalkForIndex(index: number): number {
  const clamped = Math.min(POSTER_Z.length - 1, Math.max(0, index));
  return clampWalk(POSTER_Z[clamped] - WALK_START_Z);
}

/** Signed 12 deg yaw offset toward the wall holding the nearest chapter print. */
export function getNearestChapterYaw(walk: number): number {
  const index = getActiveChapterIndexFromWalk(walk);
  return POSTER_SIDES[index] * YAW_RAD;
}

/**
 * Wall point for a station, on the actual 12-quad polyline the renderer draws.
 * Using the exact curve here would bury one wall's frames behind the chord by
 * up to ~1 cm and float the other wall's frames off it; the stations sit
 * between wall samples, so interpolate the chord and use its inward normal.
 */
export function getWallTransform(z: number, side: -1 | 1): {
  wallX: number;
  wallZ: number;
  inwardX: number;
  inwardZ: number;
  rotationY: number;
} {
  const segmentLength = ROOM_LENGTH / WALL_SEGMENTS;
  const clampedZ = Math.min(ROOM_LENGTH, Math.max(0, z));
  const segment = Math.min(
    WALL_SEGMENTS - 1,
    Math.floor(clampedZ / segmentLength)
  );
  const z0 = segment * segmentLength;
  const z1 = (segment + 1) * segmentLength;
  const t = (clampedZ - z0) / (z1 - z0);

  const start = getCurveFrame(z0);
  const end = getCurveFrame(z1);
  const startX = start.x + side * HALF_WIDTH * start.nx;
  const startZ = start.z + side * HALF_WIDTH * start.nz;
  const endX = end.x + side * HALF_WIDTH * end.nx;
  const endZ = end.z + side * HALF_WIDTH * end.nz;

  const wallX = startX + (endX - startX) * t;
  const wallZ = startZ + (endZ - startZ) * t;

  // Chord tangent, heading +z, and its right-hand normal.
  const chordX = endX - startX;
  const chordZ = endZ - startZ;
  const chordLength = Math.hypot(chordX, chordZ) || 1;
  const nx = chordZ / chordLength;
  const nz = -chordX / chordLength;
  const inwardX = -side * nx;
  const inwardZ = -side * nz;

  return {
    wallX,
    wallZ,
    inwardX,
    inwardZ,
    // Map the local +Z (the plane's front normal) onto the inward normal.
    rotationY: Math.atan2(inwardX, inwardZ),
  };
}

const chapterHangCache: ChapterHangSpec[] = POSTER_Z.map((z, index) => {
  const side = POSTER_SIDES[index];
  const transform = getWallTransform(z, side);
  return {
    index,
    z,
    side,
    ...transform,
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    centerY: POSTER_CENTER_Y,
  };
});

export function buildChapterHangSpecs(): ChapterHangSpec[] {
  return chapterHangCache;
}

export function parseRatio(ratio: string): number {
  const [width, height] = ratio.split(':').map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || height <= 0) {
    return 1;
  }
  return width / height;
}

export function buildPhotoHangSpecs(frames: readonly PhotoHangSource[]): PhotoHangSpec[] {
  const byId = new Map<string, PhotoHangSource>(
    frames.map((frame) => [frame.id, frame] as const)
  );
  const specs: PhotoHangSpec[] = [];

  for (const hang of PHOTO_HANGS) {
    const frame = byId.get(hang.frameId);
    if (!frame) continue;
    const transform = getWallTransform(hang.z, hang.side);
    specs.push({
      index: specs.length,
      frameId: hang.frameId,
      textureUrl: frame.webp ?? frame.src,
      caption: frame.caption,
      place: PHOTO_CAPTION_PLACE,
      z: hang.z,
      side: hang.side,
      ...transform,
      width: hang.width,
      height: hang.width / parseRatio(frame.ratio),
      centerY: PHOTO_CENTER_Y,
    });
  }

  return specs;
}

/**
 * Camera pose while walking: centred on the corridor curve at eye height,
 * looking down the tangent with the supplied yaw offset. Zero allocations.
 */
export function computeWalkCameraPose(
  z: number,
  yaw: number,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const slope = curveSlope(z);
  const invLen = 1 / Math.sqrt(1 + slope * slope);
  const tx = slope * invLen;
  const tz = invLen;
  const nx = tz;
  const nz = -tx;

  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const dirX = tx * cosYaw + nx * sinYaw;
  const dirZ = tz * cosYaw + nz * sinYaw;

  const x = curveX(z);
  outPosition.set(x, CAMERA_Y, z);
  outLookAt.set(
    x + dirX * CAMERA_LOOK_AHEAD,
    CAMERA_Y,
    z + dirZ * CAMERA_LOOK_AHEAD
  );
}

/**
 * Camera pose for a clicked / keyboard-selected chapter: 2.6 m out from the
 * wall on the print's inward normal, at the print's centre height, looking
 * back at its centre. Square-on, zero allocations.
 */
export function computeChapterFocusPose(
  index: number,
  outPosition: Vector3,
  outLookAt: Vector3
): void {
  const spec = chapterHangCache[Math.min(chapterHangCache.length - 1, Math.max(0, index))];
  if (!spec) return;

  outLookAt.set(spec.wallX, spec.centerY, spec.wallZ);
  outPosition.set(
    spec.wallX + spec.inwardX * FOCUS_STANDOFF,
    spec.centerY,
    spec.wallZ + spec.inwardZ * FOCUS_STANDOFF
  );
}
