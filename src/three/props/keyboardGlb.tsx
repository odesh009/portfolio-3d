'use client';

import React, { Suspense, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { PropModel } from '@/three/models/PropModel';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface KeyboardGlbProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
}

export function getKeyboardProceduralParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(0.36, 0.022, 0.13, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0.011, 0],
    },
    {
      geometry: rbox(0.32, 0.012, 0.095, 0.003),
      color: PROP_TOKENS.paper,
      position: [0, 0.024, 0],
    },
    {
      geometry: rbox(0.032, 0.014, 0.022, 0.002),
      color: PROP_TOKENS.copper,
      position: [-0.14, 0.026, -0.032],
    },
  ];
}

function KeyboardProceduralFallback() {
  const parts = useMemo(() => getKeyboardProceduralParts(), []);
  return <MergedPartsMesh parts={parts} roughness={0.5} metalness={0.2} />;
}

export function KeyboardGlb({ position, rotation, size = 0.36 }: KeyboardGlbProps) {
  return (
    <group position={position} rotation={rotation}>
      <Suspense fallback={<KeyboardProceduralFallback />}>
        <PropModel name="keyboard" size={size} errorFallback={<KeyboardProceduralFallback />} />
      </Suspense>
    </group>
  );
}
