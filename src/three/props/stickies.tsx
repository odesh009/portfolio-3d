'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PROP_TOKENS } from './shared';

export interface StickiesProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

const STICKY_COLORS = [
  PROP_TOKENS.paper,
  PROP_TOKENS.copperBright,
  PROP_TOKENS.graphiteCool,
  PROP_TOKENS.green,
];

export function Stickies({ position, rotation }: StickiesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 9;
  const geo = useMemo(() => new THREE.BoxGeometry(0.068, 0.068, 0.004), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      dummy.position.set((col - 1) * 0.082, (1 - row) * 0.082, 0);
      dummy.rotation.set(0, 0, ((i % 5) - 2) * 0.045);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(STICKY_COLORS[i % STICKY_COLORS.length]);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <instancedMesh ref={meshRef} args={[geo, undefined, count]} position={position} rotation={rotation}>
      <meshStandardMaterial roughness={0.75} metalness={0.02} />
    </instancedMesh>
  );
}
