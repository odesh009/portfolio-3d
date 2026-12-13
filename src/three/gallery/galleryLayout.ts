import * as THREE from 'three';

/**
 * Daylight gallery geometry.
 *
 * One unit of walk parameter s maps to one printed chapter. At a stop the
 * camera stands on that print's normal, 3.5 m out, looking at the print's
 * centre: the print's plane is parallel to the image plane, so its edges stay
 * level. Between stops the camera walks the inner arc between the two
 * neighbouring normals. A 40 deg vertical fov at that distance clears the
 * tallest 1.95 m print.
 */
export const WALL_RADIUS = 6.0;
/** Prints hang across this arc only. */
export const PRINT_SPAN_DEG = 160;
export const PRINT_SPAN_RAD = THREE.MathUtils.degToRad(PRINT_SPAN_DEG);
export const PRINT_START_ANGLE_RAD = -PRINT_SPAN_RAD * 0.5;
/** Plaster runs 12 deg past each end of the hang so no frame sees a wall edge. */
export const WALL_EXTENSION_DEG = 12;
export const WALL_SPAN_DEG = PRINT_SPAN_DEG + WALL_EXTENSION_DEG * 2; // 184
export const WALL_SPAN_RAD = THREE.MathUtils.degToRad(WALL_SPAN_DEG);
export const WALL_HALF_SPAN_RAD = WALL_SPAN_RAD * 0.5;
export const WALL_START_ANGLE_RAD = -WALL_HALF_SPAN_RAD;
export const WALL_HEIGHT = 3.4;

export const CAMERA_FOV = 40;
/**
 * Focused framing: the eye sits this far in front of the focused frame's
 * plane, measured along that print's normal. At a print's own angle the normal
 * is radial, so this is also a point on the inner camera arc.
 */
export const CAMERA_STANDOFF = 3.5;
/**
 * Portrait hFOV is narrow; hold the same normal line but 4.6 m back so the
 * widest frame still fits a 390 px canvas without cropping.
 */
export const CAMERA_PORTRAIT_STANDOFF = 4.6;
/** The eye sits 2 cm above the print centre; the look point is the centre. */
export const CAMERA_EYE_LIFT = 0.02;
/**
 * Focused yaw about the print's vertical axis. It is 0 deg, not 6 deg: a yaw
 * keeps the vertical edges vertical, but the top and bottom edges still run to
 * the horizon vanishing point, which is exactly the perspective trapezoid this
 * pass removes. Square-on is the only skew-free framing.
 */
export const CAMERA_FOCUS_YAW_RAD = 0;

export const PRINT_GAP = 0.35;
export const FRAME_BORDER = 0.04; // 4 cm oak frame
export const FRAME_DEPTH = 0.03;
export const FRAME_CHAMFER = 0.01; // 1 cm chamfer on each outer corner
export const PRINT_CENTER_Y = 1.55;
// Flat planes are tangent to the wall; keep their corners just clear of it.
export const PRINT_FRAME_RADIUS = WALL_RADIUS - 0.065;

// The walk stops short of both end prints so the camera never looks off the
// hang and sees the plaster edge or the space behind it.
export const S_MIN = 0.35;
export const S_END_MARGIN = 1.35;

const PRINT_WIDTHS = [1.55, 1.6, 1.5, 1.58, 1.42, 1.35, 1.52];
const PRINT_HEIGHTS = [1.9, 1.95, 1.84, 1.92, 1.76, 1.7, 1.88];

export interface GalleryPrintSpec {
  index: number;
  angleRad: number;
  centerS: number;
  stopS: number;
  width: number;
  height: number;
  centerY: number;
  framePos: [number, number, number];
  rotationY: number;
  paletteIndex: number;
}

const printAngleCache = new Map<number, number[]>();

function getPrintWidth(index: number): number {
  return PRINT_WIDTHS[index % PRINT_WIDTHS.length];
}

function getPrintHeight(index: number): number {
  return PRINT_HEIGHTS[index % PRINT_HEIGHTS.length];
}

function getPrintCenterY(): number {
  return PRINT_CENTER_Y;
}

/** Arc-length walk across the wall, with equal bare-wall gaps between prints. */
export function getPrintAngles(total: number): number[] {
  const cached = printAngleCache.get(total);
  if (cached) return cached;

  if (total <= 0) return [];
  if (total === 1) {
    const single = [0];
    printAngleCache.set(total, single);
    return single;
  }

  let occupiedArc = PRINT_GAP * (total - 1);
  for (let i = 0; i < total; i++) occupiedArc += getPrintWidth(i);

  const printArc = PRINT_SPAN_RAD * WALL_RADIUS;
  const marginArc = Math.max(0, (printArc - occupiedArc) * 0.5);
  let cursor = marginArc;
  const angles: number[] = [];

  for (let i = 0; i < total; i++) {
    const centerArc = cursor + getPrintWidth(i) * 0.5;
    angles.push(PRINT_START_ANGLE_RAD + centerArc / WALL_RADIUS);
    cursor += getPrintWidth(i) + PRINT_GAP;
  }

  printAngleCache.set(total, angles);
  return angles;
}

export function getSMax(total: number): number {
  return Math.max(S_MIN, total - S_END_MARGIN);
}

export function clampS(s: number, total: number): number {
  return Math.min(getSMax(total), Math.max(S_MIN, s));
}

export function getPrintStopS(index: number, total?: number): number {
  const max = total === undefined ? Math.max(S_MIN, index) : getSMax(total);
  return Math.min(max, Math.max(S_MIN, index));
}

export function getPrintCenterS(index: number): number {
  return index;
}

/**
 * Blend between the normals of the two neighbouring prints for a walk s.
 * Stops are the clamped print stops, so a settled s lands exactly on one
 * print's normal while a mid-drag s splits the two with the same fractional
 * weight the walk itself uses.
 */
export function getCameraBlendForS(
  s: number,
  total: number
): { lower: number; upper: number; t: number } {
  if (total <= 1) return { lower: 0, upper: 0, t: 0 };

  const clamped = Math.min(getSMax(total), Math.max(S_MIN, s));
  let lower = 0;
  while (lower < total - 1 && clamped > getPrintStopS(lower + 1, total)) {
    lower += 1;
  }

  const upper = Math.min(total - 1, lower + 1);
  const lowerStop = getPrintStopS(lower, total);
  const upperStop = getPrintStopS(upper, total);
  const span = upperStop - lowerStop;
  const t =
    span > 1e-6
      ? THREE.MathUtils.clamp((clamped - lowerStop) / span, 0, 1)
      : 0;

  return { lower, upper, t };
}

/**
 * Normal angle of the focused camera for s. At a stop this is the active
 * print's own wall angle, i.e. the camera stands on that print's normal;
 * between stops it lerps the two neighbouring normals with the walk fraction.
 */
export function getCameraNormalAngleForS(s: number, total: number): number {
  const angles = getPrintAngles(total);
  if (angles.length === 0) return 0;
  if (angles.length === 1) return angles[0];

  const { lower, upper, t } = getCameraBlendForS(s, total);
  return THREE.MathUtils.lerp(angles[lower] ?? 0, angles[upper] ?? 0, t);
}

export function getActiveChapterIndexFromS(s: number, total: number): number {
  if (total <= 0) return 0;
  const clamped = clampS(s, total);
  return Math.min(total - 1, Math.max(0, Math.round(clamped)));
}

export function buildPrintSpecs(total: number): GalleryPrintSpec[] {
  const angles = getPrintAngles(total);
  const specs: GalleryPrintSpec[] = [];

  for (let i = 0; i < total; i++) {
    const angleRad = angles[i] ?? 0;
    const width = getPrintWidth(i);
    const height = getPrintHeight(i);
    const centerY = getPrintCenterY();
    const sinA = Math.sin(angleRad);
    const cosA = Math.cos(angleRad);

    specs.push({
      index: i,
      angleRad,
      centerS: getPrintCenterS(i),
      stopS: getPrintStopS(i, total),
      width,
      height,
      centerY,
      framePos: [
        PRINT_FRAME_RADIUS * sinA,
        centerY,
        -PRINT_FRAME_RADIUS * cosA,
      ],
      rotationY: -angleRad,
      paletteIndex: i % 5,
    });
  }

  return specs;
}

/**
 * Writes the camera position and look point. At a stop the eye is exactly
 * `standoff` metres out from the active print's centre along its normal; during
 * a drag it walks the inner arc between the two neighbouring normals. The look
 * point is the wall point on the camera's normal line: at a stop it is the
 * active print's centre, mid-drag it is the point being walked past. Camera up
 * stays (0, 1, 0), no group above the camera is rotated, and the focus yaw is
 * 0, so the focused print's plane is parallel to the image plane and its edges
 * stay square. Zero allocations: writes into the pre-allocated Vector3 outputs.
 */
export function computeGalleryCameraPose(
  s: number,
  outPosition: THREE.Vector3,
  outLookAt: THREE.Vector3,
  total: number,
  standoff: number = CAMERA_STANDOFF
): void {
  const angle = getCameraNormalAngleForS(s, total);
  const lookX = PRINT_FRAME_RADIUS * Math.sin(angle);
  const lookZ = -PRINT_FRAME_RADIUS * Math.cos(angle);

  // Camera standoff on the print's inward normal, then the (zero) focus yaw
  // orbits that offset about the print's vertical axis. The look point never
  // moves, so vertical edges stay vertical; the 6 deg trial was rejected
  // because its top/bottom edges still converge (see CAMERA_FOCUS_YAW_RAD).
  const offsetX = -Math.sin(angle) * standoff;
  const offsetZ = Math.cos(angle) * standoff;
  const cosYaw = Math.cos(CAMERA_FOCUS_YAW_RAD);
  const sinYaw = Math.sin(CAMERA_FOCUS_YAW_RAD);

  outPosition.set(
    lookX + offsetX * cosYaw + offsetZ * sinYaw,
    PRINT_CENTER_Y + CAMERA_EYE_LIFT,
    lookZ - offsetX * sinYaw + offsetZ * cosYaw
  );

  outLookAt.set(lookX, PRINT_CENTER_Y, lookZ);
}
