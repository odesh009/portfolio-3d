'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface HeadphonesProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function Headphones({ position, rotation }: HeadphonesProps) {
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Desk stand base + vertical post
      {
        geometry: new THREE.CylinderGeometry(0.055, 0.06, 0.014, 16),
        color: PROP_TOKENS.chassis,
        position: [0, 0.007, 0],
      },
      {
        geometry: new THREE.CylinderGeometry(0.009, 0.009, 0.24, 10),
        color: PROP_TOKENS.metal,
        position: [0, 0.125, -0.02],
      },
      // Headband arc
      {
        geometry: new THREE.TorusGeometry(0.088, 0.011, 8, 20, Math.PI),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.17, 0.01],
      },
      // Left & right ear cups
      {
        geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.032, 16),
        color: PROP_TOKENS.surface,
        position: [-0.084, 0.12, 0.01],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.032, 16),
        color: PROP_TOKENS.surface,
        position: [0.084, 0.12, 0.01],
        rotation: [0, 0, Math.PI / 2],
      },
      // Copper trim rings
      {
        geometry: rbox(0.012, 0.055, 0.055, 0.004),
        color: PROP_TOKENS.copper,
        position: [-0.098, 0.12, 0.01],
      },
      {
        geometry: rbox(0.012, 0.055, 0.055, 0.004),
        color: PROP_TOKENS.copper,
        position: [0.098, 0.12, 0.01],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.45} metalness={0.28} />;
}
