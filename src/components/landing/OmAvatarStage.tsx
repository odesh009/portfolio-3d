'use client';

import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const AVATAR_URL = '/models/character/om-avatar.glb';
const LAND_CLIP = 'Land_Three_Point_RT';
const CLICK_CLIPS = ['Punch_Cross_RT', 'Bow_RT', 'Backflip_RT'] as const;
const STANDING_IDLE_CLIPS = ['Idle_FoldArms_RT', 'Idle_A_RT'] as const;
const IDLE_FALLBACK_CLIPS = ['Idle_A_RT', 'Idle_FoldArms_RT', 'Idle_Talking_RT'] as const;

export type AvatarFocus = 'day' | 'night' | 'center';

export interface OmAvatarStageProps {
  focusSide: AvatarFocus;
  splitPercent: number;
  avatarLeftPercent: number;
  isDragging: boolean;
  dragDirection: number; // -1 moving left, +1 moving right, 0 idle
  interactToken: number;
  onAvatarClick?: () => void;
}

interface SpinControlState {
  isSpinning: boolean;
  targetYaw: number;
}

function normalizeAngle(rad: number): number {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AvatarErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="h-32 w-px bg-gradient-to-b from-[#6B8CFF] via-[#F3F2EE] to-[#C97A46] opacity-50" />
        </div>
      );
    }
    return this.props.children;
  }
}

function AvatarRig({
  focusSide,
  splitPercent,
  avatarLeftPercent,
  isDragging,
  dragDirection,
  interactToken,
  spinRef,
}: OmAvatarStageProps & { spinRef: React.MutableRefObject<SpinControlState> }) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(AVATAR_URL);
  const { actions } = useAnimations(animations, modelRef);

  const [hovered, setHovered] = useState(false);
  const activeClipRef = useRef<string | null>(null);
  const oneShotEndAtRef = useRef<number>(0);
  const nextIdleSwitchAtRef = useRef<number>(0);
  const prevInteractTokenRef = useRef<number>(interactToken);
  const hasPlayedIntroRef = useRef<boolean>(false);
  const dayLightRef = useRef<THREE.PointLight>(null);
  const nightLightRef = useRef<THREE.PointLight>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const currentSpinYawRef = useRef<number>(0);
  const baseBodyYawRef = useRef<number>(0);

  // Cached bone refs & reusable math scratch objects for zero-GC gaze tracking
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const neckBoneRef = useRef<THREE.Object3D | null>(null);
  const lookDummyRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const headWorldPosRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const parentWorldQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const desiredLocalQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const gazeWeightRef = useRef<number>(1);
  const cameraLookYRef = useRef<number>(0.94);

  // Tune materials for crystal-clear facial visibility & cache Head/Neck bones
  useEffect(() => {
    headBoneRef.current = scene.getObjectByName('Head') ?? null;
    neckBoneRef.current = scene.getObjectByName('Neck') ?? null;

    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;

        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (!mat) return;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.name === 'avaturn_body_material') {
            std.envMapIntensity = 0.55;
            std.needsUpdate = true;
          } else if (std.name === 'avaturn_glasses_1_material') {
            std.transparent = true;
            std.opacity = 0.08;
            std.depthWrite = false;
            std.envMapIntensity = 0.2;
            std.needsUpdate = true;
          } else if (std.name.includes('hair')) {
            std.envMapIntensity = 0.5;
            std.needsUpdate = true;
          } else {
            std.envMapIntensity = 0.7;
            std.needsUpdate = true;
          }
        });
      }
    });
  }, [scene]);

  const transitionTo = (clipName: string, loop: boolean, timeScale = 1, forceRestart = false) => {
    const next = actions[clipName];
    if (!next) return;
    if (!forceRestart && activeClipRef.current === clipName && loop) return;

    // Fade out every other running action so old loops never stay blended with one-shots
    Object.entries(actions).forEach(([name, act]) => {
      if (act && name !== clipName && act.isRunning()) {
        act.fadeOut(0.28);
      }
    });

    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = false;
    next.setEffectiveTimeScale(timeScale);
    next.setEffectiveWeight(1);
    next.fadeIn(0.24).play();
    activeClipRef.current = clipName;
  };

  const pickRandomClip = (candidates: readonly string[]): string => {
    const available = candidates.filter((name) => Boolean(actions[name]));
    if (available.length > 0) {
      return available[Math.floor(Math.random() * available.length)];
    }
    for (const fallback of IDLE_FALLBACK_CLIPS) {
      if (actions[fallback]) return fallback;
    }
    return Object.keys(actions)[0] ?? '';
  };

  const scheduleNextIdleRoll = (now: number) => {
    nextIdleSwitchAtRef.current = now + 2800 + Math.random() * 2400;
  };

  const enterRandomStandingIdle = (now = performance.now()) => {
    const desired = pickRandomClip(STANDING_IDLE_CLIPS);
    if (desired) {
      transitionTo(desired, true, 0.95);
    }
    scheduleNextIdleRoll(now);
  };

  const playOneShotClip = (clipName: string, maxDurationMs?: number, baseTimeScale = 1.0) => {
    const act = actions[clipName];
    if (!act) return false;
    const rawDurationSec = act.getClip().duration || 1.5;
    // If a reaction clip (e.g. Bow_RT ~3.67s) exceeds maxDurationMs (~3s), speed it up cleanly so it finishes before returning
    const maxSec = maxDurationMs ? maxDurationMs / 1000 : Infinity;
    const timeScale = rawDurationSec / baseTimeScale > maxSec ? rawDurationSec / maxSec : baseTimeScale;
    const activeWindowMs = Math.max(700, (rawDurationSec / timeScale - 0.14) * 1000);
    oneShotEndAtRef.current = performance.now() + (maxDurationMs ? Math.min(maxDurationMs, activeWindowMs) : activeWindowMs);
    nextIdleSwitchAtRef.current = 0;
    transitionTo(clipName, false, timeScale, true);
    return true;
  };

  // Play Land_Three_Point_RT once on initial load (0.72x for a deliberate heroic landing), then settle randomly into standing idles
  useEffect(() => {
    if (hasPlayedIntroRef.current) return;
    if (actions[LAND_CLIP]) {
      hasPlayedIntroRef.current = true;
      playOneShotClip(LAND_CLIP, undefined, 0.72);
    } else if (Object.keys(actions).length > 0) {
      hasPlayedIntroRef.current = true;
      enterRandomStandingIdle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  // Trigger random Punch_Cross_RT or Bow_RT on direct avatar click and return smoothly within 3 seconds
  useEffect(() => {
    if (interactToken !== prevInteractTokenRef.current) {
      prevInteractTokenRef.current = interactToken;
      if (!isDragging) {
        const chosen = pickRandomClip(CLICK_CLIPS);
        if (chosen) {
          playOneShotClip(chosen, 2900);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactToken, isDragging, actions]);

  // Switch into Walk_RT while dragging the Day/Night seam, and back into random standing idles when released
  useEffect(() => {
    if (isDragging) {
      if (actions['Walk_RT']) {
        oneShotEndAtRef.current = 0;
        nextIdleSwitchAtRef.current = 0;
        transitionTo('Walk_RT', true, 1.15);
      }
    } else if (activeClipRef.current === 'Walk_RT') {
      enterRandomStandingIdle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging, actions]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = performance.now();

    // Return smoothly from one-shot clips (Land_Three_Point_RT, Punch_Cross_RT, Bow_RT) to random standing idle
    if (!isDragging && oneShotEndAtRef.current > 0 && now >= oneShotEndAtRef.current) {
      oneShotEndAtRef.current = 0;
      enterRandomStandingIdle(now);
    } else if (
      !isDragging &&
      oneShotEndAtRef.current === 0 &&
      nextIdleSwitchAtRef.current > 0 &&
      now >= nextIdleSwitchAtRef.current
    ) {
      // Periodically alternate randomly between Idle_FoldArms_RT and Idle_A_RT while standing
      enterRandomStandingIdle(now);
    }

    // Smoothly orient Om's base body toward the active world (or walk direction while dragging),
    // plus interactive drag spin that springs cleanly back to 0 on pointer release.
    let targetBaseYaw = 0;
    if (isDragging && dragDirection !== 0) {
      targetBaseYaw = dragDirection > 0 ? 0.45 : -0.45;
    } else if (focusSide === 'day') {
      targetBaseYaw = -0.24;
    } else if (focusSide === 'night') {
      targetBaseYaw = 0.24;
    } else {
      targetBaseYaw = 0;
    }
    baseBodyYawRef.current = THREE.MathUtils.lerp(
      baseBodyYawRef.current,
      targetBaseYaw,
      dt * 5.2,
    );

    const spinState = spinRef.current;
    if (spinState.isSpinning) {
      currentSpinYawRef.current = THREE.MathUtils.damp(
        currentSpinYawRef.current,
        spinState.targetYaw,
        18,
        dt,
      );
    } else {
      // Shortest-path smooth spring back to original position when released
      currentSpinYawRef.current = normalizeAngle(currentSpinYawRef.current);
      currentSpinYawRef.current = THREE.MathUtils.damp(
        currentSpinYawRef.current,
        0,
        7.5,
        dt,
      );
      if (Math.abs(currentSpinYawRef.current) < 0.002) {
        currentSpinYawRef.current = 0;
      }
    }

    if (rootRef.current) {
      rootRef.current.rotation.y = baseBodyYawRef.current + currentSpinYawRef.current;
    }

    // Track vertical apex cleanly during Backflip_RT so inverted boots never clip at the top edge
    const isBackflipping = activeClipRef.current === 'Backflip_RT' && oneShotEndAtRef.current > 0;
    const camSpeed = isBackflipping ? 7.5 : 5.2;
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      isBackflipping ? 1.82 : 1.05,
      Math.min(1, dt * camSpeed),
    );
    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      isBackflipping ? 4.65 : 3.56,
      Math.min(1, dt * camSpeed),
    );
    cameraLookYRef.current = THREE.MathUtils.lerp(
      cameraLookYRef.current,
      isBackflipping ? 1.56 : 0.94,
      Math.min(1, dt * camSpeed),
    );
    state.camera.lookAt(0, cameraLookYRef.current, 0);

    // Fade user-facing gaze out during action one-shots, walking, or user drag spins,
    // then smoothly re-engage eye contact once settled in standing idles.
    const isPlayingAction =
      oneShotEndAtRef.current > 0 ||
      activeClipRef.current === LAND_CLIP ||
      activeClipRef.current === 'Punch_Cross_RT' ||
      activeClipRef.current === 'Bow_RT' ||
      activeClipRef.current === 'Backflip_RT';
    const isWalking = isDragging || activeClipRef.current === 'Walk_RT';
    const isTurnedByUser = spinState.isSpinning || Math.abs(currentSpinYawRef.current) > 0.14;
    gazeWeightRef.current = THREE.MathUtils.lerp(
      gazeWeightRef.current,
      isWalking || isTurnedByUser || isPlayingAction ? 0 : 1,
      Math.min(1, dt * 6),
    );

    const head = headBoneRef.current;
    const neck = neckBoneRef.current;
    const gazeWeight = gazeWeightRef.current;
    if (head && head.parent && gazeWeight > 0.01) {
      scene.updateMatrixWorld(true);
      const monitorCenterX = ((50 - avatarLeftPercent) / 50) * 1.4;
      lookTargetRef.current.set(monitorCenterX, 1.54, 3.35);

      const dummy = lookDummyRef.current;
      const headWorldPos = headWorldPosRef.current;
      const parentWorldQuat = parentWorldQuatRef.current;
      const desiredLocalQuat = desiredLocalQuatRef.current;

      if (neck && neck.parent) {
        neck.getWorldPosition(headWorldPos);
        dummy.position.copy(headWorldPos);
        dummy.up.set(0, 1, 0);
        dummy.lookAt(lookTargetRef.current);
        neck.parent.getWorldQuaternion(parentWorldQuat);
        desiredLocalQuat.copy(parentWorldQuat).invert().multiply(dummy.quaternion);
        neck.quaternion.slerp(desiredLocalQuat, 0.24 * gazeWeight);
        neck.updateMatrixWorld(true);
      }

      head.getWorldPosition(headWorldPos);
      dummy.position.copy(headWorldPos);
      dummy.up.set(0, 1, 0);
      dummy.lookAt(lookTargetRef.current);
      head.parent.getWorldQuaternion(parentWorldQuat);
      desiredLocalQuat.copy(parentWorldQuat).invert().multiply(dummy.quaternion);

      // Blend ~82% toward monitor-center eye contact when standing, 0% when walking or spinning
      head.quaternion.slerp(desiredLocalQuat, 0.82 * gazeWeight);
    }

    // Balance Day-blue vs Night-copper back-rim lights cleanly without muddying skin tones
    const dayBias = THREE.MathUtils.clamp(splitPercent / 100, 0.2, 0.8);
    const nightBias = 1 - dayBias;

    if (dayLightRef.current) {
      dayLightRef.current.intensity = THREE.MathUtils.lerp(
        dayLightRef.current.intensity,
        1.4 + dayBias * 3.0,
        dt * 5,
      );
    }
    if (nightLightRef.current) {
      nightLightRef.current.intensity = THREE.MathUtils.lerp(
        nightLightRef.current.intensity,
        1.4 + nightBias * 3.0,
        dt * 5,
      );
    }

    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.12;
    }
  });

  const ringColor =
    focusSide === 'day' ? '#6B8CFF' : focusSide === 'night' ? '#C97A46' : '#E2DED5';

  return (
    <>
      {/* Clean neutral portrait key + soft beauty fill so Om's face is sharp and natural */}
      <hemisphereLight args={['#F5F7FA', '#232630', 1.15]} />
      <directionalLight
        position={[0.35, 2.2, 3.6]}
        intensity={1.75}
        color="#FFFBF5"
      />
      <directionalLight
        position={[-0.7, 1.5, 2.8]}
        intensity={0.75}
        color="#F0F5FF"
      />
      <pointLight
        position={[0, 1.68, 1.85]}
        intensity={1.45}
        distance={5}
        decay={2}
        color="#FFF8F0"
      />

      {/* Back-side Day-blue & Night-copper silhouette rim lights (kept behind Z so face stays clean) */}
      <pointLight
        ref={dayLightRef}
        position={[-2.1, 1.65, -0.75]}
        intensity={2.8}
        distance={7}
        decay={2}
        color="#6B8CFF"
      />
      <pointLight
        ref={nightLightRef}
        position={[2.1, 1.65, -0.75]}
        intensity={2.8}
        distance={7}
        decay={2}
        color="#C97A46"
      />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#FFFFFF"
          scale={[5, 3, 1]}
          position={[0, 2.5, 4]}
          rotation={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#DCE8FF"
          scale={[3, 4, 1]}
          position={[-4, 1.8, -0.5]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#F0B084"
          scale={[3, 4, 1]}
          position={[4, 1.8, -0.5]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      {/* Om's grounded Avaturn avatar */}
      <group
        ref={rootRef}
        position={[0, 0, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <group ref={modelRef}>
          <primitive object={scene} />
        </group>
      </group>

      {/* Grounded hairline footing disc & crisp contact shadow */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
      >
        <ringGeometry args={[0.42, 0.445, 64]} />
        <meshBasicMaterial color={ringColor} transparent opacity={hovered ? 0.55 : 0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <circleGeometry args={[0.42, 48]} />
        <meshBasicMaterial color="#090B0E" transparent opacity={0.35} />
      </mesh>

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.7}
        scale={2.4}
        blur={2.0}
        far={2.2}
        color="#040507"
      />
    </>
  );
}

useGLTF.preload(AVATAR_URL);

export default function OmAvatarStage(props: OmAvatarStageProps) {
  const [spinning, setSpinning] = useState(false);
  const spinRef = useRef<SpinControlState>({ isSpinning: false, targetYaw: 0 });
  const lastXRef = useRef<number>(0);
  const dragTravelRef = useRef<number>(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lastXRef.current = e.clientX;
    dragTravelRef.current = 0;
    spinRef.current.isSpinning = true;
    spinRef.current.targetYaw = 0;
    setSpinning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spinRef.current.isSpinning) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    dragTravelRef.current += Math.abs(dx);
    spinRef.current.targetYaw += dx * 0.015;
  };

  const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spinRef.current.isSpinning) return;
    spinRef.current.isSpinning = false;
    spinRef.current.targetYaw = 0;
    setSpinning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    // Tap/click without dragging triggers random Punch_Cross_RT or Bow_RT
    if (dragTravelRef.current < 6) {
      props.onAvatarClick?.();
    }
  };

  return (
    <AvatarErrorBoundary>
      <div className="pointer-events-none relative h-full w-full select-none">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.05, 3.56], fov: 40, near: 0.1, far: 25 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          style={{ background: 'transparent', pointerEvents: 'none' }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.94, 0);
          }}
        >
          <Suspense fallback={null}>
            <AvatarRig {...props} spinRef={spinRef} />
          </Suspense>
        </Canvas>

        {/* Centered interactive drag/click hit-area so graph cards remain clickable while the WebGL canvas has generous horizontal room */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerRelease}
          onPointerCancel={handlePointerRelease}
          className={`pointer-events-auto absolute inset-y-0 left-1/2 w-[230px] -translate-x-1/2 touch-pan-y sm:w-[270px] xl:w-[300px] ${
            spinning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          aria-label="Interactive 3D avatar of Om Deshmukh — drag to rotate or click to interact"
        />
      </div>
    </AvatarErrorBoundary>
  );
}
