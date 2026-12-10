import * as THREE from 'three';
import { KeyframeSectionId, SceneScrollMetrics } from '@/context/SceneContext';

export interface CameraKeyframe {
  id: KeyframeSectionId;
  position: [number, number, number];
  target: [number, number, number];
  objectX: number;
  objectY: number;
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
  objectX: number;
  objectY: number;
  objectYaw: number;
  objectScale: number;
  exposure: number;
  signalFocus: number;
  systemsFocus: number;
}

export interface ProjectedSeedRect {
  id: KeyframeSectionId;
  leftPct: number;
  rightPct: number;
  centerPct: number;
  leftPx: number;
  rightPx: number;
  topPct: number;
  botPct: number;
  widthPct: number;
  heightPct: number;
  topMarkerY: number;
  botMarkerY: number;
  depressionDeg: number;
  outOfMargin: boolean;
  overlapsPanel: boolean;
}

const DEG_35 = (35 * Math.PI) / 180;
const DEG_40 = (40 * Math.PI) / 180;

/**
 * Single keyframe table driving camera framing, Seed position/yaw/scale, and exposure
 * across the home page scroll spine.
 * Hero Seed rests shifted right at [1.18, 0.04, 0] (~65.8% centre); subsequent sections anchor at [0.56, 0.04, 0].
 */
export const CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  {
    // Hero: ~23 deg camera depression looking down at top hex cap, Seed clear right of headline
    id: 'hero',
    position: [0.3, 1.9, 4.6],
    target: [0.45, -0.05, 0.0],
    objectX: 1.18,
    objectY: 0.04,
    objectYaw: 0.36,
    objectScale: 1.0,
    exposure: 1.04,
  },
  {
    // Signal (panel left): near-macro ~75% height, ~39 deg off face normal, shallow below midline,
    // shifted to right half of frame cleanly clear of the left panel
    id: 'signal',
    position: [3.7, -0.18, 2.55],
    target: [-0.88, 0.04, 0.45],
    objectX: 0.56,
    objectY: 0.04,
    objectYaw: 0.2,
    objectScale: 1.0,
    exposure: 0.96,
  },
  {
    // Systems (panel right): pulled-back 3/4 view, ~55% height, object in left half away from right panel
    id: 'systems',
    position: [-1.85, 1.05, 4.45],
    target: [1.75, 0.36, 0.0],
    objectX: 0.56,
    objectY: 0.04,
    objectYaw: 0.2 + DEG_40,
    objectScale: 0.96,
    exposure: 1.02,
  },
  {
    // Phase 3 stub (panel left): framed on right clear of left panel
    id: 'cloud',
    position: [3.55, 0.65, 3.35],
    target: [-0.95, 0.08, 0.45],
    objectX: 0.56,
    objectY: 0.04,
    objectYaw: 0.2 + DEG_40,
    objectScale: 0.96,
    exposure: 1.0,
  },
  {
    // Phase 3 stub (panel right): holds systems framing cleanly on left
    id: 'ground',
    position: [-1.85, 1.05, 4.45],
    target: [1.75, 0.24, 0.0],
    objectX: 0.56,
    objectY: 0.04,
    objectYaw: 0.2 + DEG_40,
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
  let posY = hero.position[1] + tHeroExit * 0.1;
  let posZ = hero.position[2] + tHeroExit * 0.45;

  let targetX = hero.target[0];
  let targetY = hero.target[1];
  let targetZ = hero.target[2];

  // Across signal section, Seed rotates +35 deg yaw
  const signalYawDelta = smoothstep(0.05, 0.95, metrics.sectionProgress.signal) * DEG_35;
  let objectX = hero.objectX;
  let objectY = hero.objectY;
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
  objectX = lerp(objectX, signal.objectX, tSignal);
  objectY = lerp(objectY, signal.objectY, tSignal);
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
  objectX = lerp(objectX, systems.objectX, tSystems);
  objectY = lerp(objectY, systems.objectY, tSystems);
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
  objectX = lerp(objectX, cloud.objectX, tCloud);
  objectY = lerp(objectY, cloud.objectY, tCloud);
  objectYaw = lerp(objectYaw, cloud.objectYaw, tCloud);
  objectScale = lerp(objectScale, cloud.objectScale, tCloud);
  exposure = lerp(exposure, cloud.exposure, tCloud);

  posX = lerp(posX, ground.position[0], tGround);
  posY = lerp(posY, ground.position[1], tGround);
  posZ = lerp(posZ, ground.position[2], tGround);
  targetX = lerp(targetX, ground.target[0], tGround);
  targetY = lerp(targetY, ground.target[1], tGround);
  targetZ = lerp(targetZ, ground.target[2], tGround);
  objectX = lerp(objectX, ground.objectX, tGround);
  objectY = lerp(objectY, ground.objectY, tGround);
  objectYaw = lerp(objectYaw, ground.objectYaw, tGround);
  objectScale = lerp(objectScale, ground.objectScale, tGround);
  exposure = lerp(exposure, ground.exposure, tGround);

  if (isMobile) {
    // Center horizontally on narrow viewports (< 768px) and shift camera slightly up
    // so the scaled-down Seed sits lower behind/below the hero copy.
    targetX = 0.0;
    targetZ = 0.0;
    posX = 0.0;
    posY = 0.68;
    posZ = 5.4;
    targetY = 0.18;
    objectX = 0.0;
    objectY = -0.26;
    objectScale *= 0.65;
  }

  out.posX = posX;
  out.posY = posY;
  out.posZ = posZ;
  out.targetX = targetX;
  out.targetY = targetY;
  out.targetZ = targetZ;
  out.objectX = objectX;
  out.objectY = objectY;
  out.objectYaw = objectYaw;
  out.objectScale = objectScale;
  out.exposure = exposure;
  out.signalFocus = tSignal * (1 - tSystems);
  out.systemsFocus = tSystems;
}

/**
 * Projects the Seed's world-space hex bounding volume into screen-space percentages
 * at each primary desktop keyframe and verifies margin & panel non-overlap in dev mode.
 */
export function assertSeedKeyframeFraming(
  viewportWidth: number,
  viewportHeight: number
): ProjectedSeedRect[] {
  const aspect = Math.max(viewportWidth / Math.max(viewportHeight, 1), 0.4);
  const cam = new THREE.PerspectiveCamera(35, aspect, 0.1, 35);
  const baseTiltZ = THREE.MathUtils.degToRad(-7);
  const rigPitchX = 0.08;

  // Panel X occupancy at 1440px (container max 1280px + px-12 => ~9%..45% left, 55%..91% right)
  const panelSideBySection: Record<KeyframeSectionId, 'left' | 'right'> = {
    hero: 'left',
    signal: 'left',
    systems: 'right',
    cloud: 'left',
    ground: 'right',
  };

  const results: ProjectedSeedRect[] = [];
  const checkedIds: KeyframeSectionId[] = ['hero', 'signal', 'systems'];

  for (const id of checkedIds) {
    const kf = CAMERA_KEYFRAMES.find((k) => k.id === id);
    if (!kf) continue;

    const seedAnchor = new THREE.Vector3(kf.objectX, kf.objectY, 0);
    cam.position.set(...kf.position);
    cam.lookAt(...kf.target);
    cam.updateMatrixWorld();

    const qRig = new THREE.Quaternion().setFromEuler(new THREE.Euler(rigPitchX, 0, 0));
    const qSpin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, kf.objectYaw, baseTiltZ));
    qRig.multiply(qSpin);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const vx = Math.cos(angle) * 0.72 * kf.objectScale;
      const vz = -Math.sin(angle) * 0.72 * kf.objectScale;
      for (const vy of [-0.79 * kf.objectScale, 0.79 * kf.objectScale]) {
        const pt = new THREE.Vector3(vx, vy, vz).applyQuaternion(qRig).add(seedAnchor);
        pt.project(cam);
        minX = Math.min(minX, pt.x);
        maxX = Math.max(maxX, pt.x);
        minY = Math.min(minY, pt.y);
        maxY = Math.max(maxY, pt.y);
      }
    }

    const topMarker = new THREE.Vector3(0, 0.85 * kf.objectScale, 0)
      .applyQuaternion(qRig)
      .add(seedAnchor)
      .project(cam);
    const botMarker = new THREE.Vector3(0, -0.85 * kf.objectScale, 0)
      .applyQuaternion(qRig)
      .add(seedAnchor)
      .project(cam);

    const leftPct = Number(((minX + 1) * 50).toFixed(1));
    const rightPct = Number(((maxX + 1) * 50).toFixed(1));
    const centerPct = Number(((leftPct + rightPct) * 0.5).toFixed(1));
    const leftPx = Math.round(((minX + 1) * 0.5) * viewportWidth);
    const rightPx = Math.round(((maxX + 1) * 0.5) * viewportWidth);
    const topPct = Number(((1 - maxY) * 50).toFixed(1));
    const botPct = Number(((1 - minY) * 50).toFixed(1));
    const widthPct = Number((rightPct - leftPct).toFixed(1));
    const heightPct = Number((botPct - topPct).toFixed(1));
    const topMarkerY = Math.round(((1 - topMarker.y) * 0.5) * viewportHeight);
    const botMarkerY = Math.round(((1 - botMarker.y) * 0.5) * viewportHeight);
    const depressionDeg = Number(
      (
        (Math.atan2(kf.position[1] - kf.target[1], kf.position[2] - kf.target[2]) * 180) /
        Math.PI
      ).toFixed(2)
    );

    const outOfMargin = leftPct < 3 || rightPct > 97 || topPct < 3 || botPct > 97;
    const panelSide = panelSideBySection[id];
    const overlapsPanel =
      viewportWidth >= 1024 &&
      (panelSide === 'left' ? leftPct < 45.0 : rightPct > 55.0);

    const rect: ProjectedSeedRect = {
      id,
      leftPct,
      rightPct,
      centerPct,
      leftPx,
      rightPx,
      topPct,
      botPct,
      widthPct,
      heightPct,
      topMarkerY,
      botMarkerY,
      depressionDeg,
      outOfMargin,
      overlapsPanel,
    };
    results.push(rect);

    if (outOfMargin || overlapsPanel) {
      console.warn('[SeedFraming] Assertion failed for keyframe', JSON.stringify(rect));
    } else {
      console.info('[SeedFraming] Keyframe OK', JSON.stringify(rect));
    }
  }

  return results;
}
