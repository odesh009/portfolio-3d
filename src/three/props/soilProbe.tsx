'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface SoilProbeProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getSoilProbeParts(): ColoredGeometryPart[] {
  return [
    // Dual stainless tines going into soil
    {
      geometry: new THREE.CylinderGeometry(0.005, 0.003, 0.14, 8),
      color: PROP_TOKENS.metal,
      position: [-0.014, 0.07, 0],
    },
    {
      geometry: new THREE.CylinderGeometry(0.005, 0.003, 0.14, 8),
      color: PROP_TOKENS.metal,
      position: [0.014, 0.07, 0],
    },
    // Copper moisture probe head
    {
      geometry: rbox(0.055, 0.045, 0.026, 0.005),
      color: PROP_TOKENS.copper,
      position: [0, 0.15, 0],
    },
    // Status indicator LED
    {
      geometry: rbox(0.014, 0.01, 0.01, 0.002),
      color: PROP_TOKENS.green,
      position: [0, 0.16, 0.014],
    },
  ];
}

export function SoilProbe({ position, rotation }: SoilProbeProps) {
  const parts = useMemo(() => getSoilProbeParts(), []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.4} metalness={0.45} />;
}
