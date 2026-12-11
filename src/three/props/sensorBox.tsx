'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface SensorBoxProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function SensorBox({ position, rotation }: SensorBoxProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // IP65 weatherproof enclosure
      {
        geometry: rbox(0.18, 0.22, 0.09, 0.01),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.11, 0],
      },
      // Copper latch + gasket seam
      {
        geometry: rbox(0.19, 0.014, 0.094, 0.003),
        color: PROP_TOKENS.copper,
        position: [0, 0.11, 0],
      },
      // LoRa antenna
      {
        geometry: new THREE.CylinderGeometry(0.006, 0.009, 0.18, 8),
        color: PROP_TOKENS.ground,
        position: [0.06, 0.30, -0.02],
      },
      // Green telemetry LED
      {
        geometry: new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10),
        color: PROP_TOKENS.green,
        position: [-0.04, 0.16, 0.046],
        rotation: [Math.PI / 2, 0, 0],
      },
      // Small solar trickle panel on top
      {
        geometry: rbox(0.14, 0.01, 0.08, 0.002),
        color: PROP_TOKENS.blue,
        position: [-0.01, 0.226, 0],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.45} metalness={0.28} />;
}
