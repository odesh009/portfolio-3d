'use client';

import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const AVATAR_URL = '/models/character/om-avatar.glb';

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
  onAvatarClick,
}: OmAvatarStageProps) {
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(AVATAR_URL);
  const { actions } = useAnimations(animations, modelRef);

  const [hovered, setHovered] = useState(false);
  const activeClipRef = useRef<string | null>(null);
  const greetingEndAtRef = useRef<number>(0);
  const prevInteractTokenRef = useRef<number>(interactToken);
  const hasPlayedIntroRef = useRef<boolean>(false);
  const dayLightRef = useRef<THREE.PointLight>(null);
  const nightLightRef = useRef<THREE.PointLight>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Cached bone refs & reusable math scratch objects for zero-GC gaze tracking
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const neckBoneRef = useRef<THREE.Object3D | null>(null);
  const lookDummyRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const headWorldPosRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const parentWorldQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const desiredLocalQuatRef = useRef<THREE.Quaternion>(new THREE.Quaternion());
  const gazeWeightRef = useRef<number>(1);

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

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  const transitionTo = (clipName: string, loop: boolean, timeScale = 1) => {
    const next = actions[clipName];
    if (!next) return;
    if (activeClipRef.current === clipName && loop) return;

    const prevName = activeClipRef.current;
    const prev = prevName ? actions[prevName] : null;

    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = false;
    next.setEffectiveTimeScale(timeScale);
    next.setEffectiveWeight(1);

    if (prev && prev !== next) {
      prev.fadeOut(0.32);
      next.fadeIn(0.32).play();
    } else {
      next.fadeIn(0.22).play();
    }
    activeClipRef.current = clipName;
  };

  // Pick the ideal resting clip based on whether we are centered or presenting Day/Night
  const getRestingClip = (side: AvatarFocus): string => {
    if (side !== 'center' && actions['Idle_FoldArms_RT']) {
      return 'Idle_FoldArms_RT';
    }
    if (actions['Idle_A_RT']) return 'Idle_A_RT';
    if (actions['Idle_Talking_RT']) return 'Idle_Talking_RT';
    return Object.keys(actions)[0] ?? '';
  };

  // Play warm Greeting_RT once on initial load, then settle cleanly into Idle_A_RT
  useEffect(() => {
    if (hasPlayedIntroRef.current) return;
    if (actions['Greeting_RT']) {
      hasPlayedIntroRef.current = true;
      greetingEndAtRef.current = performance.now() + 4300;
      transitionTo('Greeting_RT', false, 1.05);
    } else if (actions['Idle_A_RT']) {
      hasPlayedIntroRef.current = true;
      transitionTo('Idle_A_RT', true, 0.95);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  // Switch between confident Idle_FoldArms_RT (Day/Night focus) and relaxed Idle_A_RT (center)
  useEffect(() => {
    if (isDragging) return;
    if (activeClipRef.current === 'Greeting_RT' && performance.now() < greetingEndAtRef.current) {
      return;
    }
    const desired = getRestingClip(focusSide);
    if (desired) {
      transitionTo(desired, true, 0.95);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSide, isDragging, actions]);

  // Trigger Greeting_RT on direct avatar click (interactToken increment)
  useEffect(() => {
    if (interactToken !== prevInteractTokenRef.current) {
      prevInteractTokenRef.current = interactToken;
      if (!isDragging && actions['Greeting_RT']) {
        greetingEndAtRef.current = performance.now() + 4300;
        activeClipRef.current = null;
        transitionTo('Greeting_RT', false, 1.08);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactToken, isDragging, actions]);

  // Switch into Walk_RT while dragging the Day/Night seam
  useEffect(() => {
    if (isDragging) {
      if (actions['Walk_RT']) {
        transitionTo('Walk_RT', true, 1.15);
      }
    } else if (activeClipRef.current === 'Walk_RT') {
      const desired = getRestingClip(focusSide);
      if (desired) {
        transitionTo(desired, true, 0.95);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging, focusSide, actions]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = performance.now();

    // Return smoothly from one-shot Greeting_RT back to resting pose
    if (
      !isDragging &&
      activeClipRef.current === 'Greeting_RT' &&
      greetingEndAtRef.current > 0 &&
      now >= greetingEndAtRef.current
    ) {
      greetingEndAtRef.current = 0;
      const desired = getRestingClip(focusSide);
      if (desired) transitionTo(desired, true, 0.95);
    }

    // Smoothly orient Om's body toward the active world (or walk direction while dragging),
    // keeping his torso engaged while his head maintains eye contact with the user at monitor center.
    if (rootRef.current) {
      let targetYaw = 0;
      if (isDragging && dragDirection !== 0) {
        targetYaw = dragDirection > 0 ? 0.45 : -0.45;
      } else if (focusSide === 'day') {
        targetYaw = -0.24;
      } else if (focusSide === 'night') {
        targetYaw = 0.24;
      } else {
        targetYaw = 0;
      }
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetYaw,
        dt * 5.2,
      );
    }

    // Smoothly fade user-facing gaze out while walking so Om looks naturally ahead
    // in his walking direction, and smoothly re-engage eye contact once standing.
    const isWalking = isDragging || activeClipRef.current === 'Walk_RT';
    gazeWeightRef.current = THREE.MathUtils.lerp(
      gazeWeightRef.current,
      isWalking ? 0 : 1,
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

      // Blend ~82% toward monitor-center eye contact when standing, 0% when walking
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
        onClick={(e) => {
          e.stopPropagation();
          onAvatarClick?.();
        }}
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
  return (
    <AvatarErrorBoundary>
      <div className="relative h-full w-full">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.0, 3.32], fov: 36, near: 0.1, far: 25 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          style={{ background: 'transparent' }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.91, 0);
          }}
        >
          <Suspense fallback={null}>
            <AvatarRig {...props} />
          </Suspense>
        </Canvas>
      </div>
    </AvatarErrorBoundary>
  );
}
