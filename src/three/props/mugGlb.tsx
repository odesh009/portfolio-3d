'use client';

import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { PropModel } from '@/three/models/PropModel';
import { MergedPartsMesh, PROP_TOKENS } from './shared';

export interface MugGlbProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
  useGlb?: boolean;
}

export function getMugProceduralParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: new THREE.CylinderGeometry(0.044, 0.04, 0.096, 16),
      color: PROP_TOKENS.paper,
      position: [0, 0.048, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.038, 0.038, 0.01, 16),
      color: PROP_TOKENS.woodDark,
      position: [0, 0.09, 0],
    },
    {
      geometry: new THREE.TorusGeometry(0.026, 0.007, 8, 14, Math.PI),
      color: PROP_TOKENS.copper,
      position: [0.042, 0.05, 0],
      rotation: [0, 0, -Math.PI / 2],
    },
  ];
}

function MugProceduralFallback() {
  const parts = useMemo(() => getMugProceduralParts(), []);
  return <MergedPartsMesh parts={parts} roughness={0.42} metalness={0.08} />;
}

export function MugGlb({ position, rotation, size = 0.11, useGlb = true }: MugGlbProps) {
  if (!useGlb) {
    return (
      <group position={position} rotation={rotation}>
        <MugProceduralFallback />
      </group>
    );
  }
  return (
    <group position={position} rotation={rotation}>
      <Suspense fallback={<MugProceduralFallback />}>
        <PropModel name="mug" size={size} errorFallback={<MugProceduralFallback />} />
      </Suspense>
    </group>
  );
}
