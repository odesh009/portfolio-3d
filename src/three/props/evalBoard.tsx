'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface EvalBoardProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getEvalBoardParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(0.76, 0.56, 0.028, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0, -0.014],
    },
    {
      geometry: rbox(0.76, 0.018, 0.036, 0.003),
      color: PROP_TOKENS.green,
      position: [0, 0.28, -0.012],
    },
  ];
}

export function EvalBoardScreen({ position, rotation }: EvalBoardProps) {
  const evalTex = useMemo(
    () =>
      createCanvasTexture(384, 288, (ctx, w, h) => {
        ctx.fillStyle = '#090B0E';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#C97A46';
        ctx.font = '700 18px ui-monospace, monospace';
        ctx.fillText('EVAL BOUNDARY MATRIX', 22, 36);

        const rows = [
          { name: 'recall.precision', val: '0.96', pass: true },
          { name: 'tool.ask_confirm', val: 'PASS', pass: true },
          { name: 'fallback.timeout', val: 'PASS', pass: true },
          { name: 'secret.redaction', val: '100%', pass: true },
        ];
        ctx.font = '500 16px ui-monospace, monospace';
        rows.forEach((r, i) => {
          const y = 84 + i * 48;
          ctx.fillStyle = '#151920';
          ctx.fillRect(20, y - 24, w - 40, 36);
          ctx.fillStyle = '#ECEDEF';
          ctx.fillText(r.name, 32, y);
          ctx.fillStyle = r.pass ? '#43D98B' : '#C97A46';
          ctx.fillText(r.val, w - 92, y);
        });
      }),
    []
  );

  useEffect(() => () => evalTex.dispose(), [evalTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[0.72, 0.52]} />
        <meshStandardMaterial map={evalTex} emissiveMap={evalTex} emissive="#FFFFFF" emissiveIntensity={0.58} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function EvalBoard({ position, rotation }: EvalBoardProps) {
  const parts = useMemo(() => getEvalBoardParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.48} metalness={0.25} />
      <EvalBoardScreen />
    </group>
  );
}
