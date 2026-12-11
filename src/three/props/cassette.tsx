'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CassetteProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function Cassette({ position, rotation }: CassetteProps) {
  // Open cassette player sacrificed for the motor inside + detached motor & spare tape
  const parts = useMemo<ColoredGeometryPart[]>(
    () => [
      // Player chassis
      {
        geometry: rbox(0.22, 0.046, 0.15, 0.008),
        color: PROP_TOKENS.chassis,
        position: [0, 0.023, 0],
      },
      // Open cassette lid tilted up
      {
        geometry: rbox(0.14, 0.012, 0.09, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [-0.02, 0.072, -0.025],
        rotation: [-0.62, 0, 0],
      },
      // Exposed copper DC motor inside bay
      {
        geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.036, 12),
        color: PROP_TOKENS.copper,
        position: [0.055, 0.048, 0.01],
        rotation: [0, 0, Math.PI / 2],
      },
      // Two tape spindle reels
      {
        geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10),
        color: PROP_TOKENS.paper,
        position: [-0.05, 0.046, 0.01],
      },
      {
        geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10),
        color: PROP_TOKENS.paper,
        position: [0.0, 0.046, 0.01],
      },
      // Play/Stop/Rewind piano keys
      {
        geometry: rbox(0.09, 0.012, 0.022, 0.002),
        color: PROP_TOKENS.metal,
        position: [-0.04, 0.038, 0.068],
      },
      // Spare cassette tape beside player
      {
        geometry: rbox(0.10, 0.014, 0.064, 0.003),
        color: PROP_TOKENS.graphite,
        position: [0.16, 0.007, 0.04],
        rotation: [0, 0.35, 0],
      },
      {
        geometry: rbox(0.08, 0.004, 0.032, 0.001),
        color: PROP_TOKENS.copperBright,
        position: [0.16, 0.015, 0.04],
        rotation: [0, 0.35, 0],
      },
    ],
    []
  );

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.48} metalness={0.25} />;
}
