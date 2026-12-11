'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';
import {
  assertStudioKeyframeFraming,
  CAMERA_KEYFRAMES,
  EvaluatedCameraState,
  evaluateCameraKeyframe,
  STUDIO_DESK_BOUNDS,
} from './cameraKeyframes';

const HERO_KF = CAMERA_KEYFRAMES[0];

export function SectionCamera() {
  const { tier, metricsRef } = useScene();
  const isStill = tier === 'still';
  const { camera, size } = useThree();
  const lookAtTargetRef = useRef<THREE.Vector3>(
    new THREE.Vector3(...HERO_KF.target)
  );
  const loggedFramingRef = useRef(false);
  const evalRef = useRef<EvaluatedCameraState>({
    posX: HERO_KF.position[0],
    posY: HERO_KF.position[1],
    posZ: HERO_KF.position[2],
    targetX: HERO_KF.target[0],
    targetY: HERO_KF.target[1],
    targetZ: HERO_KF.target[2],
    exposure: HERO_KF.exposure,
  });

  useEffect(() => {
    if (isStill) {
      camera.position.set(...HERO_KF.position);
      lookAtTargetRef.current.set(...HERO_KF.target);
      camera.lookAt(lookAtTargetRef.current);
      camera.updateMatrixWorld();
      return;
    }

    const isMobile = size.width < 768;
    evaluateCameraKeyframe(metricsRef.current, isMobile, evalRef.current);
    camera.position.set(evalRef.current.posX, evalRef.current.posY, evalRef.current.posZ);
    lookAtTargetRef.current.set(
      evalRef.current.targetX,
      evalRef.current.targetY,
      evalRef.current.targetZ
    );
    camera.lookAt(lookAtTargetRef.current);
    camera.updateMatrixWorld();

    if (process.env.NODE_ENV === 'development' && !loggedFramingRef.current && size.width > 0) {
      loggedFramingRef.current = true;
      assertStudioKeyframeFraming(size.width, size.height);
    }
  }, [camera, isStill, metricsRef, size.width, size.height]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const timerId = window.setTimeout(() => {
      camera.updateMatrixWorld();
      const { min, max } = STUDIO_DESK_BOUNDS;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const x of [min[0], max[0]]) {
        for (const y of [min[1], max[1]]) {
          for (const z of [min[2], max[2]]) {
            const pt = new THREE.Vector3(x, y, z).project(camera);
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
      const target = lookAtTargetRef.current;

      console.info(
        '[StudioFraming] 3s live',
        JSON.stringify({
          cameraPosition: [
            Number(camera.position.x.toFixed(3)),
            Number(camera.position.y.toFixed(3)),
            Number(camera.position.z.toFixed(3)),
          ],
          lookAtTarget: [
            Number(target.x.toFixed(3)),
            Number(target.y.toFixed(3)),
            Number(target.z.toFixed(3)),
          ],
          deskRect: {
            leftPct,
            rightPct,
            topPct,
            botPct,
            widthPct: Number((rightPct - leftPct).toFixed(1)),
            heightPct: Number((botPct - topPct).toFixed(1)),
            inFrame: rightPct > 0 && leftPct < 100 && botPct > 0 && topPct < 100,
          },
        })
      );
    }, 3000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [camera]);

  useFrame((state, delta) => {
    if (isStill) return;
    const dt = Math.min(delta, 0.35);
    const isMobile = size.width < 768;
    const desired = evalRef.current;
    evaluateCameraKeyframe(metricsRef.current, isMobile, desired);

    const cam = state.camera;
    const dampLambda = 6.5;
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
