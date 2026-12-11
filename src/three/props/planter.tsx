'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface PlanterProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function Planter({ position, rotation }: PlanterProps) {
  // 1.2m long raised rooftop planter bed + copper drip irrigation water line
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Raised planter legs
      { geometry: rbox(0.06, 0.42, 0.06, 0.006), color: PROP_TOKENS.chassis, position: [-0.54, 0.21, -0.28] },
      { geometry: rbox(0.06, 0.42, 0.06, 0.006), color: PROP_TOKENS.chassis, position: [0.54, 0.21, -0.28] },
      { geometry: rbox(0.06, 0.42, 0.06, 0.006), color: PROP_TOKENS.chassis, position: [-0.54, 0.21, 0.28] },
      { geometry: rbox(0.06, 0.42, 0.06, 0.006), color: PROP_TOKENS.chassis, position: [0.54, 0.21, 0.28] },
      // Timber & galvanized bed box (1.2m long)
      {
        geometry: rbox(1.2, 0.30, 0.66, 0.01),
        color: PROP_TOKENS.woodDark,
        position: [0, 0.49, 0],
      },
      // Top rim cap
      {
        geometry: rbox(1.24, 0.028, 0.70, 0.006),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.64, 0],
      },
      // Rich dark soil bed
      {
        geometry: rbox(1.12, 0.06, 0.58, 0.006),
        color: PROP_TOKENS.soil,
        position: [0, 0.62, 0],
      },
      // Copper drip irrigation water line & valve running along the bed
      {
        geometry: new THREE.CylinderGeometry(0.012, 0.012, 1.08, 10),
        color: PROP_TOKENS.copper,
        position: [0, 0.665, -0.14],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.46, 10),
        color: PROP_TOKENS.copper,
        position: [-0.52, 0.44, -0.24],
      },
      {
        geometry: rbox(0.04, 0.04, 0.04, 0.004),
        color: PROP_TOKENS.green,
        position: [-0.52, 0.665, -0.14],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.72} metalness={0.14} />;
}
