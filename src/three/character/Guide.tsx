'use client';

import React, { Component, ReactNode, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BAY_SPECS, CORRIDOR_Z_END } from '@/three/corridor/corridorLayout';

useGLTF.setDecoderPath('/draco/');

export const SCOUT_MODEL_PATH = '/models/character/scout.glb';
export const GUIDE_TARGET_HEIGHT = 1.55;
export const GUIDE_MOBILE_SCALE = 0.92;
export const GUIDE_CORRIDOR_OFFSET_DESKTOP = 2.4;
export const GUIDE_CORRIDOR_OFFSET_MOBILE = 2.0;
export const GUIDE_APPROACH_LATERAL_OFFSET = 0.5;
export const GUIDE_HOVER_BOB_METERS = 0.018;
export const GUIDE_HOVER_FREQ_HZ = 1.7;
export const GUIDE_FORWARD_PITCH_DEG = 1.8;
export const GUIDE_YAW_SWAY_RAD_PER_SEC = 0.12;
export const GUIDE_STRIDE_ROLL_DEG = 1.2;

export interface GuidePoseState {
  activeBayIndex: number;
  activeBayWeight: number;
  approachingBayIndex: number;
  camPos: THREE.Vector3;
}

export interface GuideProps {
  poseRef: React.MutableRefObject<GuidePoseState>;
  isMobile: boolean;
  reducedMotion: boolean;
  frozen?: boolean;
  onRegisterGroup?: (group: THREE.Group | null) => void;
  onSettledChange?: (settled: boolean) => void;
  onLoaded?: () => void;
}

function normalizeAngle(rad: number): number {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

function getBayParkTarget(
  bayIndex: number,
  isMobile: boolean,
  out: { x: number; z: number }
): void {
  const bay = BAY_SPECS[bayIndex] ?? BAY_SPECS[0];
  if (isMobile) {
    out.x = bay.side === -1 ? -3.3 : 3.0;
    out.z = bay.side === -1 ? bay.bayZ - 0.6 : bay.bayZ + 0.8;
  } else {
    out.x = bay.side === -1 ? -2.8 : 1.6;
    out.z = bay.side === -1 ? bay.bayZ - 1.8 : bay.bayZ + 1.3;
  }
}

interface GuideErrorBoundaryProps {
  children: ReactNode;
}

class GuideErrorBoundary extends Component<GuideErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(): void {
    console.warn('[guide] missing');
  }

  render(): ReactNode {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function GuideInner({
  poseRef,
  isMobile,
  reducedMotion,
  frozen = false,
  onRegisterGroup,
  onSettledChange,
  onLoaded,
}: GuideProps) {
  const gltf = useGLTF(SCOUT_MODEL_PATH);
  const outerGroupRef = useRef<THREE.Group>(null);
  const hoverGroupRef = useRef<THREE.Group>(null);
  const missingLoggedRef = useRef(false);
  const animRef = useRef<{
    mixer: THREE.AnimationMixer;
    action: THREE.AnimationAction | null;
  } | null>(null);

  const prepared = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    let meshCount = 0;

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      meshCount += 1;
      obj.frustumCulled = false;
      obj.castShadow = false;
      obj.receiveShadow = false;

      if (obj instanceof THREE.SkinnedMesh && obj.skeleton) {
        obj.skeleton.update();
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.envMapIntensity = 0.9;
        }
      }
    });

    if (meshCount === 0) {
      return null;
    }

    const mixer = new THREE.AnimationMixer(cloned);
    const clip =
      THREE.AnimationClip.findByName(gltf.animations, 'lookingAround') ??
      gltf.animations[0] ??
      null;
    const action = clip ? mixer.clipAction(clip) : null;
    if (action) {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.play();
      action.timeScale = 0;
      mixer.update(0);
    }

    cloned.updateMatrixWorld(true);
    cloned.traverse((obj) => {
      if (obj instanceof THREE.SkinnedMesh && obj.skeleton) {
        obj.skeleton.update();
      }
    });

    const box = new THREE.Box3().setFromObject(cloned);
    const boxSize = new THREE.Vector3();
    const boxCenter = new THREE.Vector3();
    box.getSize(boxSize);
    box.getCenter(boxCenter);

    const rawHeight = boxSize.y;
    const normScale =
      rawHeight > 0.001 && Number.isFinite(rawHeight)
        ? GUIDE_TARGET_HEIGHT / rawHeight
        : 1;

    const root = new THREE.Group();
    root.name = 'scout-guide-normalized';
    root.add(cloned);
    root.scale.setScalar(normScale);
    root.position.set(
      -boxCenter.x * normScale,
      -box.min.y * normScale,
      -boxCenter.z * normScale
    );

    return {
      root,
      cloned,
      mixer,
      action,
    };
  }, [gltf.scene, gltf.animations]);

  useEffect(() => {
    if (!prepared && !missingLoggedRef.current) {
      missingLoggedRef.current = true;
      console.warn('[guide] missing');
    }
  }, [prepared]);

  useEffect(() => {
    if (!prepared) {
      animRef.current = null;
      return;
    }
    animRef.current = { mixer: prepared.mixer, action: prepared.action };
    onRegisterGroup?.(outerGroupRef.current);
    onLoaded?.();
    return () => {
      animRef.current = null;
      onRegisterGroup?.(null);
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.cloned);
    };
  }, [prepared, onRegisterGroup, onLoaded]);

  const motionRef = useRef({
    initialized: false,
    x: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    hoverMix: 0,
    prevCamZ: 0,
    lastMobile: isMobile,
    settled: true,
    animTime: 0,
    frozenAnchor: null as { camZ: number; targetX: number; targetZ: number } | null,
    parkTarget: { x: 0, z: 0 },
  });

  useFrame((_, delta) => {
    if (!prepared || !outerGroupRef.current || !hoverGroupRef.current) return;

    const dt = Math.min(Math.max(delta, 0.0001), 0.1);
    const pose = poseRef.current;
    const m = motionRef.current;
    const camPos = pose.camPos;
    const aheadOffset = isMobile ? GUIDE_CORRIDOR_OFFSET_MOBILE : GUIDE_CORRIDOR_OFFSET_DESKTOP;
    const approachingBay = BAY_SPECS[pose.approachingBayIndex] ?? BAY_SPECS[0];

    const rawTravelX = approachingBay.side * GUIDE_APPROACH_LATERAL_OFFSET;
    // On desktop, cap +X (screen-left) travel offset so the scout stays clear of the bottom-left story card
    const travelX = isMobile ? rawTravelX : Math.min(rawTravelX, 0.08);
    const travelZ = Math.min(CORRIDOR_Z_END - 1.2, camPos.z + aheadOffset);

    getBayParkTarget(pose.activeBayIndex, isMobile, m.parkTarget);
    const bayWeight = THREE.MathUtils.clamp(pose.activeBayWeight, 0, 1);

    const targetX = THREE.MathUtils.lerp(travelX, m.parkTarget.x, bayWeight);
    const targetZ = THREE.MathUtils.lerp(travelZ, m.parkTarget.z, bayWeight);

    // Freeze guide pose, bob, and animation when autoplay is paused unless the user scrolled manually
    if (frozen && !reducedMotion && m.initialized && m.lastMobile === isMobile) {
      if (!m.frozenAnchor) {
        m.frozenAnchor = { camZ: camPos.z, targetX, targetZ };
      }
      const camMovedManually =
        Math.abs(camPos.z - m.frozenAnchor.camZ) > 0.05 ||
        Math.hypot(targetX - m.frozenAnchor.targetX, targetZ - m.frozenAnchor.targetZ) > 0.08;
      if (!camMovedManually) {
        if (!m.settled) {
          m.settled = true;
          onSettledChange?.(true);
        }
        return;
      }
      m.frozenAnchor.camZ = camPos.z;
      m.frozenAnchor.targetX = targetX;
      m.frozenAnchor.targetZ = targetZ;
    } else if (!frozen) {
      m.frozenAnchor = null;
    }

    let speed = 0;

    if (!m.initialized || m.lastMobile !== isMobile || reducedMotion) {
      m.x = targetX;
      m.z = targetZ;
      m.prevCamZ = camPos.z;
      m.lastMobile = isMobile;
      m.initialized = true;
      const initialYaw =
        bayWeight > 0.35
          ? Math.atan2(camPos.x - m.x, camPos.z - m.z)
          : 0;
      m.yaw = normalizeAngle(initialYaw);
      m.pitch = 0;
      m.hoverMix = 0;
    } else {
      const camSpeed = Math.abs(camPos.z - m.prevCamZ) / dt;
      m.prevCamZ = camPos.z;

      const dx = targetX - m.x;
      const dz = targetZ - m.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.0005) {
        if (bayWeight >= 0.4) {
          const alpha = 1 - Math.exp(-12.0 * dt);
          const nextX = THREE.MathUtils.lerp(m.x, targetX, alpha);
          const nextZ = THREE.MathUtils.lerp(m.z, targetZ, alpha);
          speed = Math.hypot(nextX - m.x, nextZ - m.z) / dt;
          m.x = nextX;
          m.z = nextZ;
        } else {
          // Travel speed follows scroll velocity (clamped) so scout never outruns the camera
          const maxSpeed = THREE.MathUtils.clamp(Math.max(4.8, camSpeed * 1.15), 4.8, 13.5);
          const dampAlpha = 1 - Math.exp(-9.5 * dt);
          const desiredStep = dist * dampAlpha;
          const clampedStep = Math.min(desiredStep, maxSpeed * dt);
          const ratio = clampedStep / dist;
          m.x += dx * ratio;
          m.z += dz * ratio;
          speed = clampedStep / dt;

          // Keep scout ahead of camera during corridor travel
          const minLeadZ = camPos.z + (isMobile ? 1.6 : 1.9);
          const maxLeadZ = camPos.z + aheadOffset + 0.45;
          if (bayWeight < 0.08) {
            m.z = THREE.MathUtils.clamp(m.z, minLeadZ, maxLeadZ);
          }
        }
      }
    }

    const isMoving = speed > 0.18 && bayWeight < 0.85;
    const targetHoverMix = isMoving && !reducedMotion && !frozen ? 1 : 0;
    m.hoverMix = THREE.MathUtils.damp(m.hoverMix, targetHoverMix, 7.0, dt);

    if (!frozen && !reducedMotion) {
      m.animTime += dt;
    }
    const t = m.animTime;
    const swayYaw = Math.sin(t * GUIDE_YAW_SWAY_RAD_PER_SEC) * 0.12 * m.hoverMix;

    const targetYaw =
      bayWeight > 0.35
        ? Math.atan2(camPos.x - m.x, camPos.z - m.z)
        : swayYaw;

    const yawDiff = normalizeAngle(targetYaw - m.yaw);
    if (reducedMotion) {
      m.yaw = normalizeAngle(targetYaw);
    } else {
      const yawAlpha = 1 - Math.exp(-10.5 * dt);
      m.yaw = normalizeAngle(m.yaw + yawDiff * yawAlpha);
    }

    const targetPitch =
      THREE.MathUtils.degToRad(GUIDE_FORWARD_PITCH_DEG) * m.hoverMix;
    m.pitch = THREE.MathUtils.damp(m.pitch, targetPitch, 8.0, dt);

    // 1.7 Hz walking step cadence with subtle stride roll; grounded at y = 0 when parked
    const bobOffset =
      (GUIDE_HOVER_BOB_METERS +
        GUIDE_HOVER_BOB_METERS * Math.sin(t * Math.PI * 2 * GUIDE_HOVER_FREQ_HZ)) *
      m.hoverMix;
    const strideRoll =
      Math.sin(t * Math.PI * GUIDE_HOVER_FREQ_HZ) *
      THREE.MathUtils.degToRad(GUIDE_STRIDE_ROLL_DEG) *
      m.hoverMix;

    outerGroupRef.current.position.set(m.x, 0, m.z);
    outerGroupRef.current.rotation.set(0, m.yaw, 0);
    outerGroupRef.current.scale.setScalar(isMobile ? GUIDE_MOBILE_SCALE : 1);

    hoverGroupRef.current.position.set(0, bobOffset, 0);
    hoverGroupRef.current.rotation.set(m.pitch, 0, strideRoll);

    // Play lookingAround looping at 0.9x while parked at a bay; pause (timeScale 0) while travelling or frozen
    const anim = animRef.current;
    if (anim?.action) {
      const isParked = bayWeight > 0.72 && speed < 0.45;
      anim.action.timeScale = isParked && !reducedMotion && !frozen ? 0.9 : 0;
      if (!reducedMotion && !frozen) {
        anim.mixer.update(dt);
      }
    }

    const distRemain = Math.hypot(targetX - m.x, targetZ - m.z);
    const nowSettled = distRemain < 0.06 && Math.abs(yawDiff) < 0.06;
    if (nowSettled !== m.settled) {
      m.settled = nowSettled;
      onSettledChange?.(nowSettled);
    }
  });

  if (!prepared) return null;

  return (
    <group ref={outerGroupRef} name="scout-guide">
      <group ref={hoverGroupRef}>
        <primitive object={prepared.root} />
      </group>
    </group>
  );
}

export function Guide(props: GuideProps) {
  return (
    <GuideErrorBoundary>
      <Suspense fallback={null}>
        <GuideInner {...props} />
      </Suspense>
    </GuideErrorBoundary>
  );
}
