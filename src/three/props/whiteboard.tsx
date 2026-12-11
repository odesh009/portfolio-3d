'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface WhiteboardProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  variant?: 'subnet' | 'design';
  width?: number;
  height?: number;
}

export function getWhiteboardParts(width = 1.35, height = 0.85): ColoredGeometryPart[] {
  return [
    // Aluminum outer frame
    {
      geometry: rbox(width + 0.06, height + 0.06, 0.032, 0.006),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0, -0.016],
    },
    // Marker tray along bottom
    {
      geometry: rbox(width * 0.55, 0.024, 0.055, 0.004),
      color: PROP_TOKENS.metal,
      position: [0, -height * 0.5 - 0.018, 0.02],
    },
    // Copper + graphite markers
    {
      geometry: rbox(0.11, 0.014, 0.014, 0.004),
      color: PROP_TOKENS.copper,
      position: [-0.09, -height * 0.5 + 0.002, 0.032],
    },
    {
      geometry: rbox(0.11, 0.014, 0.014, 0.004),
      color: PROP_TOKENS.ground,
      position: [0.06, -height * 0.5 + 0.002, 0.032],
    },
  ];
}

export function WhiteboardSurface({
  position,
  rotation,
  variant = 'subnet',
  width = 1.35,
  height = 0.85,
}: WhiteboardProps) {
  const boardTex = useMemo(
    () =>
      createCanvasTexture(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#EAE6DD';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = 'rgba(20, 24, 30, 0.08)';
        for (let x = 24; x < w; x += 24) {
          for (let y = 24; y < h; y += 24) {
            ctx.fillRect(x, y, 2, 2);
          }
        }

        ctx.strokeStyle = '#1E232B';
        ctx.lineWidth = 3;
        if (variant === 'subnet') {
          ctx.fillStyle = '#1E232B';
          ctx.font = '700 20px ui-monospace, monospace';
          ctx.fillText('192.168.10.0 /24 -> /26', 28, 44);
          ctx.strokeRect(36, 76, 120, 62);
          ctx.strokeRect(204, 76, 120, 62);
          ctx.strokeRect(370, 76, 110, 62);
          ctx.strokeStyle = '#C97A46';
          ctx.beginPath();
          ctx.moveTo(156, 107);
          ctx.lineTo(204, 107);
          ctx.moveTo(324, 107);
          ctx.lineTo(370, 107);
          ctx.stroke();
          ctx.fillStyle = '#267E53';
          ctx.font = '600 15px ui-monospace, monospace';
          ctx.fillText('GW .1   MASK 255.255.255.192', 36, 198);
          ctx.strokeStyle = '#6C798E';
          ctx.strokeRect(36, 222, 444, 62);
        } else {
          ctx.fillStyle = '#1E232B';
          ctx.font = '700 20px ui-monospace, monospace';
          ctx.fillText('interface Repository<T>', 28, 44);
          ctx.strokeRect(38, 78, 175, 84);
          ctx.strokeRect(285, 78, 185, 84);
          ctx.strokeRect(156, 206, 195, 76);
          ctx.strokeStyle = '#C97A46';
          ctx.beginPath();
          ctx.moveTo(213, 120);
          ctx.lineTo(285, 120);
          ctx.moveTo(125, 162);
          ctx.lineTo(210, 206);
          ctx.moveTo(375, 162);
          ctx.lineTo(300, 206);
          ctx.stroke();
        }
      }),
    [variant]
  );

  useEffect(() => () => boardTex.dispose(), [boardTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={boardTex} roughness={0.35} metalness={0.04} />
      </mesh>
    </group>
  );
}

export function Whiteboard({
  position,
  rotation,
  variant = 'subnet',
  width = 1.35,
  height = 0.85,
}: WhiteboardProps) {
  const parts = useMemo(() => getWhiteboardParts(width, height), [width, height]);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.48} metalness={0.28} />
      <WhiteboardSurface variant={variant} width={width} height={height} />
    </group>
  );
}
