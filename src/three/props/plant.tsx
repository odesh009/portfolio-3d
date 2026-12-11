'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface PlantProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

export function Plant({ position, rotation, scale = 1 }: PlantProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Terracotta / copper-clay pot
      {
        geometry: new THREE.CylinderGeometry(0.072, 0.054, 0.11, 14),
        color: PROP_TOKENS.copperDark,
        position: [0, 0.055, 0],
      },
      // Soil top
      {
        geometry: new THREE.CylinderGeometry(0.066, 0.066, 0.014, 14),
        color: PROP_TOKENS.soil,
        position: [0, 0.106, 0],
      },
    ];
    // 7 radiating botanical leaves
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const tilt = 0.45 + (i % 2) * 0.25;
      out.push({
        geometry: rbox(0.036, 0.12, 0.008, 0.004),
        color: i % 2 === 0 ? PROP_TOKENS.greenDark : PROP_TOKENS.green,
        position: [Math.cos(a) * 0.036, 0.15 + (i % 2) * 0.02, Math.sin(a) * 0.036],
        rotation: [Math.sin(a) * tilt, -a, Math.cos(a) * -tilt],
      });
    }
    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} scale={scale} roughness={0.62} metalness={0.05} />;
}
