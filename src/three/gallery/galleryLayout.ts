import * as THREE from 'three';

export const WALL_RADIUS = 7.0;
export const WALL_SPAN_DEG = 150;
export const WALL_SPAN_RAD = THREE.MathUtils.degToRad(WALL_SPAN_DEG);
export const WALL_HALF_SPAN_RAD = WALL_SPAN_RAD * 0.5;
export const WALL_HEIGHT = 3.2;

export const PRINT_WIDTH = 1.15;
export const PRINT_HEIGHT = 1.55;
export const FRAME_BORDER = 0.03; // 3 cm copper frame
export const FRAME_DEPTH = 0.03;
export const FRAME_OUTER_WIDTH = PRINT_WIDTH + FRAME_BORDER * 2;
export const FRAME_OUTER_HEIGHT = PRINT_HEIGHT + FRAME_BORDER * 2;
export const PRINT_CENTER_Y = 1.62;

// Sagitta at half-width 0.605m on R=7.0m is 0.0262m; keep frame back at 6.972m so edges never clip wall
export const PRINT_FRAME_RADIUS = 6.957;

// Prints span 120 deg (-60 to +60 deg) inside the 150 deg wall, leaving 15 deg bare wall margins
export const PRINT_ARC_SPAN_DEG = 120;
export const PRINT_ARC_START_DEG = -60;
export const PRINT_STEP_DEG = 20;

export const CAMERA_RADIUS = 4.4;
export const CAMERA_HEIGHT = 1.6;
export const CAMERA_YAW_OFFSET_RAD = THREE.MathUtils.degToRad(12);

// Parameter s in [0, 7] maps linearly to [-70 deg, +70 deg]
export const S_MIN = 0;
export const S_MAX = 7;
export const CAMERA_ARC_START_DEG = -70;
export const CAMERA_STEP_DEG = 20;

// Arc distance along the 4.4m camera path per 1.0 unit of s
const ARC_METERS_PER_S = CAMERA_RADIUS * THREE.MathUtils.degToRad(CAMERA_STEP_DEG);
export const PRINT_STOP_SHORT_METERS = 0.6;
export const PRINT_STOP_SHORT_DS = PRINT_STOP_SHORT_METERS / ARC_METERS_PER_S;

export const SPOTLIGHT_HEIGHT = PRINT_CENTER_Y + 2.4; // 2.4m above print center
export const SPOTLIGHT_IN_FRONT = 1.2; // 1.2m in front of wall -> r = 5.8m
export const SPOTLIGHT_RADIUS = WALL_RADIUS - SPOTLIGHT_IN_FRONT;

export interface GalleryPrintSpec {
  index: number;
  angleRad: number;
  centerS: number;
  stopS: number;
  framePos: [number, number, number];
  rotationY: number;
  spotPos: [number, number, number];
  spotTargetPos: [number, number, number];
  floorPoolPos: [number, number, number];
}

export function clampS(s: number): number {
  return Math.min(S_MAX, Math.max(S_MIN, s));
}

export function sToAngleRad(s: number): number {
  const clamped = clampS(s);
  const deg = CAMERA_ARC_START_DEG + clamped * CAMERA_STEP_DEG;
  return THREE.MathUtils.degToRad(deg);
}

export function getPrintAngleRad(index: number, total: number): number {
  if (total <= 1) return 0;
  const deg = PRINT_ARC_START_DEG + (index / (total - 1)) * PRINT_ARC_SPAN_DEG;
  return THREE.MathUtils.degToRad(deg);
}

export function getPrintCenterS(index: number): number {
  return index + 0.5;
}

export function getPrintStopS(index: number): number {
  return clampS(getPrintCenterS(index) - PRINT_STOP_SHORT_DS);
}

export function getActiveChapterIndexFromS(s: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, Math.floor(clampS(s))));
}

export function buildPrintSpecs(total: number): GalleryPrintSpec[] {
  const specs: GalleryPrintSpec[] = [];
  for (let i = 0; i < total; i++) {
    const angleRad = getPrintAngleRad(i, total);
    const sinA = Math.sin(angleRad);
    const cosA = Math.cos(angleRad);
    specs.push({
      index: i,
      angleRad,
      centerS: getPrintCenterS(i),
      stopS: getPrintStopS(i),
      framePos: [PRINT_FRAME_RADIUS * sinA, PRINT_CENTER_Y, -PRINT_FRAME_RADIUS * cosA],
      rotationY: -angleRad,
      spotPos: [SPOTLIGHT_RADIUS * sinA, SPOTLIGHT_HEIGHT, -SPOTLIGHT_RADIUS * cosA],
      spotTargetPos: [PRINT_FRAME_RADIUS * sinA, PRINT_CENTER_Y, -PRINT_FRAME_RADIUS * cosA],
      floorPoolPos: [
        (WALL_RADIUS - 0.65) * sinA,
        0.003,
        -(WALL_RADIUS - 0.65) * cosA,
      ],
    });
  }
  return specs;
}

/**
 * Computes camera position and look-at target along the 4.4m inner arc.
 * Zero allocations — writes directly into pre-allocated Vector3 outputs.
 */
export function computeGalleryCameraPose(
  s: number,
  outPosition: THREE.Vector3,
  outLookAt: THREE.Vector3
): void {
  const theta = sToAngleRad(s);
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  outPosition.set(CAMERA_RADIUS * sinT, CAMERA_HEIGHT, -CAMERA_RADIUS * cosT);

  const lookAngle = theta + CAMERA_YAW_OFFSET_RAD;
  outLookAt.set(
    outPosition.x + Math.sin(lookAngle) * 4.0,
    CAMERA_HEIGHT,
    outPosition.z - Math.cos(lookAngle) * 4.0
  );
}
