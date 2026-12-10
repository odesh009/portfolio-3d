'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import {
  CAMERA_KEYFRAMES,
  EvaluatedCameraState,
  evaluateCameraKeyframe,
} from './cameraKeyframes';

const HERO_KF = CAMERA_KEYFRAMES[0];

export function SectionCamera() {
  const { metricsRef } = useScene();
  const { size } = useThree();
  const lookAtTargetRef = useRef<THREE.Vector3>(
    new THREE.Vector3(...HERO_KF.target)
  );
  const evalRef = useRef<EvaluatedCameraState>({
    posX: HERO_KF.position[0],
    posY: HERO_KF.position[1],
    posZ: HERO_KF.position[2],
    targetX: HERO_KF.target[0],
    targetY: HERO_KF.target[1],
    targetZ: HERO_KF.target[2],
    objectYaw: HERO_KF.objectYaw,
    objectScale: HERO_KF.objectScale,
    exposure: HERO_KF.exposure,
    signalFocus: 0,
    systemsFocus: 0,
  });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.35);
    const isMobile = size.width < 768;
    const desired = evalRef.current;
    evaluateCameraKeyframe(metricsRef.current, isMobile, desired);

    const cam = state.camera;
    const dampLambda = 6.0;
    cam.position.set(
      THREE.MathUtils.damp(cam.position.x, desired.posX, dampLambda, dt),
      THREE.MathUtils.damp(cam.position.y, desired.posY, dampLambda, dt),
      THREE.MathUtils.damp(cam.position.z, desired.posZ, dampLambda, dt)
    );

    const target = lookAtTargetRef.current;
    target.set(
      THREE.MathUtils.damp(target.x, desired.targetX, dampLambda, dt),
      THREE.MathUtils.damp(target.y, desired.targetY, dampLambda, dt),
      THREE.MathUtils.damp(target.z, desired.targetZ, dampLambda, dt)
    );
    cam.lookAt(target);

    state.gl.toneMappingExposure = THREE.MathUtils.damp(
      state.gl.toneMappingExposure,
      desired.exposure,
      5.0,
      dt
    );
  });

  return null;
}
