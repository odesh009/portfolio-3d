import * as THREE from 'three';
import { KeyframeSectionId, SceneScrollMetrics } from '@/context/SceneContext';

export interface CameraKeyframe {
  id: KeyframeSectionId;
  position: [number, number, number];
  target: [number, number, number];
  exposure: number;
}

export interface EvaluatedCameraState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  exposure: number;
}

export interface ProjectedDeskRect {
  id: KeyframeSectionId;
  position: [number, number, number];
  target: [number, number, number];
  leftPct: number;
  rightPct: number;
  topPct: number;
  botPct: number;
  inFrame: boolean;
  overlapsPanel: boolean;
}

export const STUDIO_CAMERA_FOV = 32;

/**
 * World-space bounding box of the desk assembly (pedestals, slab, monitors, lamp)
 * used for numerical framing verification across keyframes.
 */
export const STUDIO_DESK_BOUNDS = {
  min: [-1.0, 0.0, -0.65] as const,
  max: [1.45, 1.48, 0.35] as const,
};

/**
 * Phase A camera keyframes:
 * - hero: wide studio shot (desk lower 60%, wall upper 40%, rack inside right margin, giant type above wall line)
 * - desk: pushed in close — monitors fill upper half, keyboard in lower foreground, portrait visible at upper edge
 * - rack: swing right and level, full rack with bright LEDs in the right third
 * - bench/wall/library/door: hold rack framing as stubs for phase B
 */
export const CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  {
    id: 'hero',
    position: [2.35, 2.0, 5.05],
    target: [0.05, 1.5, 0],
    exposure: 0.88,
  },
  {
    id: 'desk',
    position: [2.20, 1.44, 2.48],
    target: [0.80, 0.94, 0.04],
    exposure: 0.88,
  },
  {
    id: 'rack',
    position: [3.15, 1.38, 2.55],
    target: [1.05, 0.86, -0.95],
    exposure: 0.88,
  },
  {
    id: 'bench',
    position: [3.15, 1.38, 2.55],
    target: [1.05, 0.86, -0.95],
    exposure: 0.88,
  },
  {
    id: 'wall',
    position: [3.15, 1.38, 2.55],
    target: [1.05, 0.86, -0.95],
    exposure: 0.88,
  },
  {
    id: 'library',
    position: [3.15, 1.38, 2.55],
    target: [1.05, 0.86, -0.95],
    exposure: 0.88,
  },
  {
    id: 'door',
    position: [3.15, 1.38, 2.55],
    target: [1.05, 0.86, -0.95],
    exposure: 0.88,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Evaluates the interpolated camera state into a caller-owned output object
 * with zero heap allocations.
 */
export function evaluateCameraKeyframe(
  metrics: SceneScrollMetrics,
  isMobile: boolean,
  out: EvaluatedCameraState
): void {
  const hero = CAMERA_KEYFRAMES[0];
  const desk = CAMERA_KEYFRAMES[1];
  const rack = CAMERA_KEYFRAMES[2];

  const tDesk = metrics.transitions.heroToDesk;
  const tRack = metrics.transitions.deskToRack;

  let posX = lerp(hero.position[0], desk.position[0], tDesk);
  let posY = lerp(hero.position[1], desk.position[1], tDesk);
  let posZ = lerp(hero.position[2], desk.position[2], tDesk);

  let targetX = lerp(hero.target[0], desk.target[0], tDesk);
  let targetY = lerp(hero.target[1], desk.target[1], tDesk);
  let targetZ = lerp(hero.target[2], desk.target[2], tDesk);
  let exposure = lerp(hero.exposure, desk.exposure, tDesk);

  posX = lerp(posX, rack.position[0], tRack);
  posY = lerp(posY, rack.position[1], tRack);
  posZ = lerp(posZ, rack.position[2], tRack);

  targetX = lerp(targetX, rack.target[0], tRack);
  targetY = lerp(targetY, rack.target[1], tRack);
  targetZ = lerp(targetZ, rack.target[2], tRack);
  exposure = lerp(exposure, rack.exposure, tRack);

  if (isMobile) {
    // Pull hero back on narrow portrait viewports so the full desk & rack sit cleanly with >=24px margin
    const mobileHeroPos: [number, number, number] = [2.4, 2.5, 15.6];
    const mobileHeroTarget: [number, number, number] = [0.15, 0.28, -0.2];
    const mobileDeskPos: [number, number, number] = [1.45, 1.58, 4.6];
    const mobileDeskTarget: [number, number, number] = [0.22, 0.95, 0.05];
    const mobileRackPos: [number, number, number] = [3.1, 1.32, 4.1];
    const mobileRackTarget: [number, number, number] = [1.64, 0.72, -1.0];

    posX = lerp(mobileHeroPos[0], mobileDeskPos[0], tDesk);
    posY = lerp(mobileHeroPos[1], mobileDeskPos[1], tDesk);
    posZ = lerp(mobileHeroPos[2], mobileDeskPos[2], tDesk);
    targetX = lerp(mobileHeroTarget[0], mobileDeskTarget[0], tDesk);
    targetY = lerp(mobileHeroTarget[1], mobileDeskTarget[1], tDesk);
    targetZ = lerp(mobileHeroTarget[2], mobileDeskTarget[2], tDesk);

    posX = lerp(posX, mobileRackPos[0], tRack);
    posY = lerp(posY, mobileRackPos[1], tRack);
    posZ = lerp(posZ, mobileRackPos[2], tRack);
    targetX = lerp(targetX, mobileRackTarget[0], tRack);
    targetY = lerp(targetY, mobileRackTarget[1], tRack);
    targetZ = lerp(targetZ, mobileRackTarget[2], tRack);
  }

  out.posX = posX;
  out.posY = posY;
  out.posZ = posZ;
  out.targetX = targetX;
  out.targetY = targetY;
  out.targetZ = targetZ;
  out.exposure = exposure;
}

/**
 * Projects the desk's world-space bounding box into screen-space percentages
 * for hero, desk, and rack keyframes and logs the result in dev mode.
 */
export function assertStudioKeyframeFraming(
  viewportWidth: number,
  viewportHeight: number
): ProjectedDeskRect[] {
  const aspect = Math.max(viewportWidth / Math.max(viewportHeight, 1), 0.4);
  const cam = new THREE.PerspectiveCamera(STUDIO_CAMERA_FOV, aspect, 0.1, 45);
  const { min, max } = STUDIO_DESK_BOUNDS;
  const checkedIds: KeyframeSectionId[] = ['hero', 'desk', 'rack'];

  // Panel horizontal zones at 1440px: desk panel sits right (64%..96%), rack panel sits left (4%..38%)
  const results: ProjectedDeskRect[] = [];

  for (const id of checkedIds) {
    const kf = CAMERA_KEYFRAMES.find((k) => k.id === id);
    if (!kf) continue;

    cam.position.set(...kf.position);
    cam.lookAt(...kf.target);
    cam.updateMatrixWorld();

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const x of [min[0], max[0]]) {
      for (const y of [min[1], max[1]]) {
        for (const z of [min[2], max[2]]) {
          const pt = new THREE.Vector3(x, y, z).project(cam);
          minX = Math.min(minX, pt.x);
          maxX = Math.max(maxX, pt.x);
          minY = Math.min(minY, pt.y);
          maxY = Math.max(maxY, pt.y);
        }
      }
    }

    const leftPct = Number(((minX + 1) * 50).toFixed(1));
    const rightPct = Number(((maxX + 1) * 50).toFixed(1));
    const topPct = Number(((1 - maxY) * 50).toFixed(1));
    const botPct = Number(((1 - minY) * 50).toFixed(1));

    const inFrame = rightPct > 10 && leftPct < 90 && botPct > 10 && topPct < 90;
    const overlapsPanel =
      viewportWidth >= 1024 && id === 'hero'
        ? topPct < 52 // hero giant type sits above ~52%
        : false;

    const rect: ProjectedDeskRect = {
      id,
      position: [...kf.position],
      target: [...kf.target],
      leftPct,
      rightPct,
      topPct,
      botPct,
      inFrame,
      overlapsPanel,
    };
    results.push(rect);

    console.info('[StudioFraming]', JSON.stringify(rect));
  }

  return results;
}
