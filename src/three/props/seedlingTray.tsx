'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface SeedlingTrayProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function SeedlingTray({ position, rotation }: SeedlingTrayProps) {
  const leafMeshRef = useRef<THREE.InstancedMesh>(null);
  const cols = 4;
  const rows = 2;
  const count = cols * rows;

  const trayParts = useMemo<ColoredGeometryPart[]>(
    () => [
      {
        geometry: rbox(0.46, 0.046, 0.24, 0.006),
        color: PROP_TOKENS.chassis,
        position: [0, 0.023, 0],
      },
      {
        geometry: rbox(0.42, 0.018, 0.20, 0.003),
        color: PROP_TOKENS.soil,
        position: [0, 0.042, 0],
      },
    ],
    []
  );

  const sproutGeo = useMemo(() => rbox(0.036, 0.055, 0.016, 0.004), []);

  useEffect(() => {
    const mesh = leafMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -0.15 + c * 0.10;
        const z = -0.05 + r * 0.10;
        dummy.position.set(x, 0.075, z);
        dummy.rotation.set(0.15 * (r === 0 ? -1 : 1), c * 0.5, (c % 2 === 0 ? 1 : -1) * 0.2);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        color.set(idx % 2 === 0 ? PROP_TOKENS.green : PROP_TOKENS.greenDark);
        mesh.setColorAt(idx, color);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cols, rows]);

  useEffect(() => () => sproutGeo.dispose(), [sproutGeo]);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={trayParts} roughness={0.65} metalness={0.1} />
      <instancedMesh ref={leafMeshRef} args={[sproutGeo, undefined, count]}>
        <meshStandardMaterial roughness={0.55} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}
