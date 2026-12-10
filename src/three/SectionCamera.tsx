'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import { EvaluatedCameraState, evaluateCameraKeyframe } from './cameraKeyframes';

export function SectionCamera() {
  const { metricsRef } = useScene();
  const { size } = useThree();
  const lookAtTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, -0.02, 0));
  const evalRef = useRef<EvaluatedCameraState>({
    posX: 0,
    posY: 0.72,
    posZ: 4.65,
    targetX: 0,
    targetY: -0.02,
    targetZ: 0,
    objectYaw: 0.36,
    objectScale: 1,
    exposure: 1.02,
    signalFocus: 0,
    systemsFocus: 0,
  });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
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
