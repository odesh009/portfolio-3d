'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface RackProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  height?: number;
  variant?: 'server' | 'mcp';
  reducedMotion?: boolean;
}

const LED_PALETTE = [PROP_TOKENS.green, PROP_TOKENS.blue, PROP_TOKENS.copper, PROP_TOKENS.green];

export function Rack({
  position,
  rotation,
  height = 1.8,
  variant = 'server',
  reducedMotion = false,
}: RackProps) {
  const ledMeshRef = useRef<THREE.InstancedMesh>(null);
  const shelfCount = variant === 'server' ? 7 : 5;
  const ledCount = shelfCount * 3;
  const width = variant === 'server' ? 0.68 : 0.56;
  const depth = variant === 'server' ? 0.72 : 0.58;

  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Outer cabinet frame
      {
        geometry: rbox(width, height, depth, 0.012),
        color: PROP_TOKENS.surface,
        position: [0, height * 0.5, 0],
      },
      // Left & right vertical rails
      {
        geometry: rbox(0.032, height - 0.06, 0.03, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [-width * 0.44, height * 0.5, depth * 0.49],
      },
      {
        geometry: rbox(0.032, height - 0.06, 0.03, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [width * 0.44, height * 0.5, depth * 0.49],
      },
    ];

    const startY = 0.24;
    const stepY = (height - 0.36) / shelfCount;
    for (let i = 0; i < shelfCount; i++) {
      const y = startY + i * stepY;
      out.push({
        geometry: rbox(width * 0.82, stepY * 0.66, 0.035, 0.004),
        color: i % 3 === 1 ? PROP_TOKENS.chassisLight : PROP_TOKENS.chassis,
        position: [0, y, depth * 0.49],
      });
      // Rack handle ears
      out.push({
        geometry: rbox(0.018, stepY * 0.42, 0.024, 0.002),
        color: variant === 'mcp' && i % 2 === 0 ? PROP_TOKENS.copper : PROP_TOKENS.metal,
        position: [-width * 0.36, y, depth * 0.515],
      });
    }

    return out;
  }, [width, height, depth, shelfCount, variant]);

  const ledGeo = useMemo(() => new THREE.BoxGeometry(0.014, 0.014, 0.01), []);
  const scratchColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mesh = ledMeshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const startY = 0.24;
    const stepY = (height - 0.36) / shelfCount;
    let idx = 0;
    for (let i = 0; i < shelfCount; i++) {
      const y = startY + i * stepY;
      for (let j = 0; j < 3; j++) {
        dummy.position.set(width * 0.18 + j * 0.036, y, depth * 0.515);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        scratchColor.set(LED_PALETTE[(i + j) % LED_PALETTE.length]);
        mesh.setColorAt(idx, scratchColor);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [height, shelfCount, width, depth, scratchColor]);

  useFrame((state) => {
    if (reducedMotion) return;
    const mesh = ledMeshRef.current;
    if (!mesh || !mesh.instanceColor) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < ledCount; i++) {
      const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(t * 3.4 + i * 1.7));
      scratchColor.set(LED_PALETTE[i % LED_PALETTE.length]).multiplyScalar(pulse);
      mesh.setColorAt(i, scratchColor);
    }
    mesh.instanceColor.needsUpdate = true;
  });

  useEffect(() => () => ledGeo.dispose(), [ledGeo]);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.45} metalness={0.35} />
      <instancedMesh ref={ledMeshRef} args={[ledGeo, undefined, ledCount]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
