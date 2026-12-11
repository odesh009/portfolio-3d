'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface PlatesProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getPlatesParts(): ColoredGeometryPart[] {
  return [
    // Salesforce plate backing & pedestal
    {
      geometry: rbox(0.62, 0.38, 0.026, 0.006),
      color: PROP_TOKENS.surface2,
      position: [-0.40, 0.36, 0.12],
      rotation: [0, 0.18, 0],
    },
    // AWS stack plate backing
    {
      geometry: rbox(0.62, 0.38, 0.026, 0.006),
      color: PROP_TOKENS.surface2,
      position: [0.40, 0.36, 0.12],
      rotation: [0, -0.18, 0],
    },
    // Base connectors
    {
      geometry: rbox(0.18, 0.18, 0.06, 0.004),
      color: PROP_TOKENS.chassis,
      position: [-0.40, 0.09, 0.12],
      rotation: [0, 0.18, 0],
    },
    {
      geometry: rbox(0.18, 0.18, 0.06, 0.004),
      color: PROP_TOKENS.chassis,
      position: [0.40, 0.09, 0.12],
      rotation: [0, -0.18, 0],
    },
  ];
}

export function PlatesScreens({ position, rotation }: PlatesProps) {
  const sfTex = useMemo(
    () =>
      createCanvasTexture(384, 240, (ctx, w, h) => {
        ctx.fillStyle = '#0B1217';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#3AA6A0';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#3AA6A0';
        ctx.font = '700 22px ui-monospace, monospace';
        ctx.fillText('SALESFORCE ORGS', 28, 48);
        ctx.fillStyle = '#ECEDEF';
        ctx.font = '500 17px ui-monospace, monospace';
        ctx.fillText('SALES · SERVICE · DATA', 28, 96);
        ctx.fillText('1,000+ PRICING RULES', 28, 134);
        ctx.fillStyle = '#C97A46';
        ctx.fillRect(28, 174, 180, 6);
      }),
    []
  );

  const awsTex = useMemo(
    () =>
      createCanvasTexture(384, 240, (ctx, w, h) => {
        ctx.fillStyle = '#0D1014';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#C97A46';
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#C97A46';
        ctx.font = '700 22px ui-monospace, monospace';
        ctx.fillText('AWS STACK', 28, 48);
        ctx.fillStyle = '#ECEDEF';
        ctx.font = '500 17px ui-monospace, monospace';
        ctx.fillText('EVENTBRIDGE · LAMBDA', 28, 96);
        ctx.fillText('10 SYSTEMS CONNECTED', 28, 134);
        ctx.fillStyle = '#3AA6A0';
        ctx.fillRect(28, 174, 180, 6);
      }),
    []
  );

  useEffect(
    () => () => {
      sfTex.dispose();
      awsTex.dispose();
    },
    [sfTex, awsTex]
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.397, 0.36, 0.135]} rotation={[0, 0.18, 0]}>
        <planeGeometry args={[0.57, 0.34]} />
        <meshStandardMaterial map={sfTex} emissiveMap={sfTex} emissive="#FFFFFF" emissiveIntensity={0.55} roughness={0.22} />
      </mesh>
      <mesh position={[0.397, 0.36, 0.135]} rotation={[0, -0.18, 0]}>
        <planeGeometry args={[0.57, 0.34]} />
        <meshStandardMaterial map={awsTex} emissiveMap={awsTex} emissive="#FFFFFF" emissiveIntensity={0.55} roughness={0.22} />
      </mesh>
    </group>
  );
}

export function Plates({ position, rotation }: PlatesProps) {
  const parts = useMemo(() => getPlatesParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.4} metalness={0.35} />
      <PlatesScreens />
    </group>
  );
}
