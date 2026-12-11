'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface OscilloscopeProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getOscilloscopeParts(): ColoredGeometryPart[] {
  const out: ColoredGeometryPart[] = [
    // Main boxy enclosure
    {
      geometry: rbox(0.36, 0.24, 0.34, 0.012),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.125, 0],
    },
    // Top carry handle
    {
      geometry: rbox(0.20, 0.02, 0.024, 0.005),
      color: PROP_TOKENS.graphite,
      position: [0, 0.255, 0],
    },
    // CRT screen bezel on left side
    {
      geometry: rbox(0.18, 0.15, 0.02, 0.006),
      color: PROP_TOKENS.surface,
      position: [-0.065, 0.135, 0.165],
    },
  ];
  // Rotary control knobs on right face
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      out.push({
        geometry: new THREE.CylinderGeometry(0.016, 0.018, 0.018, 12),
        color: r === 0 && c === 0 ? PROP_TOKENS.copper : PROP_TOKENS.metal,
        position: [0.08 + c * 0.05, 0.09 + r * 0.065, 0.174],
        rotation: [Math.PI / 2, 0, 0],
      });
    }
  }
  return out;
}

export function OscilloscopeScreen({ position, rotation }: OscilloscopeProps) {
  const waveTex = useMemo(
    () =>
      createCanvasTexture(256, 192, (ctx, w, h) => {
        ctx.fillStyle = '#07140E';
        ctx.fillRect(0, 0, w, h);
        // Graticule grid
        ctx.strokeStyle = 'rgba(67, 217, 139, 0.2)';
        ctx.lineWidth = 1;
        for (let x = 32; x < w; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 24; y < h; y += 24) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        // Sine + square dual trace
        ctx.strokeStyle = '#43D98B';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y = h * 0.42 + Math.sin((x / w) * Math.PI * 4) * 34;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#E59C68';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const sq = Math.sin((x / w) * Math.PI * 6) > 0 ? -16 : 16;
          const y = h * 0.72 + sq;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }),
    []
  );

  useEffect(() => () => waveTex.dispose(), [waveTex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.065, 0.135, 0.176]}>
        <planeGeometry args={[0.155, 0.125]} />
        <meshStandardMaterial
          map={waveTex}
          emissiveMap={waveTex}
          emissive="#43D98B"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Oscilloscope({ position, rotation }: OscilloscopeProps) {
  const parts = useMemo(() => getOscilloscopeParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.48} metalness={0.25} />
      <OscilloscopeScreen />
    </group>
  );
}
