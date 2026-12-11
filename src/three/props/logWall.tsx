'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface LogWallProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getLogWallParts(): ColoredGeometryPart[] {
  return [
    {
      geometry: rbox(1.12, 0.72, 0.032, 0.008),
      color: PROP_TOKENS.surface,
      position: [0, 0, -0.016],
    },
    {
      geometry: rbox(1.16, 0.022, 0.038, 0.004),
      color: PROP_TOKENS.copper,
      position: [0, -0.37, -0.014],
    },
  ];
}

export function LogWallScreen({ position, rotation }: LogWallProps) {
  const logTex = useMemo(
    () =>
      createCanvasTexture(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#07090C';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#12161D';
        ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#43D98B';
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.fillText('HINDSIGHT + JUGAAD // LIVE TRACE', 18, 22);

        const logs = [
          { c: '#7D828B', t: '12:04:01  mcp.bitbucket  fetch_pr #142' },
          { c: '#43D98B', t: '12:04:02  hindsight      recalled 3 decisions' },
          { c: '#ECEDEF', t: '12:04:03  jugaad         drafting boundary check' },
          { c: '#C97A46', t: '12:04:04  gate           awaiting human confirm' },
          { c: '#43D98B', t: '12:04:05  tool.exec      ok (142ms)' },
          { c: '#95A7C4', t: '12:04:06  memory.commit  edge_weight +0.18' },
        ];
        ctx.font = '500 15px ui-monospace, monospace';
        logs.forEach((l, i) => {
          ctx.fillStyle = l.c;
          ctx.fillText(l.t, 18, 72 + i * 40);
        });
      }),
    []
  );

  useEffect(() => () => logTex.dispose(), [logTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[1.06, 0.66]} />
        <meshStandardMaterial map={logTex} emissiveMap={logTex} emissive="#FFFFFF" emissiveIntensity={0.62} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function LogWall({ position, rotation }: LogWallProps) {
  const parts = useMemo(() => getLogWallParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.45} metalness={0.3} />
      <LogWallScreen />
    </group>
  );
}
