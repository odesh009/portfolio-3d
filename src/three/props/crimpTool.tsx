'use client';

import React, { useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CrimpToolProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getCrimpToolParts(): ColoredGeometryPart[] {
  return [
    // Left & right insulated handles
    {
      geometry: rbox(0.14, 0.016, 0.022, 0.006),
      color: PROP_TOKENS.copper,
      position: [-0.05, 0.01, -0.022],
      rotation: [0, -0.18, 0],
    },
    {
      geometry: rbox(0.14, 0.016, 0.022, 0.006),
      color: PROP_TOKENS.copper,
      position: [-0.05, 0.01, 0.022],
      rotation: [0, 0.18, 0],
    },
    // Steel crimping head with RJ45 die slot
    {
      geometry: rbox(0.075, 0.018, 0.044, 0.004),
      color: PROP_TOKENS.metal,
      position: [0.048, 0.011, 0],
    },
    {
      geometry: rbox(0.024, 0.022, 0.018, 0.002),
      color: PROP_TOKENS.ground,
      position: [0.054, 0.012, 0],
    },
  ];
}

export function CrimpTool({ position, rotation }: CrimpToolProps) {
  const parts = useMemo(() => getCrimpToolParts(), []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.42} metalness={0.4} />;
}
