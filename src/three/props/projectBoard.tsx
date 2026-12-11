'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface ProjectBoardProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function ProjectBoard({ position, rotation }: ProjectBoardProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // PCB / breadboard base
      {
        geometry: rbox(0.24, 0.014, 0.17, 0.003),
        color: PROP_TOKENS.paper,
        position: [0, 0.007, 0],
      },
      // Green perfboard module
      {
        geometry: rbox(0.10, 0.008, 0.08, 0.002),
        color: PROP_TOKENS.greenDark,
        position: [-0.055, 0.018, -0.02],
      },
      // DIP IC chip
      {
        geometry: rbox(0.048, 0.012, 0.024, 0.002),
        color: PROP_TOKENS.ground,
        position: [0.03, 0.02, 0],
      },
      // Status LEDs
      {
        geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.016, 8),
        color: PROP_TOKENS.green,
        position: [0.08, 0.022, 0.03],
      },
      {
        geometry: new THREE.CylinderGeometry(0.006, 0.006, 0.016, 8),
        color: PROP_TOKENS.copper,
        position: [0.06, 0.022, 0.03],
      },
      // Jumper wire arcs
      {
        geometry: new THREE.TorusGeometry(0.028, 0.003, 6, 12, Math.PI),
        color: PROP_TOKENS.copper,
        position: [-0.01, 0.016, 0.01],
      },
      {
        geometry: new THREE.TorusGeometry(0.034, 0.003, 6, 12, Math.PI),
        color: PROP_TOKENS.blue,
        position: [0.01, 0.016, -0.02],
        rotation: [0, 0.4, 0],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.45} metalness={0.2} />;
}
