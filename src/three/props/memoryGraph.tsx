'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface MemoryGraphProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

const NODES: Array<{ pos: [number, number, number]; r: number; color: string }> = [
  { pos: [0, 0.18, 0], r: 0.036, color: PROP_TOKENS.copperBright },
  { pos: [-0.14, 0.25, 0.05], r: 0.026, color: PROP_TOKENS.green },
  { pos: [0.13, 0.27, -0.04], r: 0.026, color: PROP_TOKENS.green },
  { pos: [-0.09, 0.11, -0.09], r: 0.022, color: PROP_TOKENS.graphiteCool },
  { pos: [0.11, 0.12, 0.09], r: 0.022, color: PROP_TOKENS.copper },
  { pos: [0.02, 0.34, 0.04], r: 0.024, color: PROP_TOKENS.paper },
];

export function MemoryGraph({ position, rotation }: MemoryGraphProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Dark plinth base
      {
        geometry: rbox(0.36, 0.024, 0.26, 0.006),
        color: PROP_TOKENS.surface2,
        position: [0, 0.012, 0],
      },
    ];

    for (const n of NODES) {
      out.push({
        geometry: new THREE.SphereGeometry(n.r, 12, 12),
        color: n.color,
        position: n.pos,
      });
    }

    // Edges from center node (index 0) to every satellite
    const center = new THREE.Vector3(...NODES[0].pos);
    for (let i = 1; i < NODES.length; i++) {
      const target = new THREE.Vector3(...NODES[i].pos);
      const mid = center.clone().add(target).multiplyScalar(0.5);
      const dir = target.clone().sub(center);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.normalize()
      );
      const euler = new THREE.Euler().setFromQuaternion(quat);
      out.push({
        geometry: new THREE.CylinderGeometry(0.005, 0.005, len, 6),
        color: i <= 2 ? PROP_TOKENS.green : PROP_TOKENS.copper,
        position: [mid.x, mid.y, mid.z],
        rotation: [euler.x, euler.y, euler.z],
      });
    }

    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.32} metalness={0.3} />;
}
