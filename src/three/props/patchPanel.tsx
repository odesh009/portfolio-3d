'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface PatchPanelProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function PatchPanel({ position, rotation }: PatchPanelProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Angled desktop 19" frame stand
      {
        geometry: rbox(0.52, 0.16, 0.08, 0.006),
        color: PROP_TOKENS.chassis,
        position: [0, 0.08, 0],
        rotation: [-0.14, 0, 0],
      },
      // Side brackets
      {
        geometry: rbox(0.02, 0.18, 0.14, 0.004),
        color: PROP_TOKENS.graphite,
        position: [-0.26, 0.09, 0.02],
      },
      {
        geometry: rbox(0.02, 0.18, 0.14, 0.004),
        color: PROP_TOKENS.graphite,
        position: [0.26, 0.09, 0.02],
      },
    ];

    // 16 RJ45 port jacks across 2 rows
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 8; col++) {
        const px = -0.20 + col * 0.056;
        const py = 0.058 + row * 0.048;
        out.push({
          geometry: rbox(0.032, 0.026, 0.016, 0.002),
          color: (row + col) % 3 === 0 ? PROP_TOKENS.copper : PROP_TOKENS.ground,
          position: [px, py, 0.042],
        });
      }
    }

    // Two looped patch cables plugged in
    out.push(
      {
        geometry: new THREE.TorusGeometry(0.065, 0.007, 8, 18, Math.PI),
        color: PROP_TOKENS.copper,
        position: [-0.08, 0.075, 0.075],
        rotation: [Math.PI * 0.55, 0, 0],
      },
      {
        geometry: new THREE.TorusGeometry(0.075, 0.007, 8, 18, Math.PI),
        color: PROP_TOKENS.blue,
        position: [0.09, 0.095, 0.075],
        rotation: [Math.PI * 0.6, 0.2, 0],
      }
    );

    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.45} metalness={0.32} />;
}
