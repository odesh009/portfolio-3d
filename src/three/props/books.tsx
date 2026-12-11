'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ColoredGeometryPart } from '@/three/Studio/geometryHelpers';
import { PROP_TOKENS, rbox } from './shared';

export interface BooksProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  variant?: 'textbooks' | 'java';
}

const BOOK_PALETTE_SCHOOL = [
  PROP_TOKENS.graphite,
  PROP_TOKENS.graphiteCool,
  PROP_TOKENS.copperDark,
  PROP_TOKENS.chassisLight,
  PROP_TOKENS.paper,
];

const BOOK_PALETTE_JAVA = [
  PROP_TOKENS.copper,
  PROP_TOKENS.chassisLight,
  PROP_TOKENS.paper,
  PROP_TOKENS.graphite,
];

export function getBooksParts(variant: 'textbooks' | 'java' = 'textbooks'): ColoredGeometryPart[] {
  const count = variant === 'textbooks' ? 6 : 4;
  const palette = variant === 'textbooks' ? BOOK_PALETTE_SCHOOL : BOOK_PALETTE_JAVA;
  const out: ColoredGeometryPart[] = [];

  for (let i = 0; i < count; i++) {
    const color = palette[i % palette.length];
    if (i < count - 2) {
      const sX = 1 - i * 0.03;
      const sZ = 1 - i * 0.02;
      out.push({
        geometry: rbox(0.22 * sX, 0.036, 0.16 * sZ, 0.004),
        color,
        position: [0, 0.018 + i * 0.037, 0],
        rotation: [0, (i % 2 === 0 ? 0.06 : -0.08) * i, 0],
      });
    } else {
      const idx = i - (count - 2);
      out.push({
        geometry: rbox(0.22, 0.036, 0.16, 0.004),
        color,
        position: [0.15 + idx * 0.044, 0.11, 0],
        rotation: [0, 0, Math.PI / 2 - 0.12],
      });
    }
  }
  return out;
}

export function Books({ position, rotation, variant = 'textbooks' }: BooksProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = variant === 'textbooks' ? 6 : 4;
  const geo = useMemo(() => rbox(0.22, 0.036, 0.16, 0.004), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = variant === 'textbooks' ? BOOK_PALETTE_SCHOOL : BOOK_PALETTE_JAVA;

    for (let i = 0; i < count; i++) {
      if (i < count - 2) {
        // Horizontal stack
        dummy.position.set(0, 0.018 + i * 0.037, 0);
        dummy.rotation.set(0, (i % 2 === 0 ? 0.06 : -0.08) * i, 0);
        dummy.scale.set(1 - i * 0.03, 1, 1 - i * 0.02);
      } else {
        // Leaning upright books beside stack
        const idx = i - (count - 2);
        dummy.position.set(0.15 + idx * 0.044, 0.11, 0);
        dummy.rotation.set(0, 0, Math.PI / 2 - 0.12);
        dummy.scale.set(1, 1, 1);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.set(palette[i % palette.length]);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, variant]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <instancedMesh ref={meshRef} args={[geo, undefined, count]} position={position} rotation={rotation}>
      <meshStandardMaterial roughness={0.65} metalness={0.05} />
    </instancedMesh>
  );
}
