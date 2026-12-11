'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface GeometryBoxProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function GeometryBox({ position, rotation }: GeometryBoxProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Tin box base
      {
        geometry: rbox(0.18, 0.022, 0.095, 0.004),
        color: PROP_TOKENS.graphiteCool,
        position: [0, 0.011, 0],
      },
      // Slightly ajar lid
      {
        geometry: rbox(0.184, 0.008, 0.098, 0.003),
        color: PROP_TOKENS.copper,
        position: [-0.01, 0.026, -0.02],
        rotation: [0, 0.14, 0],
      },
      // Set square resting beside box
      {
        geometry: rbox(0.11, 0.004, 0.018, 0.001),
        color: PROP_TOKENS.paper,
        position: [0.02, 0.003, 0.08],
      },
      {
        geometry: rbox(0.018, 0.004, 0.11, 0.001),
        color: PROP_TOKENS.paper,
        position: [-0.026, 0.003, 0.125],
      },
      // Brass compass legs
      {
        geometry: new THREE.CylinderGeometry(0.003, 0.002, 0.12, 8),
        color: PROP_TOKENS.brass,
        position: [0.09, 0.006, 0.07],
        rotation: [Math.PI / 2, 0, 0.24],
      },
      {
        geometry: new THREE.CylinderGeometry(0.003, 0.002, 0.12, 8),
        color: PROP_TOKENS.brass,
        position: [0.105, 0.006, 0.07],
        rotation: [Math.PI / 2, 0, -0.14],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.35} metalness={0.55} />;
}
