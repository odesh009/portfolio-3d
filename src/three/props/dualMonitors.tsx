'use client';

import React, { useEffect, useMemo } from 'react';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { createCanvasTexture, MergedPartsMesh, PROP_TOKENS, rbox } from './shared';

export interface DualMonitorsProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export function getDualMonitorsParts(): ColoredGeometryPart[] {
  return [
    // Heavy desk clamp base + VESA pole
    {
      geometry: rbox(0.18, 0.022, 0.14, 0.005),
      color: PROP_TOKENS.chassis,
      position: [0, 0.011, -0.06],
    },
    {
      geometry: rbox(0.044, 0.34, 0.044, 0.006),
      color: PROP_TOKENS.chassisLight,
      position: [0, 0.18, -0.06],
    },
    // Dual articulating arms
    {
      geometry: rbox(0.56, 0.028, 0.03, 0.004),
      color: PROP_TOKENS.metal,
      position: [0, 0.29, -0.03],
    },
    // Left monitor chassis
    {
      geometry: rbox(0.54, 0.33, 0.024, 0.006),
      color: PROP_TOKENS.surface,
      position: [-0.285, 0.30, 0.02],
      rotation: [0, 0.16, 0],
    },
    // Right monitor chassis
    {
      geometry: rbox(0.54, 0.33, 0.024, 0.006),
      color: PROP_TOKENS.surface,
      position: [0.285, 0.30, 0.02],
      rotation: [0, -0.16, 0],
    },
  ];
}

export function DualMonitorScreens({ position, rotation }: DualMonitorsProps) {
  const leftTex = useMemo(
    () =>
      createCanvasTexture(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#0A0D12';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#151921';
        ctx.fillRect(0, 0, 74, h);
        ctx.fillStyle = '#C97A46';
        ctx.font = '600 16px ui-monospace, monospace';
        ctx.fillText('OrderService.java', 92, 34);
        const code = [
          { c: '#95A7C4', t: 'public interface PricingRule {' },
          { c: '#ECEDEF', t: '  Money evaluate(Quote q);' },
          { c: '#95A7C4', t: '}' },
          { c: '#43D98B', t: '// 142 tests green' },
          { c: '#C97A46', t: 'return rule.evaluate(quote);' },
        ];
        ctx.font = '500 17px ui-monospace, monospace';
        code.forEach((l, i) => {
          ctx.fillStyle = l.c;
          ctx.fillText(l.t, 92, 82 + i * 42);
        });
      }),
    []
  );

  const rightTex = useMemo(
    () =>
      createCanvasTexture(512, 320, (ctx, w, h) => {
        ctx.fillStyle = '#0A0D12';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#151921';
        ctx.fillRect(0, 0, w, 38);
        ctx.fillStyle = '#43D98B';
        ctx.font = '700 16px ui-monospace, monospace';
        ctx.fillText('TEST RUNNER · PASS', 20, 24);
        const lines = [
          { c: '#43D98B', t: 'PASS  PricingEngineSpec' },
          { c: '#43D98B', t: 'PASS  ContractBoundarySpec' },
          { c: '#ECEDEF', t: 'refactor: extract adapter' },
          { c: '#C97A46', t: 'diff: -184 +62 lines' },
        ];
        ctx.font = '500 18px ui-monospace, monospace';
        lines.forEach((l, i) => {
          ctx.fillStyle = l.c;
          ctx.fillText(l.t, 24, 86 + i * 48);
        });
      }),
    []
  );

  useEffect(
    () => () => {
      leftTex.dispose();
      rightTex.dispose();
    },
    [leftTex, rightTex]
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[-0.283, 0.30, 0.034]} rotation={[0, 0.16, 0]}>
        <planeGeometry args={[0.50, 0.29]} />
        <meshStandardMaterial map={leftTex} emissiveMap={leftTex} emissive="#FFFFFF" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0.283, 0.30, 0.034]} rotation={[0, -0.16, 0]}>
        <planeGeometry args={[0.50, 0.29]} />
        <meshStandardMaterial map={rightTex} emissiveMap={rightTex} emissive="#FFFFFF" emissiveIntensity={0.6} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function DualMonitors({ position, rotation }: DualMonitorsProps) {
  const parts = useMemo(() => getDualMonitorsParts(), []);

  return (
    <group position={position} rotation={rotation}>
      <MergedPartsMesh parts={parts} roughness={0.45} metalness={0.25} />
      <DualMonitorScreens />
    </group>
  );
}
