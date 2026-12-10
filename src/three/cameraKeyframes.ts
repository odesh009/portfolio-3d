import { KeyframeSectionId, SceneScrollMetrics } from '@/context/SceneContext';

export interface CameraKeyframe {
  id: KeyframeSectionId;
  position: [number, number, number];
  target: [number, number, number];
  objectYaw: number;
  objectScale: number;
  exposure: number;
}

export interface EvaluatedCameraState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  objectYaw: number;
  objectScale: number;
  exposure: number;
  signalFocus: number;
  systemsFocus: number;
}

const DEG_40 = (40 * Math.PI) / 180;

/**
 * Single keyframe table driving camera framing, Seed yaw/scale, and exposure
 * across the home page scroll spine.
 * Desktop Seed anchor rests at x = 0.56 so hero sits ~58-60% across at 1440x900.
 */
export const CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  {
    id: 'hero',
    position: [0.0, 0.72, 4.65],
    target: [0.0, -0.02, 0.0],
    objectYaw: 0.36,
    objectScale: 1.0,
    exposure: 1.02,
  },
  {
    // Near-macro dolly at a shallow angle across the Seed's front-right etched face.
    // Target is shifted slightly left of the Seed (0.56) so the left-side Signal copy stays clear.
    id: 'signal',
    position: [1.58, 0.24, 1.56],
    target: [0.22, 0.02, 0.0],
    objectYaw: 0.36,
    objectScale: 1.0,
    exposure: 0.86,
  },
  {
    // Pull back and orbit ~90 deg to the opposite side so the etched traces read as a graph;
    // Target is shifted right of the Seed so the right-side Systems panel stays clear.
    id: 'systems',
    position: [-2.65, 0.96, 2.05],
    target: [0.95, 0.06, 0.0],
    objectYaw: 0.36 + DEG_40,
    objectScale: 0.96,
    exposure: 1.0,
  },
  {
    // Phase 3 stub: holds systems framing cleanly
    id: 'cloud',
    position: [-2.65, 0.96, 2.05],
    target: [0.95, 0.06, 0.0],
    objectYaw: 0.36 + DEG_40,
    objectScale: 0.96,
    exposure: 1.0,
  },
  {
    // Phase 3 stub: holds systems framing cleanly
    id: 'ground',
    position: [-2.65, 0.96, 2.05],
    target: [0.95, 0.06, 0.0],
    objectYaw: 0.36 + DEG_40,
    objectScale: 0.96,
    exposure: 1.0,
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Evaluates the interpolated camera & Seed rig state into a caller-owned
 * output object with zero heap allocations.
 */
export function evaluateCameraKeyframe(
  metrics: SceneScrollMetrics,
  isMobile: boolean,
  out: EvaluatedCameraState
): void {
  const hero = CAMERA_KEYFRAMES[0];
  const signal = CAMERA_KEYFRAMES[1];
  const systems = CAMERA_KEYFRAMES[2];
  const cloud = CAMERA_KEYFRAMES[3];
  const ground = CAMERA_KEYFRAMES[4];

  const tHeroExit = smoothstep(0.12, 0.65, metrics.heroProgress);
  const tSignal = metrics.transitions.heroToSignal;
  const tSystems = metrics.transitions.signalToSystems;
  const tCloud = metrics.transitions.systemsToCloud;
  const tGround = metrics.transitions.cloudToGround;

  // Gentle push-back as hero exits before dollying into signal
  let posX = hero.position[0];
  let posY = hero.position[1] + tHeroExit * 0.12;
  let posZ = hero.position[2] + tHeroExit * 0.62;

  let targetX = hero.target[0];
  let targetY = hero.target[1];
  let targetZ = hero.target[2];

  // Across signal section, Seed rotates +40 deg yaw
  const signalYawDelta = smoothstep(0.05, 0.95, metrics.sectionProgress.signal) * DEG_40;
  let objectYaw = hero.objectYaw;
  let objectScale = hero.objectScale;
  let exposure = hero.exposure;

  // Interpolate hero -> signal
  posX = lerp(posX, signal.position[0], tSignal);
  posY = lerp(posY, signal.position[1], tSignal);
  posZ = lerp(posZ, signal.position[2], tSignal);
  targetX = lerp(targetX, signal.target[0], tSignal);
  targetY = lerp(targetY, signal.target[1], tSignal);
  targetZ = lerp(targetZ, signal.target[2], tSignal);
  objectYaw = lerp(objectYaw, signal.objectYaw + signalYawDelta, tSignal);
  objectScale = lerp(objectScale, signal.objectScale, tSignal);
  exposure = lerp(exposure, signal.exposure, tSignal);

  // Interpolate signal -> systems
  posX = lerp(posX, systems.position[0], tSystems);
  posY = lerp(posY, systems.position[1], tSystems);
  posZ = lerp(posZ, systems.position[2], tSystems);
  targetX = lerp(targetX, systems.target[0], tSystems);
  targetY = lerp(targetY, systems.target[1], tSystems);
  targetZ = lerp(targetZ, systems.target[2], tSystems);
  objectYaw = lerp(objectYaw, systems.objectYaw, tSystems);
  objectScale = lerp(objectScale, systems.objectScale, tSystems);
  exposure = lerp(exposure, systems.exposure, tSystems);

  // Stubs: systems -> cloud -> ground (hold cleanly in phase 2)
  posX = lerp(posX, cloud.position[0], tCloud);
  posY = lerp(posY, cloud.position[1], tCloud);
  posZ = lerp(posZ, cloud.position[2], tCloud);
  targetX = lerp(targetX, cloud.target[0], tCloud);
  targetY = lerp(targetY, cloud.target[1], tCloud);
  targetZ = lerp(targetZ, cloud.target[2], tCloud);
  objectYaw = lerp(objectYaw, cloud.objectYaw, tCloud);
  objectScale = lerp(objectScale, cloud.objectScale, tCloud);
  exposure = lerp(exposure, cloud.exposure, tCloud);

  posX = lerp(posX, ground.position[0], tGround);
  posY = lerp(posY, ground.position[1], tGround);
  posZ = lerp(posZ, ground.position[2], tGround);
  targetX = lerp(targetX, ground.target[0], tGround);
  targetY = lerp(targetY, ground.target[1], tGround);
  targetZ = lerp(targetZ, ground.target[2], tGround);
  objectYaw = lerp(objectYaw, ground.objectYaw, tGround);
  objectScale = lerp(objectScale, ground.objectScale, tGround);
  exposure = lerp(exposure, ground.exposure, tGround);

  if (isMobile) {
    // Center horizontally on narrow viewports (< 768px) and shift camera slightly up
    // so the scaled-down Seed sits lower behind/below the hero copy.
    targetX = lerp(0.0, 0.0, tSystems);
    posX = posX - 0.35 * (1 - tSystems);
    posY = posY + 0.18;
    targetY = targetY + 0.22;
    objectScale *= 0.65;
  }

  out.posX = posX;
  out.posY = posY;
  out.posZ = posZ;
  out.targetX = targetX;
  out.targetY = targetY;
  out.targetZ = targetZ;
  out.objectYaw = objectYaw;
  out.objectScale = objectScale;
  out.exposure = exposure;
  out.signalFocus = tSignal * (1 - tSystems);
  out.systemsFocus = tSystems;
}
