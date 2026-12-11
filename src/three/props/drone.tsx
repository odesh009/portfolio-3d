'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface DroneProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function Drone({ position, rotation }: DroneProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Central fuselage + battery pack
      {
        geometry: rbox(0.16, 0.06, 0.22, 0.014),
        color: PROP_TOKENS.chassisLight,
        position: [0, 0.10, 0],
      },
      // Copper multispectral top sensor module
      {
        geometry: rbox(0.09, 0.022, 0.10, 0.006),
        color: PROP_TOKENS.copper,
        position: [0, 0.138, 0.01],
      },
      // Gimbal camera underneath
      {
        geometry: new THREE.CylinderGeometry(0.028, 0.028, 0.036, 12),
        color: PROP_TOKENS.ground,
        position: [0, 0.055, 0.06],
      },
      // Landing skids
      {
        geometry: rbox(0.014, 0.014, 0.22, 0.003),
        color: PROP_TOKENS.metal,
        position: [-0.09, 0.007, 0],
      },
      {
        geometry: rbox(0.014, 0.014, 0.22, 0.003),
        color: PROP_TOKENS.metal,
        position: [0.09, 0.007, 0],
      },
      {
        geometry: rbox(0.012, 0.09, 0.016, 0.003),
        color: PROP_TOKENS.metal,
        position: [-0.085, 0.05, 0],
        rotation: [0, 0, -0.15],
      },
      {
        geometry: rbox(0.012, 0.09, 0.016, 0.003),
        color: PROP_TOKENS.metal,
        position: [0.085, 0.05, 0],
        rotation: [0, 0, 0.15],
      },
    ];

    // 4 rotor arms + motors + rotor discs
    const arms: Array<[number, number, number]> = [
      [-1, -1, 0.78],
      [1, -1, -0.78],
      [-1, 1, -0.78],
      [1, 1, 0.78],
    ];
    for (const [sx, sz, rotY] of arms) {
      out.push(
        {
          geometry: rbox(0.022, 0.016, 0.22, 0.004),
          color: PROP_TOKENS.chassis,
          position: [sx * 0.12, 0.105, sz * 0.12],
          rotation: [0, rotY, 0],
        },
        {
          geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.028, 10),
          color: PROP_TOKENS.copper,
          position: [sx * 0.19, 0.118, sz * 0.19],
        },
        {
          geometry: new THREE.CylinderGeometry(0.095, 0.095, 0.005, 16),
          color: PROP_TOKENS.green,
          position: [sx * 0.19, 0.136, sz * 0.19],
        }
      );
    }

    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.4} metalness={0.35} />;
}
