'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CostBoardProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getCostBoardParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(1.18, 0.66, 0.036, 0.008),
      color: PROP_TOKENS.surface2,
      position: [0, 0, -0.018],
    },
    {
      geometry: rbox(1.22, 0.03, 0.044, 0.004),
      color: PROP_TOKENS.copper,
      position: [0, -0.345, -0.014],
    },
  ];
}

export function CostBoardScreen({ position, rotation }: CostBoardProps) {
  const dashTex = useMemo(
    () =>
      createCanvasTexture(512, 288, (ctx, w, h) => {
        ctx.fillStyle = '#0A0D11';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3AA6A0';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillText('CLOUD FINOPS // COST GOVERNANCE', 24, 38);

        ctx.fillStyle = '#C97A46';
        ctx.font = '700 54px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('-40%', 24, 114);
        ctx.fillStyle = '#A8ACB3';
        ctx.font = '500 15px ui-monospace, monospace';
        ctx.fillText('ANNUAL INFRA SPEND', 24, 146);

        // Descending bar chart
        const bars = [170, 148, 128, 108, 86, 72];
        bars.forEach((bh, i) => {
          const x = 225 + i * 42;
          ctx.fillStyle = i >= 4 ? '#3AA6A0' : i >= 2 ? '#C97A46' : '#5A6577';
          ctx.fillRect(x, h - 38 - bh, 26, bh);
        });
      }),
    []
  );

  useEffect(() => () => dashTex.dispose(), [dashTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[1.12, 0.60]} />
        <meshStandardMaterial map={dashTex} emissiveMap={dashTex} emissive="#FFFFFF" emissiveIntensity={0.55} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function CostBoard({ position, rotation }: CostBoardProps) {
  const parts = useMemo(() => getCostBoardParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.45} metalness={0.3} />
      <CostBoardScreen />
    </group>
  );
}
