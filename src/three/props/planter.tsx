'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface PlanterProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getPlanterParts(): ColoredGeometryPart[] {
  return [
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
    // Copper drip irrigation water line & valve running along the bed + riser pipe
    {
      geometry: new THREE.CylinderGeometry(0.014, 0.014, 1.08, 10),
      color: PROP_TOKENS.copperBright,
      position: [0, 0.668, -0.14],
      rotation: [0, 0, Math.PI / 2],
    },
    {
      geometry: new THREE.CylinderGeometry(0.014, 0.014, 0.66, 10),
      color: PROP_TOKENS.copper,
      position: [-0.52, 0.34, -0.24],
    },
    {
      geometry: rbox(0.045, 0.045, 0.045, 0.004),
      color: PROP_TOKENS.green,
      position: [-0.52, 0.67, -0.14],
    },
  ];
}

export function Planter({ position, rotation }: PlanterProps) {
  // 1.2m long raised rooftop planter bed + copper drip irrigation water line
  const parts = useMemo(() => getPlanterParts(), []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.72} metalness={0.14} />;
}
