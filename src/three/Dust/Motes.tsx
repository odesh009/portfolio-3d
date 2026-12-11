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

const MIN_Y = -0.95;
const MAX_Y = 2.45;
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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
    grad.addColorStop(0.0, 'rgba(237, 239, 234, 0.88)');
    grad.addColorStop(0.28, 'rgba(237, 239, 234, 0.36)');
    grad.addColorStop(0.65, 'rgba(61, 220, 132, 0.08)');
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
  const count = tier === 'high' ? 200 : 90;

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const spriteTexture = useMemo(() => createDustSpriteTexture(), []);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: spriteTexture,
        transparent: true,
        opacity: 0.19,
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
      // Distribute in an ambient beam around the Seed stage, kept well behind the camera lens
      const heightT = rng();
      const baseY = MIN_Y + heightT * SPAN_Y;
      const coneRadius = 0.65 + (1 - heightT) * 1.6;
      const angle = rng() * Math.PI * 2;
      const radial = Math.sqrt(rng()) * coneRadius;
      const axisX = 0.1 + (1 - heightT) * 0.45;
      const axisZ = -0.35 + (rng() - 0.5) * 0.6;

      list.push({
        baseX: axisX + Math.cos(angle) * radial,
        baseY,
        baseZ: Math.min(1.15, axisZ + Math.sin(angle) * radial * 0.65),
        vx: (rng() - 0.5) * 0.012,
        vy: 0.01 + rng() * 0.018,
        vz: (rng() - 0.5) * 0.01,
        size: 0.009 + rng() * 0.013,
        phase: rng() * Math.PI * 2,
        speed: 0.3 + rng() * 0.45,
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
      } else if (t < 0.9) {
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

    const dummy = dummyRef.current;
    const elapsed = state.clock.elapsedTime;
    const camPos = state.camera.position;

    // Face billboards toward camera once per frame (zero per-mote allocations)
    dummy.quaternion.copy(state.camera.quaternion);

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const cycle = ((p.baseY - MIN_Y + elapsed * p.vy) % SPAN_Y + SPAN_Y) % SPAN_Y;
      const y = MIN_Y + cycle;
      const x = p.baseX + Math.sin(elapsed * p.speed + p.phase) * 0.07 + p.vx * (cycle / SPAN_Y) * 6;
      const z = p.baseZ + Math.cos(elapsed * p.speed * 0.8 + p.phase) * 0.07 + p.vz * (cycle / SPAN_Y) * 6;

      // Cap apparent angular size and fade out motes that come close to the camera
      const dx = x - camPos.x;
      const dy = y - camPos.y;
      const dz = z - camPos.z;
      const dist = Math.hypot(dx, dy, dz);
      const nearFade = smoothstep(1.35, 2.35, dist);
      const maxWorldSize = dist * 0.0058;
      const breath = 0.78 + 0.22 * Math.sin(elapsed * p.speed + p.phase);
      const finalScale = Math.min(p.size * breath, maxWorldSize) * nearFade;

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(finalScale);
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
