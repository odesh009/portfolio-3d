'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface WeatherMastProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function WeatherMast({ position, rotation }: WeatherMastProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Heavy tripod / base plate
      {
        geometry: new THREE.CylinderGeometry(0.14, 0.16, 0.024, 14),
        color: PROP_TOKENS.chassis,
        position: [0, 0.012, 0],
      },
      // Vertical steel mast (1.85m)
      {
        geometry: new THREE.CylinderGeometry(0.02, 0.026, 1.85, 12),
        color: PROP_TOKENS.metal,
        position: [0, 0.93, 0],
      },
      // Rain gauge bucket on side bracket
      {
        geometry: new THREE.CylinderGeometry(0.055, 0.052, 0.14, 14),
        color: PROP_TOKENS.paper,
        position: [-0.14, 1.25, 0],
      },
      {
        geometry: rbox(0.16, 0.02, 0.024, 0.003),
        color: PROP_TOKENS.chassisLight,
        position: [-0.07, 1.20, 0],
      },
      // Tilted solar panel
      {
        geometry: rbox(0.24, 0.014, 0.18, 0.003),
        color: PROP_TOKENS.blue,
        position: [0.12, 1.48, 0.04],
        rotation: [0.48, 0, -0.2],
      },
      // Crossbar & 3-cup anemometer at top
      {
        geometry: rbox(0.32, 0.02, 0.02, 0.003),
        color: PROP_TOKENS.chassisLight,
        position: [0, 1.84, 0],
      },
      {
        geometry: new THREE.SphereGeometry(0.022, 8, 8),
        color: PROP_TOKENS.copper,
        position: [-0.16, 1.87, 0],
      },
      {
        geometry: new THREE.SphereGeometry(0.022, 8, 8),
        color: PROP_TOKENS.copper,
        position: [0.16, 1.87, 0],
      },
      {
        geometry: new THREE.SphereGeometry(0.022, 8, 8),
        color: PROP_TOKENS.copper,
        position: [0, 1.87, 0.15],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.42} metalness={0.48} />;
}
