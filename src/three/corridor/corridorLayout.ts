import * as THREE from 'three';
import { JourneyRoomAccent } from '@/lib/journeyContent';

export const CORRIDOR_WIDTH = 6.0;
export const CORRIDOR_HALF_WIDTH = CORRIDOR_WIDTH * 0.5;
export const CORRIDOR_HEIGHT = 4.0;
export const CORRIDOR_Z_START = -2.5;
export const CORRIDOR_Z_END = 38.5;

export const BAY_WIDTH = 4.2;
export const BAY_HEIGHT = 3.4;
export const BAY_DEPTH = 3.0;

export const CAMERA_EYE_HEIGHT = 1.45;
export const CAMERA_Z_START = 1.7;
export const CAMERA_Z_MAX = 31.7;
export const CORRIDOR_LATERAL_OFFSET = 0;
export const BAY_PARKING_YAW_DEG = 66.0;

export interface BaySpec {
  index: number;
  id: string;
  side: 1 | -1; // -1 = Right (-X), +1 = Left (+X)
  camZ: number;
  bayZ: number;
  plateauCenter: number;
  accent: JourneyRoomAccent;
  lightColor: string;
  lightIntensity: number;
}

export const BAY_SPECS: BaySpec[] = [
  {
    index: 0,
    id: 'school',
    side: -1,
    camZ: 1.7,
    bayZ: 3.6,
    plateauCenter: 0.055,
    accent: 'graphite',
    lightColor: '#C4D7F5',
    lightIntensity: 42.0,
  },
  {
    index: 1,
    id: 'college',
    side: 1,
    camZ: 6.7,
    bayZ: 8.6,
    plateauCenter: 0.2,
    accent: 'graphite',
    lightColor: '#D0EDDC',
    lightIntensity: 41.0,
  },
  {
    index: 2,
    id: 'hardware',
    side: -1,
    camZ: 11.7,
    bayZ: 13.6,
    plateauCenter: 0.345,
    accent: 'copper',
    lightColor: '#DFB695',
    lightIntensity: 44.0,
  },
  {
    index: 3,
    id: 'coding',
    side: 1,
    camZ: 16.7,
    bayZ: 18.6,
    plateauCenter: 0.49,
    accent: 'copper',
    lightColor: '#E8A878',
    lightIntensity: 45.0,
  },
  {
    index: 4,
    id: 'cloud',
    side: -1,
    camZ: 21.7,
    bayZ: 23.6,
    plateauCenter: 0.635,
    accent: 'copper',
    lightColor: '#66C8C2',
    lightIntensity: 46.0,
  },
  {
    index: 5,
    id: 'agents',
    side: 1,
    camZ: 26.7,
    bayZ: 28.6,
    plateauCenter: 0.78,
    accent: 'copper',
    lightColor: '#E49B68',
    lightIntensity: 45.0,
  },
  {
    index: 6,
    id: 'farming',
    side: -1,
    camZ: 31.7,
    bayZ: 33.6,
    plateauCenter: 0.925,
    accent: 'green',
    lightColor: '#E2F5EB',
    lightIntensity: 48.0,
  },
];

// Mid-corridor scroll fractions halfway between adjacent room plateaus
export const CORRIDOR_MID_FRACTIONS = [0.1275, 0.2725, 0.4175, 0.5625, 0.7075, 0.8525];

/**
 * Maps raw scroll progress (0..1) into normalized corridor travel u (0..1 -> z = 3.6..33.6)
 * with 10% plateau holds centred on each of the 7 bays.
 */
export function mapScrollToCorridorU(raw: number): number {
  const clamped = THREE.MathUtils.clamp(raw, 0, 1);
  const centers = BAY_SPECS.map((b) => b.plateauCenter);
  const halfPlateau = 0.05; // 10% plateau hold per room

  if (clamped <= centers[0] + halfPlateau) {
    return 0;
  }

  for (let i = 0; i < centers.length - 1; i++) {
    const pEnd = centers[i] + halfPlateau;
    const nStart = centers[i + 1] - halfPlateau;
    const nEnd = centers[i + 1] + halfPlateau;

    const uBase = i / 6;
    const uNext = (i + 1) / 6;

    if (clamped <= nStart) {
      const segT = (clamped - pEnd) / Math.max(0.0001, nStart - pEnd);
      const eased = THREE.MathUtils.smoothstep(segT, 0, 1);
      return THREE.MathUtils.lerp(uBase, uNext, eased);
    }

    if (clamped <= nEnd) {
      return uNext;
    }
  }

  return 1.0;
}

/**
 * Maps raw scroll progress to the nearest room index (0..6).
 */
export function getActiveRoomIndexFromScroll(raw: number): number {
  const clamped = THREE.MathUtils.clamp(raw, 0, 1);
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < BAY_SPECS.length; i++) {
    const d = Math.abs(clamped - BAY_SPECS[i].plateauCenter);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export interface CameraTargetPose {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  yawDeg: number;
  activeBayIndex: number;
  roomWeights: number[];
}

const _camPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

/**
 * Computes deterministic corridor camera pose from raw scroll progress (0..1).
 * Walks z = 1.7..31.7 along the corridor centre line (x = 0) at eye height 1.45m,
 * parking three-quarter in front of each bay (camZ = bayZ - 1.9, +-66 deg yaw,
 * 24 deg off the room axis) and easing back to the corridor centre line between bays.
 */
export function computeCorridorCameraPose(
  raw: number,
  isMobile: boolean,
  outPos = _camPos,
  outLook = _lookAt,
  isUnder1100 = false
): {
  yawDeg: number;
  activeBayIndex: number;
  activeBayWeight: number;
  approachingBayIndex: number;
} {
  const u = mapScrollToCorridorU(raw);
  const zCam = THREE.MathUtils.lerp(CAMERA_Z_START, CAMERA_Z_MAX, u);

  let swayX = CORRIDOR_LATERAL_OFFSET;
  let yawRad = 0;
  let activeBayIndex = 0;
  let bestWeight = -1;

  for (let i = 0; i < BAY_SPECS.length; i++) {
    const bay = BAY_SPECS[i];
    // Span between rooms is 5.0 units in Z
    const distNorm = Math.abs(zCam - bay.camZ) / 2.25;
    const weight = 1 - THREE.MathUtils.smoothstep(distNorm, 0.12, 1.0);

    if (weight > bestWeight) {
      bestWeight = weight;
      activeBayIndex = i;
    }

    const bayX = isMobile ? -bay.side * 1.8 : isUnder1100 ? -bay.side * 0.5 : -bay.side * 0.9;
    swayX += (bayX - CORRIDOR_LATERAL_OFFSET) * weight;
    yawRad += bay.side * THREE.MathUtils.degToRad(BAY_PARKING_YAW_DEG) * weight;
  }

  let approachingBayIndex = BAY_SPECS.length - 1;
  for (let i = 0; i < BAY_SPECS.length; i++) {
    if (BAY_SPECS[i].camZ + 0.8 >= zCam) {
      approachingBayIndex = i;
      break;
    }
  }

  const eyeY = CAMERA_EYE_HEIGHT;
  const turnStrength = Math.min(1, Math.abs(yawRad) / THREE.MathUtils.degToRad(BAY_PARKING_YAW_DEG));
  outPos.set(swayX, eyeY, zCam);

  // Pitch gently down inside bays; on mobile pitch further down so diorama + guide sit cleanly above the bottom card
  const pitchRad = THREE.MathUtils.degToRad(
    THREE.MathUtils.lerp(-1.2, isMobile ? -20.0 : -3.0, turnStrength)
  );
  const cosP = Math.cos(pitchRad);
  const fx = Math.sin(yawRad) * cosP;
  const fy = Math.sin(pitchRad);
  const fz = Math.cos(yawRad) * cosP;

  outLook.set(outPos.x + fx * 5.0, outPos.y + fy * 5.0, outPos.z + fz * 5.0);

  return {
    yawDeg: THREE.MathUtils.radToDeg(yawRad),
    activeBayIndex,
    activeBayWeight: Math.max(0, bestWeight),
    approachingBayIndex,
  };
}

/**
 * Computes light intensity multiplier (0..1) for a bay at camZ:
 * ramps 0 -> 1 over 0.25 of a room's span (1.25 units) and dims behind it.
 */
export function computeBayLightMultiplier(bayCamZ: number, currentCamZ: number): number {
  const dist = Math.abs(currentCamZ - bayCamZ);
  // Full brightness inside plateau (~1.1 units around camZ), ramps 0->1 over 1.25 units (0.25 of 5-unit span)
  return 1 - THREE.MathUtils.smoothstep(dist, 1.1, 2.35);
}
