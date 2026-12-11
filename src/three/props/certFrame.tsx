'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CertFrameProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CertFrame({ position, rotation }: CertFrameProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [];
    // Three framed architecture certificates side by side
    for (let i = 0; i < 3; i++) {
      const y = (i - 1) * 0.34;
      out.push(
        {
          geometry: rbox(0.36, 0.27, 0.022, 0.004),
          color: PROP_TOKENS.chassisLight,
          position: [0, y, 0],
        },
        {
          geometry: rbox(0.31, 0.22, 0.008, 0.002),
          color: PROP_TOKENS.paper,
          position: [0, y, 0.011],
        },
        {
          geometry: rbox(0.18, 0.014, 0.004, 0.001),
          color: PROP_TOKENS.ground,
          position: [-0.03, y + 0.04, 0.016],
        },
        {
          geometry: rbox(0.22, 0.01, 0.004, 0.001),
          color: PROP_TOKENS.graphite,
          position: [-0.01, y, 0.016],
        },
        {
          geometry: new THREE.CylinderGeometry(0.024, 0.024, 0.006, 14),
          color: i === 1 ? PROP_TOKENS.teal : PROP_TOKENS.copper,
          position: [0.095, y - 0.055, 0.016],
          rotation: [Math.PI / 2, 0, 0],
        }
      );
    }
    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.45} metalness={0.25} />;
}
