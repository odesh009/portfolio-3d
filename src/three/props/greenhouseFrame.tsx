'use client';

import React, { useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface GreenhouseFrameProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getGreenhouseFrameParts(): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [];
  const xs = [-0.95, 0, 0.95];
  for (const x of xs) {
    // Front & rear vertical posts
    out.push(
      { geometry: rbox(0.036, 1.55, 0.036, 0.004), color: PROP_TOKENS.metal, position: [x, 0.775, -0.68] },
      { geometry: rbox(0.036, 1.55, 0.036, 0.004), color: PROP_TOKENS.metal, position: [x, 0.775, 0.68] },
      // Gable rafters meeting at ridge
      {
        geometry: rbox(0.032, 0.82, 0.032, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [x, 1.76, -0.34],
        rotation: [0.92, 0, 0],
      },
      {
        geometry: rbox(0.032, 0.82, 0.032, 0.004),
        color: PROP_TOKENS.chassisLight,
        position: [x, 1.76, 0.34],
        rotation: [-0.92, 0, 0],
      }
    );
  }
  // Ridge purlin & side eaves
  out.push(
    { geometry: rbox(1.94, 0.034, 0.034, 0.004), color: PROP_TOKENS.greenDark, position: [0, 2.0, 0] },
    { geometry: rbox(1.94, 0.03, 0.03, 0.004), color: PROP_TOKENS.metal, position: [0, 1.55, -0.68] },
    { geometry: rbox(1.94, 0.03, 0.03, 0.004), color: PROP_TOKENS.metal, position: [0, 1.55, 0.68] }
  );
  return out;
}

export function GreenhouseFrame({ position, rotation }: GreenhouseFrameProps) {
  // Tubular aluminum/steel gable greenhouse arch spanning over the planter bed
  const parts = useMemo(() => getGreenhouseFrameParts(), []);

  return <MergedPartsMesh parts={parts} position={position} rotation={rotation} roughness={0.38} metalness={0.55} />;
}
