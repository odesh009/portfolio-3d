'use client';

import { useEffect, useRef } from 'react';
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
  const { camera, size } = useThree();
  const lookAtTargetRef = useRef<THREE.Vector3>(
    new THREE.Vector3(...HERO_KF.target)
  );
  const loggedHeroRef = useRef(false);
  const evalRef = useRef<EvaluatedCameraState>({
    posX: HERO_KF.position[0],
    posY: HERO_KF.position[1],
    posZ: HERO_KF.position[2],
    targetX: HERO_KF.target[0],
    targetY: HERO_KF.target[1],
    targetZ: HERO_KF.target[2],
    objectX: HERO_KF.objectX,
    objectY: HERO_KF.objectY,
    objectYaw: HERO_KF.objectYaw,
    objectScale: HERO_KF.objectScale,
    exposure: HERO_KF.exposure,
    signalFocus: 0,
    systemsFocus: 0,
  });

  useEffect(() => {
    if (size.width >= 768 && metricsRef.current.heroProgress < 0.01) {
      camera.position.set(...HERO_KF.position);
      lookAtTargetRef.current.set(...HERO_KF.target);
      camera.lookAt(lookAtTargetRef.current);
      camera.updateMatrixWorld();
      loggedHeroRef.current = false;
    }
  }, [camera, metricsRef, size.width]);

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

    if (
      process.env.NODE_ENV === 'development' &&
      !loggedHeroRef.current &&
      !isMobile &&
      metricsRef.current.heroProgress < 0.01 &&
      Math.abs(cam.position.y - desired.posY) < 0.005 &&
      Math.abs(cam.position.z - desired.posZ) < 0.005
    ) {
      loggedHeroRef.current = true;
      const depressionDeg =
        (Math.atan2(cam.position.y - target.y, cam.position.z - target.z) * 180) /
        Math.PI;
      console.info(
        '[SeedFraming] Settled hero camera',
        JSON.stringify({
          camY: Number(cam.position.y.toFixed(3)),
          camZ: Number(cam.position.z.toFixed(3)),
          targetY: Number(target.y.toFixed(3)),
          targetZ: Number(target.z.toFixed(3)),
          depressionDeg: Number(depressionDeg.toFixed(2)),
        })
      );
    }

    state.gl.toneMappingExposure = THREE.MathUtils.damp(
      state.gl.toneMappingExposure,
      desired.exposure,
      5.0,
      dt
    );
  });

  return null;
}
