'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart, mergeColoredParts } from '@/three/Studio/geometryHelpers';
import { PROP_TOKENS, rbox } from './shared';

export interface BusLineProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function BusLine({ position, rotation }: BusLineProps) {
  // Luminous integration bus lines & data flow ribbons connecting cloud towers
  const geo = useMemo(() => {
    const parts: ColoredGeometryPart[] = [
      // Main horizontal copper & teal bus spine
      {
        geometry: rbox(1.55, 0.022, 0.036, 0.004),
        color: PROP_TOKENS.copper,
        position: [0, 0.56, 0],
      },
      {
        geometry: rbox(1.35, 0.018, 0.028, 0.004),
        color: PROP_TOKENS.teal,
        position: [0, 0.78, -0.18],
      },
      // Vertical risers to floating towers
      {
        geometry: rbox(0.02, 0.36, 0.02, 0.003),
        color: PROP_TOKENS.teal,
        position: [-0.52, 0.74, -0.22],
      },
      {
        geometry: rbox(0.02, 0.44, 0.02, 0.003),
        color: PROP_TOKENS.copperBright,
        position: [0.0, 0.78, -0.35],
      },
      {
        geometry: rbox(0.02, 0.34, 0.02, 0.003),
        color: PROP_TOKENS.teal,
        position: [0.54, 0.72, -0.15],
      },
      // Sweeping data flow ribbon arc
      {
        geometry: new THREE.TorusGeometry(0.62, 0.012, 8, 28, Math.PI * 0.85),
        color: PROP_TOKENS.copperBright,
        position: [0, 0.42, -0.08],
        rotation: [0.3, 0, 0.25],
      },
      {
        geometry: new THREE.TorusGeometry(0.48, 0.01, 8, 24, Math.PI * 0.75),
        color: PROP_TOKENS.teal,
        position: [0.05, 0.62, 0.08],
        rotation: [-0.25, 0.2, 0.4],
      },
    ];
    return mergeColoredParts(parts);
  }, []);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} position={position} rotation={rotation}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </mesh>
  );
}
