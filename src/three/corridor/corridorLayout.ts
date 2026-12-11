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

export const CAMERA_EYE_HEIGHT = 1.55;
export const CAMERA_Z_MAX = 30.0;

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
    camZ: 0.0,
    bayZ: 3.6,
    plateauCenter: 0.055,
    accent: 'graphite',
    lightColor: '#B8CEF0',
    lightIntensity: 17.0,
  },
  {
    index: 1,
    id: 'college',
    side: 1,
    camZ: 5.0,
    bayZ: 8.6,
    plateauCenter: 0.2,
    accent: 'graphite',
    lightColor: '#CBEAD8',
    lightIntensity: 16.5,
  },
  {
    index: 2,
    id: 'hardware',
    side: -1,
    camZ: 10.0,
    bayZ: 13.6,
    plateauCenter: 0.345,
    accent: 'copper',
    lightColor: '#B8CCF4',
    lightIntensity: 18.0,
  },
  {
    index: 3,
    id: 'coding',
    side: 1,
    camZ: 15.0,
    bayZ: 18.6,
    plateauCenter: 0.49,
    accent: 'copper',
    lightColor: '#E59C68',
    lightIntensity: 18.5,
  },
  {
    index: 4,
    id: 'cloud',
    side: -1,
    camZ: 20.0,
    bayZ: 23.6,
    plateauCenter: 0.635,
    accent: 'copper',
    lightColor: '#48B8B2',
    lightIntensity: 19.0,
  },
  {
    index: 5,
    id: 'agents',
    side: 1,
    camZ: 25.0,
    bayZ: 28.6,
    plateauCenter: 0.78,
    accent: 'copper',
    lightColor: '#DF8A52',
    lightIntensity: 18.5,
  },
  {
    index: 6,
    id: 'farming',
    side: -1,
    camZ: 30.0,
    bayZ: 33.6,
    plateauCenter: 0.925,
    accent: 'green',
    lightColor: '#7BE8AB',
    lightIntensity: 19.0,
  },
];

// Mid-corridor scroll fractions halfway between adjacent room plateaus
export const CORRIDOR_MID_FRACTIONS = [0.1275, 0.2725, 0.4175, 0.5625, 0.7075, 0.8525];

/**
 * Maps raw scroll progress (0..1) into normalized corridor travel u (0..1 -> z = 0..30)
 * with ~11% plateau slowing at each of the 7 bays.
 */
export function mapScrollToCorridorU(raw: number): number {
  const clamped = THREE.MathUtils.clamp(raw, 0, 1);
  const centers = BAY_SPECS.map((b) => b.plateauCenter);
  const halfPlateau = 0.055; // 11% total plateau width per room
  const plateauDrift = 0.012; // subtle drift across the plateau so scroll stays alive

  if (clamped <= centers[0] + halfPlateau) {
    const t = THREE.MathUtils.clamp((clamped - (centers[0] - halfPlateau)) / (2 * halfPlateau), 0, 1);
    return THREE.MathUtils.lerp(0, plateauDrift, t);
  }

  for (let i = 0; i < centers.length - 1; i++) {
    const pEnd = centers[i] + halfPlateau;
    const nStart = centers[i + 1] - halfPlateau;
    const nEnd = centers[i + 1] + halfPlateau;

    const uBase = i / 6;
    const uNext = (i + 1) / 6;
    const uStartNext = Math.max(0, uNext - plateauDrift * (i === centers.length - 2 ? 0.5 : 0.5));
    const uEndCur = Math.min(1, uBase + plateauDrift * (i === 0 ? 1 : 0.5));

    if (clamped <= nStart) {
      const segT = (clamped - pEnd) / Math.max(0.0001, nStart - pEnd);
      const eased = THREE.MathUtils.smoothstep(segT, 0, 1);
      return THREE.MathUtils.lerp(uEndCur, uStartNext, eased);
    }

    if (clamped <= nEnd) {
      const pT = (clamped - nStart) / Math.max(0.0001, nEnd - nStart);
      const uEndNext = i + 1 === centers.length - 1 ? 1.0 : uNext + plateauDrift * 0.5;
      return THREE.MathUtils.lerp(uStartNext, uEndNext, pT);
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
 * Walks z = 0..30 at eye height 1.55 with ±1.1 lateral sway, gentle vertical dip,
 * and ~22° turn into each bay recess.
 */
export function computeCorridorCameraPose(
  raw: number,
  isMobile: boolean,
  outPos = _camPos,
  outLook = _lookAt
): { yawDeg: number; activeBayIndex: number } {
  const u = mapScrollToCorridorU(raw);
  const zCam = u * CAMERA_Z_MAX;

  let swayX = 0;
  let dipY = 0;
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

    // Slight lateral sway toward active bay (±1.1) and ~22 deg turn into recess
    swayX += bay.side * 1.1 * weight;
    dipY += -0.07 * weight;
    const targetDeg = isMobile ? 31.0 : bay.side === 1 ? 29.0 : 23.5;
    yawRad += bay.side * THREE.MathUtils.degToRad(targetDeg) * weight;
  }

  const eyeY = CAMERA_EYE_HEIGHT + dipY;
  const mobileBackOffset = isMobile ? -0.45 * Math.min(1, Math.abs(yawRad) / THREE.MathUtils.degToRad(24)) : 0;
  outPos.set(swayX, eyeY, zCam + mobileBackOffset);

  // Pitch slightly down inside bays; on mobile pitch further down so diorama frames in upper band above bottom card
  const turnStrength = Math.min(1, Math.abs(yawRad) / THREE.MathUtils.degToRad(22));
  const pitchRad = THREE.MathUtils.degToRad(
    THREE.MathUtils.lerp(-1.5, isMobile ? -11.0 : -3.8, turnStrength)
  );
  const cosP = Math.cos(pitchRad);
  const fx = Math.sin(yawRad) * cosP;
  const fy = Math.sin(pitchRad);
  const fz = Math.cos(yawRad) * cosP;

  outLook.set(outPos.x + fx * 5.0, outPos.y + fy * 5.0, outPos.z + fz * 5.0);

  return {
    yawDeg: THREE.MathUtils.radToDeg(yawRad),
    activeBayIndex,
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
