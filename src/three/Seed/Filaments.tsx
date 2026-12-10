'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FilamentSpec {
  x: number;
  baseY: number;
  z: number;
  height: number;
  phase: number;
  speed: number;
  isGreen: boolean;
}

const FILAMENT_COUNT = 28;

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Thin vertical signal filaments anchored to the Seed's upper surface.
 * Hidden outside `systems` (and Phase 3 stubs) and fades/rises in smoothly via `focusRef`.
 */
export function Filaments({ focusRef }: { focusRef: React.RefObject<number> }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const dummyRef = useRef<THREE.Object3D>(new THREE.Object3D());

  const geometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.0032, 0.0032, 1, 5, 1, true);
    // Anchor cylinder base at y = 0 so scaling Y grows cleanly upward off the surface
    geo.translate(0, 0.5, 0);
    return geo;
  }, []);

  const specs = useMemo<FilamentSpec[]>(() => {
    const rng = createRng(0x46494c41);
    const list: FilamentSpec[] = [];

    for (let i = 0; i < FILAMENT_COUNT; i++) {
      const face = i % 6;
      const angle = (face * Math.PI) / 3 + Math.PI / 6 + (rng() - 0.5) * 0.42;
      const radial = 0.24 + rng() * 0.36;
      const onCap = i < 16;
      list.push({
        x: Math.cos(angle) * radial,
        baseY: onCap ? 0.72 : 0.15 + rng() * 0.55,
        z: Math.sin(angle) * radial,
        height: 0.32 + rng() * 0.65,
        phase: rng() * Math.PI * 2,
        speed: 0.65 + rng() * 0.5,
        isGreen: rng() > 0.35,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const cGreen = new THREE.Color('#3DDC84');
    const cCopper = new THREE.Color('#E0A46A');
    for (let i = 0; i < FILAMENT_COUNT; i++) {
      mesh.setColorAt(i, specs[i].isGreen ? cGreen : cCopper);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [specs]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const focus = focusRef.current;
    if (focus <= 0.01) {
      if (mesh.visible) mesh.visible = false;
      return;
    }

    if (!mesh.visible) mesh.visible = true;
    if (materialRef.current) {
      materialRef.current.opacity = focus * 0.52;
    }

    const elapsed = state.clock.elapsedTime;
    const dummy = dummyRef.current;

    for (let i = 0; i < FILAMENT_COUNT; i++) {
      const s = specs[i];
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * s.speed + s.phase);
      const riseOffset = (1 - focus) * 0.08;
      dummy.position.set(s.x, s.baseY - riseOffset, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, s.height * focus * pulse, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, FILAMENT_COUNT]}
      frustumCulled={false}
      visible={false}
    >
      <meshBasicMaterial
        ref={materialRef}
        color="#FFFFFF"
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  );
}
