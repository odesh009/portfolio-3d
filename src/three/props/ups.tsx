'use client';

import React, { useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface UpsProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function Ups({ position, rotation }: UpsProps) {
  const parts = useMemo<ColoredGeometryPart[]>(() => {
    const out: ColoredGeometryPart[] = [
      // Heavy floor-standing tower UPS body
      {
        geometry: rbox(0.28, 0.56, 0.52, 0.01),
        color: PROP_TOKENS.surface2,
        position: [0, 0.28, 0],
      },
      // Front bezel
      {
        geometry: rbox(0.26, 0.52, 0.02, 0.006),
        color: PROP_TOKENS.chassis,
        position: [0, 0.28, 0.255],
      },
      // Digital readout panel
      {
        geometry: rbox(0.14, 0.075, 0.012, 0.004),
        color: PROP_TOKENS.blue,
        position: [0, 0.44, 0.268],
      },
      // Status indicator bar
      {
        geometry: rbox(0.08, 0.012, 0.01, 0.002),
        color: PROP_TOKENS.green,
        position: [0, 0.37, 0.268],
      },
    ];
    // Lower intake louver slats
    for (let i = 0; i < 5; i++) {
      out.push({
        geometry: rbox(0.20, 0.014, 0.01, 0.002),
        color: PROP_TOKENS.ground,
        position: [0, 0.08 + i * 0.036, 0.266],
      });
    }
    return out;
  }, []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.5} metalness={0.28} />;
}
