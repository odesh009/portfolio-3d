'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CableTrayProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  length?: number;
}

export function getCableTrayParts(length = 2.6): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [
    // Two side rails
    {
      geometry: rbox(length, 0.04, 0.022, 0.003),
      color: PROP_TOKENS.metal,
      position: [0, 0, -0.14],
    },
    {
      geometry: rbox(length, 0.04, 0.022, 0.003),
      color: PROP_TOKENS.metal,
      position: [0, 0, 0.14],
    },
    // Cable bundles running inside tray
    {
      geometry: new THREE.CylinderGeometry(0.022, 0.022, length * 0.96, 10),
      color: PROP_TOKENS.copper,
      position: [0, 0.01, -0.05],
      rotation: [0, 0, Math.PI / 2],
    },
    {
      geometry: new THREE.CylinderGeometry(0.024, 0.024, length * 0.96, 10),
      color: PROP_TOKENS.blue,
      position: [0, 0.01, 0.04],
      rotation: [0, 0, Math.PI / 2],
    },
  ];

  const rungs = Math.max(4, Math.floor(length / 0.3));
  for (let i = 0; i <= rungs; i++) {
    const x = -length * 0.48 + (i / rungs) * (length * 0.96);
    out.push({
      geometry: rbox(0.018, 0.016, 0.28, 0.002),
      color: PROP_TOKENS.graphite,
      position: [x, -0.012, 0],
    });
  }

  return out;
}

export function CableTray({ position, rotation, length = 2.6 }: CableTrayProps) {
  const parts = useMemo(() => getCableTrayParts(length), [length]);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.4} metalness={0.55} />;
}
