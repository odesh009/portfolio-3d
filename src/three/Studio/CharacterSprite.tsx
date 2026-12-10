'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STUDIO_PALETTE } from './palette';

const SPRITE_HEIGHT = 1.18;
// 471x937 artwork aspect ratio
const SPRITE_ASPECT = 471 / 937;
const SPRITE_WIDTH = SPRITE_HEIGHT * SPRITE_ASPECT;

// Seated at the chair, facing monitors (-18 deg fixed yaw, never billboarded)
const SPRITE_POS: [number, number, number] = [0.01, 0.0, 0.60];
const SPRITE_YAW = THREE.MathUtils.degToRad(-18);
const MAX_Z_SWAY = THREE.MathUtils.degToRad(0.8);

// Exported world-space bounds for hero card clearance checks
export const CHARACTER_WORLD_BOUNDS = {
  min: [
    SPRITE_POS[0] - SPRITE_WIDTH * 0.55,
    0,
    SPRITE_POS[2] - 0.25,
  ] as const,
  max: [
    SPRITE_POS[0] + SPRITE_WIDTH * 0.55,
    SPRITE_HEIGHT,
    SPRITE_POS[2] + 0.25,
  ] as const,
};

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    // STUDIO_PALETTE.shadow (#161311 -> rgb(22, 19, 17)), max alpha 0.28
    grad.addColorStop(0.0, 'rgba(22, 19, 17, 0.28)');
    grad.addColorStop(0.45, 'rgba(22, 19, 17, 0.16)');
    grad.addColorStop(0.8, 'rgba(22, 19, 17, 0.04)');
    grad.addColorStop(1.0, 'rgba(22, 19, 17, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function loadCharacterTexture(path: string): THREE.Texture {
  const tex = new THREE.TextureLoader().load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // Artwork faces left; mirror horizontally so Om faces right toward the monitors
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  tex.offset.x = 1;
  return tex;
}

export function CharacterSprite({ isHighTier }: { isHighTier: boolean }) {
  const { camera, size } = useThree();
  const spriteGroupRef = useRef<THREE.Group>(null);
  const typingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const idleMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const floorShadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const seatShadowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const reducedMotionRef = useRef(false);
  const poseStateRef = useRef({
    mix: 0,
    phase: 'typing' as 'typing' | 'toIdle' | 'idle' | 'toTyping',
    timer: 0,
    nextSwapAfter: 14,
    holdDuration: 3,
  });

  const typingTex = useMemo(
    () => loadCharacterTexture('/images/character/om-seated-typing.png'),
    []
  );
  const idleTex = useMemo(
    () => loadCharacterTexture('/images/character/om-seated-idle.png'),
    []
  );
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      reducedMotionRef.current = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;
    }
    return () => {
      typingTex.dispose();
      idleTex.dispose();
      shadowTex.dispose();
    };
  }, [typingTex, idleTex, shadowTex]);

  // Log world rect and screen projection for verification
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    const group = spriteGroupRef.current;
    if (!group || size.width === 0) return;

    const timerId = window.setTimeout(() => {
      group.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(group);
      camera.updateMatrixWorld();

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            const p = new THREE.Vector3(x, y, z).project(camera);
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y);
            maxY = Math.max(maxY, p.y);
          }
        }
      }

      console.info(
        '[StudioFraming] characterSprite worldRect',
        JSON.stringify({
          worldMin: [
            Number(box.min.x.toFixed(3)),
            Number(box.min.y.toFixed(3)),
            Number(box.min.z.toFixed(3)),
          ],
          worldMax: [
            Number(box.max.x.toFixed(3)),
            Number(box.max.y.toFixed(3)),
            Number(box.max.z.toFixed(3)),
          ],
          hipAnchorY: 0.49,
          floorY: Number(box.min.y.toFixed(3)),
          screenPx: {
            left: Math.round(((minX + 1) * 0.5) * size.width),
            right: Math.round(((maxX + 1) * 0.5) * size.width),
            top: Math.round(((1 - maxY) * 0.5) * size.height),
            bottom: Math.round(((1 - minY) * 0.5) * size.height),
          },
        })
      );
    }, 1200);

    return () => window.clearTimeout(timerId);
  }, [camera, size.width, size.height]);

  useFrame((state, delta) => {
    const group = spriteGroupRef.current;
    const typingMat = typingMatRef.current;
    const idleMat = idleMatRef.current;
    if (!group || !typingMat || !idleMat) return;

    if (reducedMotionRef.current) {
      group.scale.set(1, 1, 1);
      group.position.y = 0;
      group.rotation.z = 0;
      typingMat.opacity = 1;
      idleMat.opacity = 0;
      return;
    }

    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.1);

    // Breathing (all tiers): Y 1 + 0.006*sin(t/2.2), X +/- 0.004, 1-2px vertical drift
    const breathWave = Math.sin(t / 2.2);
    group.scale.set(1 - 0.004 * breathWave, 1 + 0.006 * breathWave, 1);
    group.position.y = 0.002 * breathWave;

    // Contact shadows pulse gently with breathing
    const shadowOpacity = 1 - 0.08 * breathWave;
    if (floorShadowMatRef.current) {
      floorShadowMatRef.current.opacity = shadowOpacity;
    }
    if (seatShadowMatRef.current) {
      seatShadowMatRef.current.opacity = shadowOpacity;
    }

    if (!isHighTier) {
      // Low tier: breathing only
      group.rotation.z = 0;
      typingMat.opacity = 1;
      idleMat.opacity = 0;
      return;
    }

    // Slow 0.8 deg Z sway
    group.rotation.z = MAX_Z_SWAY * Math.sin(t * 0.45);

    // Pose swap: cross-fade typing -> idle for ~0.7s every 12-20s, hold 2-4s, then back
    const ps = poseStateRef.current;
    ps.timer += dt;

    if (ps.phase === 'typing') {
      ps.mix = 0;
      if (ps.timer >= ps.nextSwapAfter) {
        ps.phase = 'toIdle';
        ps.timer = 0;
      }
    } else if (ps.phase === 'toIdle') {
      ps.mix = Math.min(1, ps.timer / 0.7);
      if (ps.mix >= 1) {
        ps.phase = 'idle';
        ps.timer = 0;
        ps.holdDuration = 2 + Math.random() * 2;
      }
    } else if (ps.phase === 'idle') {
      ps.mix = 1;
      if (ps.timer >= ps.holdDuration) {
        ps.phase = 'toTyping';
        ps.timer = 0;
      }
    } else if (ps.phase === 'toTyping') {
      ps.mix = Math.max(0, 1 - ps.timer / 0.7);
      if (ps.mix <= 0) {
        ps.phase = 'typing';
        ps.timer = 0;
        ps.nextSwapAfter = 12 + Math.random() * 8;
      }
    }

    // Both materials' opacity driven by one value
    typingMat.opacity = 1 - ps.mix;
    idleMat.opacity = ps.mix;
  });

  return (
    <group position={SPRITE_POS} rotation={[0, SPRITE_YAW, 0]}>
      {/* Contact shadow on floor under character & chair */}
      <mesh position={[0.02, 0.004, 0.02]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[SPRITE_WIDTH * 1.15, 0.44]} />
        <meshBasicMaterial
          ref={floorShadowMatRef}
          map={shadowTex}
          color={STUDIO_PALETTE.shadow}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Contact shadow on chair seat cushion (y = 0.49) */}
      <mesh position={[-0.04, 0.493, 0.05]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[0.36, 0.28]} />
        <meshBasicMaterial
          ref={seatShadowMatRef}
          map={shadowTex}
          color={STUDIO_PALETTE.shadow}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Animated sprite planes (anchored so bottom y=0 -> feet on floor, hips at y=0.49) */}
      <group ref={spriteGroupRef}>
        <mesh position={[0, SPRITE_HEIGHT / 2, 0]} renderOrder={2}>
          <planeGeometry args={[SPRITE_WIDTH, SPRITE_HEIGHT]} />
          <meshBasicMaterial
            ref={typingMatRef}
            map={typingTex}
            transparent
            alphaTest={0.35}
            toneMapped={false}
            depthWrite={false}
            opacity={1}
          />
        </mesh>

        <mesh position={[0, SPRITE_HEIGHT / 2, 0.001]} renderOrder={2}>
          <planeGeometry args={[SPRITE_WIDTH, SPRITE_HEIGHT]} />
          <meshBasicMaterial
            ref={idleMatRef}
            map={idleTex}
            transparent
            alphaTest={0.35}
            toneMapped={false}
            depthWrite={false}
            opacity={0}
          />
        </mesh>
      </group>
    </group>
  );
}
