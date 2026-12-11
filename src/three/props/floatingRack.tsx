'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PROP_TOKENS, rbox } from './shared';

export interface FloatingRackProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  reducedMotion?: boolean;
}

const TOWER_OFFSETS: Array<{ x: number; y: number; z: number; h: number; color: string }> = [
  { x: -0.52, y: 0.92, z: -0.22, h: 0.85, color: '#2B3646' },
  { x: 0.0, y: 1.08, z: -0.35, h: 1.05, color: '#39475B' },
  { x: 0.54, y: 0.86, z: -0.15, h: 0.78, color: '#2B3646' },
  { x: -0.25, y: 0.72, z: 0.25, h: 0.64, color: '#303C4C' },
  { x: 0.30, y: 0.76, z: 0.28, h: 0.68, color: '#303C4C' },
];

export function FloatingRack({ position, rotation, reducedMotion = false }: FloatingRackProps) {
  const towersRef = useRef<THREE.InstancedMesh>(null);
  const ringsRef = useRef<THREE.InstancedMesh>(null);
  const count = TOWER_OFFSETS.length;

  const towerGeo = useMemo(() => rbox(0.28, 1.0, 0.28, 0.012), []);
  const ringGeo = useMemo(() => rbox(0.31, 0.028, 0.31, 0.006), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const tMesh = towersRef.current;
    const rMesh = ringsRef.current;
    if (!tMesh || !rMesh) return;
    const color = new THREE.Color();

    TOWER_OFFSETS.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, t.h, 1);
      dummy.updateMatrix();
      tMesh.setMatrixAt(i, dummy.matrix);
      color.set(t.color);
      tMesh.setColorAt(i, color);

      dummy.position.set(t.x, t.y - t.h * 0.32, t.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rMesh.setMatrixAt(i, dummy.matrix);
      color.set(i % 2 === 0 ? PROP_TOKENS.teal : PROP_TOKENS.copper);
      rMesh.setColorAt(i, color);
    });

    tMesh.instanceMatrix.needsUpdate = true;
    if (tMesh.instanceColor) tMesh.instanceColor.needsUpdate = true;
    rMesh.instanceMatrix.needsUpdate = true;
    if (rMesh.instanceColor) rMesh.instanceColor.needsUpdate = true;
  }, [dummy]);

  useFrame((state) => {
    if (reducedMotion) return;
    const tMesh = towersRef.current;
    const rMesh = ringsRef.current;
    if (!tMesh || !rMesh) return;
    const elapsed = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const cfg = TOWER_OFFSETS[i];
      const bob = Math.sin(elapsed * 1.15 + i * 1.3) * 0.045;
      dummy.position.set(cfg.x, cfg.y + bob, cfg.z);
      dummy.rotation.set(0, Math.sin(elapsed * 0.35 + i) * 0.05, 0);
      dummy.scale.set(1, cfg.h, 1);
      dummy.updateMatrix();
      tMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cfg.x, cfg.y + bob - cfg.h * 0.32, cfg.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rMesh.setMatrixAt(i, dummy.matrix);
    }
    tMesh.instanceMatrix.needsUpdate = true;
    rMesh.instanceMatrix.needsUpdate = true;
  });

  useEffect(
    () => () => {
      towerGeo.dispose();
      ringGeo.dispose();
    },
    [towerGeo, ringGeo]
  );

  return (
    <group position={position} rotation={rotation}>
      <instancedMesh ref={towersRef} args={[towerGeo, undefined, count]}>
        <meshStandardMaterial roughness={0.38} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={ringsRef} args={[ringGeo, undefined, count]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
