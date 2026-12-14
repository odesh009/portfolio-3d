'use client';

import React, { Component, ReactNode, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BAY_SPECS, CORRIDOR_Z_END } from '@/three/corridor/corridorLayout';

useGLTF.setDecoderPath('/draco/');

export const SCOUT_MODEL_PATH = '/models/character/om-avatar.glb';
export const GUIDE_TARGET_HEIGHT = 1.64;
export const GUIDE_MOBILE_SCALE = 0.92;
export const GUIDE_CORRIDOR_OFFSET_DESKTOP = 2.4;
export const GUIDE_CORRIDOR_OFFSET_MOBILE = 2.0;
export const GUIDE_APPROACH_LATERAL_OFFSET = 0.5;
export const GUIDE_HOVER_BOB_METERS = 0.0;
export const GUIDE_HOVER_FREQ_HZ = 1.7;
export const GUIDE_FORWARD_PITCH_DEG = 0.0;
export const GUIDE_YAW_SWAY_RAD_PER_SEC = 0.12;
export const GUIDE_STRIDE_ROLL_DEG = 0.0;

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
    idleA: THREE.AnimationAction | null;
    idleFold: THREE.AnimationAction | null;
    walk: THREE.AnimationAction | null;
    greeting: THREE.AnimationAction | null;
    activeKey: 'idleA' | 'idleFold' | 'walk' | 'greeting' | null;
    greetingUntil: number;
    greetedInitial: boolean;
  } | null>(null);

  // Reusable scratch objects for standing camera-facing gaze without GC churn
  const gazeScratch = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      headWorldPos: new THREE.Vector3(),
      parentWorldQuat: new THREE.Quaternion(),
      desiredLocalQuat: new THREE.Quaternion(),
    }),
    []
  );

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
          if (mat.name === 'avaturn_glasses_1_material') {
            mat.transparent = true;
            mat.opacity = 0.08;
            mat.depthWrite = false;
            mat.envMapIntensity = 0.2;
          } else if (mat.name === 'avaturn_body_material') {
            mat.envMapIntensity = 0.55;
          } else if (mat.name.includes('hair')) {
            mat.envMapIntensity = 0.5;
          } else {
            mat.envMapIntensity = 0.72;
          }
          mat.needsUpdate = true;
        }
      }
    });

    if (meshCount === 0) {
      return null;
    }

    const mixer = new THREE.AnimationMixer(cloned);
    const findClip = (name: string) => THREE.AnimationClip.findByName(gltf.animations, name);

    const idleAClip = findClip('Idle_Talking_RT') ?? findClip('Idle_A_RT') ?? gltf.animations[0] ?? null;
    const idleFoldClip = findClip('Interact_RT') ?? findClip('Idle_FoldArms_RT') ?? idleAClip;
    const walkClip = findClip('Walk_RT') ?? idleAClip;
    const greetingClip = findClip('Land_Three_Point_RT') ?? findClip('Interact_RT') ?? idleAClip;

    const idleA = idleAClip ? mixer.clipAction(idleAClip) : null;
    const idleFold = idleFoldClip ? mixer.clipAction(idleFoldClip) : null;
    const walk = walkClip ? mixer.clipAction(walkClip) : null;
    const greeting = greetingClip ? mixer.clipAction(greetingClip) : null;

    [idleA, idleFold, walk].forEach((act) => {
      if (act) act.setLoop(THREE.LoopRepeat, Infinity);
    });
    if (greeting) {
      greeting.setLoop(THREE.LoopOnce, 1);
      greeting.clampWhenFinished = false;
    }

    // Measure height while posed in neutral standing Idle_A_RT so raised arms don't shrink scale
    if (idleA) {
      idleA.reset().play();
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

    const headBone = cloned.getObjectByName('Head') ?? null;

    return {
      root,
      cloned,
      mixer,
      idleA,
      idleFold,
      walk,
      greeting,
      headBone,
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
    animRef.current = {
      mixer: prepared.mixer,
      idleA: prepared.idleA,
      idleFold: prepared.idleFold,
      walk: prepared.walk,
      greeting: prepared.greeting,
      activeKey: prepared.idleA ? 'idleA' : null,
      greetingUntil: 0,
      greetedInitial: false,
    };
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
    gazeWeight: 1,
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
    // On desktop, cap +X (screen-left) travel offset so the character stays clear of the bottom-left story card
    const travelX = isMobile ? rawTravelX : Math.min(rawTravelX, 0.08);
    const travelZ = Math.min(CORRIDOR_Z_END - 1.2, camPos.z + aheadOffset);

    getBayParkTarget(pose.activeBayIndex, isMobile, m.parkTarget);
    const bayWeight = THREE.MathUtils.clamp(pose.activeBayWeight, 0, 1);

    const targetX = THREE.MathUtils.lerp(travelX, m.parkTarget.x, bayWeight);
    const targetZ = THREE.MathUtils.lerp(travelZ, m.parkTarget.z, bayWeight);

    // Keep track of pause anchor while allowing smooth settle into standing idle & gaze
    if (frozen && !reducedMotion && m.initialized && m.lastMobile === isMobile) {
      if (!m.frozenAnchor) {
        m.frozenAnchor = { camZ: camPos.z, targetX, targetZ };
      } else {
        m.frozenAnchor.camZ = camPos.z;
        m.frozenAnchor.targetX = targetX;
        m.frozenAnchor.targetZ = targetZ;
      }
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
          // Travel speed follows scroll velocity (clamped) so guide never outruns the camera
          const maxSpeed = THREE.MathUtils.clamp(Math.max(4.8, camSpeed * 1.15), 4.8, 13.5);
          const dampAlpha = 1 - Math.exp(-9.5 * dt);
          const desiredStep = dist * dampAlpha;
          const clampedStep = Math.min(desiredStep, maxSpeed * dt);
          const ratio = clampedStep / dist;
          m.x += dx * ratio;
          m.z += dz * ratio;
          speed = clampedStep / dt;

          // Keep guide ahead of camera during corridor travel
          const minLeadZ = camPos.z + (isMobile ? 1.6 : 1.9);
          const maxLeadZ = camPos.z + aheadOffset + 0.45;
          if (bayWeight < 0.08) {
            m.z = THREE.MathUtils.clamp(m.z, minLeadZ, maxLeadZ);
          }
        }
      }
    }

    const isWalking = (speed > 0.24 && bayWeight < 0.78) || bayWeight < 0.32;
    const isParked = bayWeight > 0.72 && speed < 0.45;

    if (!frozen && !reducedMotion) {
      m.animTime += dt;
    }

    const targetYaw =
      bayWeight > 0.35
        ? Math.atan2(camPos.x - m.x, camPos.z - m.z)
        : 0;

    const yawDiff = normalizeAngle(targetYaw - m.yaw);
    if (reducedMotion) {
      m.yaw = normalizeAngle(targetYaw);
    } else {
      const yawAlpha = 1 - Math.exp(-10.5 * dt);
      m.yaw = normalizeAngle(m.yaw + yawDiff * yawAlpha);
    }

    outerGroupRef.current.position.set(m.x, 0, m.z);
    outerGroupRef.current.rotation.set(0, m.yaw, 0);
    outerGroupRef.current.scale.setScalar(isMobile ? GUIDE_MOBILE_SCALE : 1);

    hoverGroupRef.current.position.set(0, 0, 0);
    hoverGroupRef.current.rotation.set(0, 0, 0);

    // Crossfade Om's Avaturn clips: Walk_RT while traversing corridor; Greeting_RT once on Bay 1; Idle_A_RT / Idle_FoldArms_RT when parked
    const anim = animRef.current;
    if (anim) {
      const now = performance.now();
      let desiredKey: 'idleA' | 'idleFold' | 'walk' | 'greeting' =
        pose.activeBayIndex % 2 === 1 ? 'idleFold' : 'idleA';

      if (isWalking && !reducedMotion) {
        desiredKey = 'walk';
        anim.greetingUntil = 0;
      } else if (isParked && !reducedMotion) {
        if (!anim.greetedInitial && pose.activeBayIndex === 0 && !frozen && anim.greeting) {
          anim.greetedInitial = true;
          anim.greetingUntil = now + Math.max(800, (anim.greeting.getClip().duration - 0.15) * 1000);
        }
        if (anim.greetingUntil > now && anim.greeting) {
          desiredKey = 'greeting';
        }
      }

      const switchTo = (key: 'idleA' | 'idleFold' | 'walk' | 'greeting') => {
        const next = anim[key];
        if (!next) return;
        const prev = anim.activeKey ? anim[anim.activeKey] : null;
        next.reset();
        next.setEffectiveWeight(1);
        next.setEffectiveTimeScale(
          key === 'walk' ? THREE.MathUtils.clamp(0.9 + speed * 0.08, 0.95, 1.45) : 0.9
        );
        if (prev && prev !== next) {
          prev.fadeOut(0.28);
          next.fadeIn(0.28).play();
        } else {
          next.play();
        }
        anim.activeKey = key;
      };

      if (anim.activeKey !== desiredKey) {
        switchTo(desiredKey);
      } else if (desiredKey === 'walk' && anim.walk) {
        anim.walk.setEffectiveTimeScale(
          THREE.MathUtils.clamp(0.9 + speed * 0.08, 0.95, 1.45)
        );
      }

      if (!reducedMotion) {
        anim.mixer.update(dt);
      }
    }

    // Look directly toward the user camera ONLY when standing/parked (never while walking down corridor)
    m.gazeWeight = THREE.MathUtils.lerp(
      m.gazeWeight,
      isParked && !isWalking ? 1 : 0,
      Math.min(1, dt * 6)
    );

    const head = prepared.headBone;
    if (head && head.parent && m.gazeWeight > 0.01) {
      prepared.root.updateMatrixWorld(true);
      head.getWorldPosition(gazeScratch.headWorldPos);
      gazeScratch.dummy.position.copy(gazeScratch.headWorldPos);
      gazeScratch.dummy.up.set(0, 1, 0);
      gazeScratch.dummy.lookAt(camPos.x, camPos.y, camPos.z);
      head.parent.getWorldQuaternion(gazeScratch.parentWorldQuat);
      gazeScratch.desiredLocalQuat
        .copy(gazeScratch.parentWorldQuat)
        .invert()
        .multiply(gazeScratch.dummy.quaternion);
      head.quaternion.slerp(gazeScratch.desiredLocalQuat, 0.65 * m.gazeWeight);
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
      {/* Local soft portrait key always positioned in front of Om's face inside dark bays */}
      <pointLight
        position={[0, 1.72, 1.55]}
        intensity={1.55}
        distance={4.2}
        decay={1.8}
        color="#FFF8F0"
      />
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
