'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/context/SceneContext';

interface MoteParticle {
  baseX: number;
  baseY: number;
  baseZ: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  phase: number;
  speed: number;
  tint: number;
}

const MIN_Y = -1.02;
const MAX_Y = 2.75;
const SPAN_Y = MAX_Y - MIN_Y;

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDustSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    // Soft out-of-focus bokeh falloff
    grad.addColorStop(0.0, 'rgba(237, 239, 234, 0.95)');
    grad.addColorStop(0.25, 'rgba(237, 239, 234, 0.55)');
    grad.addColorStop(0.6, 'rgba(224, 164, 106, 0.14)');
    grad.addColorStop(1.0, 'rgba(237, 239, 234, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function Motes() {
  const { tier } = useScene();
  const count = tier === 'high' ? 600 : 280;

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef<THREE.Object3D | null>(null);
  const spriteTexture = useMemo(() => createDustSpriteTexture(), []);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: spriteTexture,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [spriteTexture]
  );

  const particles = useMemo<MoteParticle[]>(() => {
    const rng = createRng(0x44555354);
    const list: MoteParticle[] = [];

    for (let i = 0; i < count; i++) {
      // Distribute inside a diagonal volumetric cone from upper-left-front toward the stage
      const heightT = rng();
      const baseY = MIN_Y + heightT * SPAN_Y;
      const coneRadius = 0.75 + (1 - heightT) * 1.95;
      const angle = rng() * Math.PI * 2;
      const radial = Math.sqrt(rng()) * coneRadius;
      const axisX = -0.6 + (1 - heightT) * 1.25;
      const axisZ = 0.55 - (1 - heightT) * 0.65;

      list.push({
        baseX: axisX + Math.cos(angle) * radial,
        baseY,
        baseZ: axisZ + Math.sin(angle) * radial,
        vx: (rng() - 0.5) * 0.015,
        vy: 0.012 + rng() * 0.024,
        vz: (rng() - 0.5) * 0.014,
        size: 0.018 + rng() * 0.036,
        phase: rng() * Math.PI * 2,
        speed: 0.35 + rng() * 0.55,
        tint: rng(),
      });
    }
    return list;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const cWarm = new THREE.Color('#E0A46A');
    const cOffWhite = new THREE.Color('#EDEFEA');
    const cGreen = new THREE.Color('#3DDC84');
    const temp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const t = particles[i].tint;
      if (t < 0.72) {
        temp.copy(cOffWhite);
      } else if (t < 0.92) {
        temp.copy(cWarm);
      } else {
        temp.copy(cGreen);
      }
      mesh.setColorAt(i, temp);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [count, particles]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      spriteTexture.dispose();
    };
  }, [geometry, material, spriteTexture]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    if (!dummyRef.current) {
      dummyRef.current = new THREE.Object3D();
    }
    const dummy = dummyRef.current;
    const elapsed = state.clock.elapsedTime;

    // Face billboards toward camera once per frame (zero per-mote allocations)
    dummy.quaternion.copy(state.camera.quaternion);

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const cycle = ((p.baseY - MIN_Y + elapsed * p.vy) % SPAN_Y + SPAN_Y) % SPAN_Y;
      const y = MIN_Y + cycle;
      const x = p.baseX + Math.sin(elapsed * p.speed + p.phase) * 0.08 + p.vx * (cycle / SPAN_Y) * 8;
      const z = p.baseZ + Math.cos(elapsed * p.speed * 0.8 + p.phase) * 0.08 + p.vz * (cycle / SPAN_Y) * 8;

      const breath = 0.75 + 0.25 * Math.sin(elapsed * p.speed + p.phase);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(p.size * breath);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
}
