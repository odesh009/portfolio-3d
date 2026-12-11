'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface TerminalProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  variant?: 'server' | 'agent';
  scale?: number;
}

export function getTerminalParts(variant: 'server' | 'agent' = 'server'): ColoredGeometryPart[] {
  return [
    // Base stand
    {
      geometry: rbox(0.24, 0.022, 0.18, 0.005),
      color: PROP_TOKENS.chassis,
      position: [0, 0.011, 0],
    },
    // Neck
    {
      geometry: rbox(0.06, 0.14, 0.04, 0.005),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.09, -0.03],
    },
    // Display chassis
    {
      geometry: rbox(0.46, 0.30, 0.032, 0.008),
      color: PROP_TOKENS.chassis,
      position: [0, 0.24, 0.0],
      rotation: [-0.08, 0, 0],
    },
    // Accent status strip
    {
      geometry: rbox(0.08, 0.008, 0.008, 0.002),
      color: variant === 'agent' ? PROP_TOKENS.green : PROP_TOKENS.copper,
      position: [0.15, 0.105, 0.02],
    },
  ];
}

export function TerminalScreen({ position, rotation, variant = 'server', scale = 1 }: TerminalProps) {
  const screenTex = useMemo(
    () =>
      createCanvasTexture(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#080A0D';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#14181F';
        ctx.fillRect(0, 0, w, 38);
        ctx.fillStyle = variant === 'agent' ? '#C97A46' : '#6B8CFF';
        ctx.font = '700 16px ui-monospace, monospace';
        ctx.fillText(variant === 'agent' ? 'AGENT-CORE // BOUNDARY GUARD' : 'SERIAL TTY0 // UPTIME', 18, 24);

        const lines =
          variant === 'agent'
            ? [
                { c: '#43D98B', t: '$ mcp.connect(jugaad, hindsight)' },
                { c: '#ECEDEF', t: 'tool.allow: [read_soil, log_event]' },
                { c: '#C97A46', t: 'gate.confirm: irrigate_zone_2' },
                { c: '#43D98B', t: 'eval.pass = 98.4% (0 violations)' },
              ]
            : [
                { c: '#43D98B', t: 'up 364 days, 19:42  load 0.14' },
                { c: '#ECEDEF', t: 'eth0  1000Mb/s  link OK' },
                { c: '#C97A46', t: 'ups0  98% load  battery 100%' },
                { c: '#43D98B', t: 'sla.status = 99.94% nominal' },
              ];
        ctx.font = '500 19px ui-monospace, monospace';
        lines.forEach((l, i) => {
          ctx.fillStyle = l.c;
          ctx.fillText(l.t, 20, 82 + i * 52);
        });
      }),
    [variant]
  );

  useEffect(() => () => screenTex.dispose(), [screenTex]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0.24, 0.018]} rotation={[-0.08, 0, 0]}>
        <planeGeometry args={[0.42, 0.26]} />
        <meshStandardMaterial
          map={screenTex}
          emissiveMap={screenTex}
          emissive="#FFFFFF"
          emissiveIntensity={0.62}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function Terminal({ position, rotation, variant = 'server', scale = 1 }: TerminalProps) {
  const parts = useMemo(() => getTerminalParts(variant), [variant]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <MergedPartsMesh parts={parts} roughness={0.48} metalness={0.25} />
      <TerminalScreen variant={variant} />
    </group>
  );
}
