'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CableBinProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CableBin({ position, rotation }: CableBinProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Crate walls & bottom
      {
        geometry: rbox(0.42, 0.02, 0.32, 0.004),
        color: PROP_TOKENS.chassis,
        position: [0, 0.01, 0],
      },
      {
        geometry: rbox(0.42, 0.24, 0.02, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.13, -0.15],
      },
      {
        geometry: rbox(0.42, 0.24, 0.02, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.13, 0.15],
      },
      {
        geometry: rbox(0.02, 0.24, 0.30, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [-0.20, 0.13, 0],
      },
      {
        geometry: rbox(0.02, 0.24, 0.30, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [0.20, 0.13, 0],
      },
    ];

    // Coiled cables overflowing inside the bin
    const coils: Array<{ pos: [number, number, number]; rot: [number, number, number]; color: string }> = [
      { pos: [-0.09, 0.14, -0.03], rot: [0.45, 0.2, 0.2], color: PROP_TOKENS.copper },
      { pos: [0.06, 0.16, 0.02], rot: [0.6, -0.3, 0.4], color: PROP_TOKENS.graphiteCool },
      { pos: [-0.02, 0.20, 0.04], rot: [0.85, 0.1, -0.2], color: PROP_TOKENS.blue },
      { pos: [0.11, 0.22, -0.04], rot: [0.3, 0.5, 0.6], color: PROP_TOKENS.copperBright },
    ];
    for (const c of coils) {
      out.push({
        geometry: new THREE.TorusGeometry(0.085, 0.012, 8, 18),
        color: c.color,
        position: c.pos,
        rotation: c.rot,
      });
    }

    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.55} metalness={0.18} />;
}
