'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS } from './shared';

export interface CableSpoolProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function CableSpool({ position, rotation }: CableSpoolProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Bottom flange
      {
        geometry: new THREE.CylinderGeometry(0.14, 0.14, 0.016, 20),
        color: PROP_TOKENS.woodDark,
        position: [0, 0.008, 0],
      },
      // Top flange
      {
        geometry: new THREE.CylinderGeometry(0.14, 0.14, 0.016, 20),
        color: PROP_TOKENS.woodDark,
        position: [0, 0.19, 0],
      },
      // Wound Cat5e cable core
      {
        geometry: new THREE.CylinderGeometry(0.112, 0.112, 0.165, 20),
        color: PROP_TOKENS.graphiteCool,
        position: [0, 0.10, 0],
      },
      // Copper coil bands for texture
      {
        geometry: new THREE.TorusGeometry(0.114, 0.008, 8, 20),
        color: PROP_TOKENS.copper,
        position: [0, 0.06, 0],
        rotation: [Math.PI / 2, 0, 0],
      },
      {
        geometry: new THREE.TorusGeometry(0.114, 0.008, 8, 20),
        color: PROP_TOKENS.copper,
        position: [0, 0.14, 0],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Center bore hub
      {
        geometry: new THREE.CylinderGeometry(0.036, 0.036, 0.21, 14),
        color: PROP_TOKENS.chassis,
        position: [0, 0.10, 0],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.62} metalness={0.14} />;
}
