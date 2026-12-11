'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface CrtProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  accent?: string;
}

export function getCrtParts(): ColoredGeometryPart[] {
  return [
    // Swivel base
    {
      geometry: rbox(0.24, 0.03, 0.24, 0.006),
      color: PROP_TOKENS.chassis,
      position: [0, 0.015, 0],
    },
    // Front housing
    {
      geometry: rbox(0.35, 0.31, 0.24, 0.014),
      color: PROP_TOKENS.cream,
      position: [0, 0.185, 0.04],
    },
    // Rear cathode tube taper
    {
      geometry: rbox(0.25, 0.22, 0.16, 0.012),
      color: PROP_TOKENS.graphite,
      position: [0, 0.185, -0.14],
    },
    // Dark screen bezel
    {
      geometry: rbox(0.30, 0.24, 0.02, 0.008),
      color: PROP_TOKENS.surface,
      position: [0, 0.195, 0.155],
    },
    // Power LED + button
    {
      geometry: rbox(0.014, 0.012, 0.01, 0.002),
      color: PROP_TOKENS.green,
      position: [0.115, 0.052, 0.162],
    },
  ];
}

export function CrtScreen({ position, rotation, accent = PROP_TOKENS.graphiteCool }: CrtProps) {
  const screenTex = useMemo(
    () =>
      createCanvasTexture(256, 192, (ctx, w, h) => {
        ctx.fillStyle = '#0A1014';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(149, 167, 196, 0.15)';
        ctx.lineWidth = 1;
        for (let y = 16; y < h; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.fillStyle = accent;
        ctx.font = '600 18px ui-monospace, monospace';
        ctx.fillText('C:\\> BOOT.SYS', 18, 42);
        ctx.fillStyle = '#C8D6E8';
        ctx.font = '500 14px ui-monospace, monospace';
        ctx.fillText('640K BASE RAM OK', 18, 76);
        ctx.fillText('CRT WARM-UP...', 18, 102);
        ctx.fillStyle = '#43D98B';
        ctx.fillRect(18, 126, 14, 18);
      }),
    [accent]
  );

  useEffect(() => () => screenTex.dispose(), [screenTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.195, 0.167]}>
        <planeGeometry args={[0.26, 0.20]} />
        <meshStandardMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#A8C4E8"
          emissiveIntensity={0.65}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Crt({ position, rotation, accent = PROP_TOKENS.graphiteCool }: CrtProps) {
  const parts = useMemo(() => getCrtParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.5} metalness={0.12} />
      <CrtScreen accent={accent} />
    </group>
  );
}
