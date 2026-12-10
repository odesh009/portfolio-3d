'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function SectionCamera() {
  const { metricsRef } = useScene();
  const lookAtTargetRef = useRef<THREE.Vector3 | null>(null);

  useFrame((state, delta) => {
    if (!lookAtTargetRef.current) {
      lookAtTargetRef.current = new THREE.Vector3(0.24, -0.06, 0);
    }

    const dt = Math.min(delta, 0.05);
    const heroProgress = metricsRef.current.heroProgress;
    const isDesktop = state.viewport.width > 5.4;

    // Push camera back gently once scroll passes ~15% of the hero section
    const pushT = smoothstep(0.15, 1.0, heroProgress);
    const targetX = isDesktop ? 0.16 : 0;
    const targetY = 0.26 + pushT * 0.18;
    const targetZ = 4.45 + pushT * 0.95;

    const cam = state.camera;
    const nextX = THREE.MathUtils.damp(cam.position.x, targetX, 5, dt);
    const nextY = THREE.MathUtils.damp(cam.position.y, targetY, 5, dt);
    const nextZ = THREE.MathUtils.damp(cam.position.z, targetZ, 5, dt);
    cam.position.set(nextX, nextY, nextZ);

    const target = lookAtTargetRef.current;
    target.x = THREE.MathUtils.damp(target.x, isDesktop ? 0.24 : 0, 5, dt);
    target.y = -0.06;
    target.z = 0;

    cam.lookAt(target);
  });

  return null;
}
