'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeedPcbTextures } from './seedTextures';
import { useScene } from '@/context/SceneContext';

interface PulseUniforms {
  uPulseMap: { value: THREE.Texture };
  uTime: { value: number };
  uPulseIntensity: { value: number };
}

interface HexPoint {
  x: number;
  z: number;
  u: number;
}

/**
 * Generates a rounded regular hexagon perimeter in the XZ plane.
 * Starts at the midpoint of corner 0 so each face f maps strictly to u in [f/6, (f+1)/6].
 */
function buildRoundedHexPerimeter(
  radius: number,
  cornerFillet: number,
  cornerSteps: number
): HexPoint[] {
  const vertices: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    vertices.push([Math.cos(angle) * radius, -Math.sin(angle) * radius]);
  }

  // Build rounded corners via quadratic Bezier around each vertex
  const cornerArcs: Array<Array<[number, number]>> = [];
  for (let i = 0; i < 6; i++) {
    const prev = vertices[(i + 5) % 6];
    const curr = vertices[i];
    const next = vertices[(i + 1) % 6];

    const dxPrev = prev[0] - curr[0];
    const dzPrev = prev[1] - curr[1];
    const lenPrev = Math.hypot(dxPrev, dzPrev);

    const dxNext = next[0] - curr[0];
    const dzNext = next[1] - curr[1];
    const lenNext = Math.hypot(dxNext, dzNext);

    const start: [number, number] = [
      curr[0] + (dxPrev / lenPrev) * cornerFillet,
      curr[1] + (dzPrev / lenPrev) * cornerFillet,
    ];
    const end: [number, number] = [
      curr[0] + (dxNext / lenNext) * cornerFillet,
      curr[1] + (dzNext / lenNext) * cornerFillet,
    ];

    const arc: Array<[number, number]> = [];
    for (let s = 0; s <= cornerSteps; s++) {
      const t = s / cornerSteps;
      const omt = 1 - t;
      const px = omt * omt * start[0] + 2 * omt * t * curr[0] + t * t * end[0];
      const pz = omt * omt * start[1] + 2 * omt * t * curr[1] + t * t * end[1];
      arc.push([px, pz]);
    }
    cornerArcs.push(arc);
  }

  const points: HexPoint[] = [];
  const midStep = Math.floor(cornerSteps / 2);

  for (let face = 0; face < 6; face++) {
    const arcA = cornerArcs[face];
    const arcB = cornerArcs[(face + 1) % 6];

    const faceCoords: Array<[number, number]> = [];
    for (let s = midStep; s < arcA.length; s++) {
      faceCoords.push(arcA[s]);
    }
    for (let s = 0; s <= midStep; s++) {
      faceCoords.push(arcB[s]);
    }

    // Compute cumulative arc length so UVs remain uniform across each face
    const segLengths: number[] = [0];
    let totalLen = 0;
    for (let i = 1; i < faceCoords.length; i++) {
      const d = Math.hypot(
        faceCoords[i][0] - faceCoords[i - 1][0],
        faceCoords[i][1] - faceCoords[i - 1][1]
      );
      totalLen += d;
      segLengths.push(totalLen);
    }

    const uStart = face / 6;
    const uSpan = 1 / 6;
    // Skip duplicate final point except on the closing face
    const limit = face === 5 ? faceCoords.length : faceCoords.length - 1;
    for (let i = 0; i < limit; i++) {
      const localU = totalLen > 0 ? segLengths[i] / totalLen : 0;
      points.push({
        x: faceCoords[i][0],
        z: faceCoords[i][1],
        u: uStart + localU * uSpan,
      });
    }
  }

  return points;
}

/**
 * Builds a precision-beveled rounded hexagonal prism with clean per-face UVs.
 */
function createRoundedHexPrismGeometry(
  radius = 0.7,
  height = 1.8,
  cornerFillet = 0.095,
  bevelInset = 0.055,
  bevelHeight = 0.065
): THREE.BufferGeometry {
  const perimeter = buildRoundedHexPerimeter(radius, cornerFillet, 6);
  const ringLen = perimeter.length;
  const halfH = height * 0.5;
  const innerScale = (radius - bevelInset) / radius;

  interface RingSpec {
    y: number;
    scale: number;
    v: number;
  }

  const rings: RingSpec[] = [];
  const bevelSteps = 5;

  // Top bevel (from shoulder edge down to vertical face)
  for (let i = 0; i <= bevelSteps; i++) {
    const t = i / bevelSteps;
    const y = halfH - bevelHeight * (1 - Math.cos(t * Math.PI * 0.5));
    const scale = innerScale + (1 - innerScale) * Math.sin(t * Math.PI * 0.5);
    const v = i === bevelSteps ? 0.86 : 0.96;
    rings.push({ y, scale, v });
  }

  // Vertical body subdivisions
  const bodySteps = 3;
  const bodyTop = halfH - bevelHeight;
  const bodyBot = -halfH + bevelHeight;
  for (let i = 1; i < bodySteps; i++) {
    const t = i / bodySteps;
    rings.push({
      y: bodyTop + (bodyBot - bodyTop) * t,
      scale: 1,
      v: 0.86 - t * (0.86 - 0.14),
    });
  }

  // Bottom bevel (from vertical face down to bottom cap)
  for (let i = 0; i <= bevelSteps; i++) {
    const t = i / bevelSteps;
    const y = -halfH + bevelHeight * Math.cos(t * Math.PI * 0.5);
    const scale = innerScale + (1 - innerScale) * Math.cos(t * Math.PI * 0.5);
    const v = i === 0 ? 0.14 : 0.04;
    rings.push({ y, scale, v });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Push all rings
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    for (let j = 0; j < ringLen; j++) {
      const p = perimeter[j];
      positions.push(p.x * ring.scale, ring.y, p.z * ring.scale);
      uvs.push(p.u, ring.v);
    }
  }

  // Connect adjacent rings
  for (let r = 0; r < rings.length - 1; r++) {
    const rowA = r * ringLen;
    const rowB = (r + 1) * ringLen;
    for (let j = 0; j < ringLen - 1; j++) {
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + j + 1;
      const d = rowA + j + 1;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Top cap center
  const topCenterIdx = positions.length / 3;
  positions.push(0, halfH, 0);
  uvs.push(0.5, 0.98);
  for (let j = 0; j < ringLen - 1; j++) {
    indices.push(topCenterIdx, j, j + 1);
  }

  // Bottom cap center
  const botCenterIdx = positions.length / 3;
  const lastRowStart = (rings.length - 1) * ringLen;
  positions.push(0, -halfH, 0);
  uvs.push(0.5, 0.02);
  for (let j = 0; j < ringLen - 1; j++) {
    indices.push(botCenterIdx, lastRowStart + j + 1, lastRowStart + j);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a thin swept copper rim following the rounded hexagonal cap shoulder.
 */
function createHexRimGeometry(
  radius = 0.7,
  cornerFillet = 0.095,
  scale = 0.942,
  tubeRadius = 0.01
): THREE.TubeGeometry {
  const perimeter = buildRoundedHexPerimeter(radius * scale, cornerFillet * scale, 5);
  const curvePoints = perimeter
    .slice(0, -1)
    .map((p) => new THREE.Vector3(p.x, 0, p.z));
  const curve = new THREE.CatmullRomCurve3(curvePoints, true, 'centripetal', 0.2);
  return new THREE.TubeGeometry(curve, 96, tubeRadius, 8, true);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function SeedObject() {
  const { tier, metricsRef } = useScene();
  const { viewport } = useThree();
  const isHighTier = tier === 'high';

  const rigGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const bodyMaterialRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const pointerRef = useRef({ x: 0, y: 0, down: false });
  const parallaxRef = useRef({ rx: 0, ry: 0, scale: 1 });

  const uniformsRef = useRef<PulseUniforms>({
    uPulseMap: { value: new THREE.Texture() },
    uTime: { value: 0 },
    uPulseIntensity: { value: 1 },
  });

  const textures = useMemo(() => createSeedPcbTextures(isHighTier), [isHighTier]);

  // Synchronize generated pulse texture into shader uniform
  useEffect(() => {
    uniformsRef.current.uPulseMap.value = textures.pulseMap;
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const geometries = useMemo(() => {
    const body = createRoundedHexPrismGeometry(0.7, 1.8, 0.095, 0.055, 0.065);
    const rim = createHexRimGeometry(0.7, 0.095, 0.942, 0.01);

    // Faceted seed crystal inner core
    const coreProfile = [
      new THREE.Vector2(0.0, -0.44),
      new THREE.Vector2(0.14, -0.24),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.16, 0.24),
      new THREE.Vector2(0.0, 0.44),
    ];
    const core = new THREE.LatheGeometry(coreProfile, 6);
    core.computeVertexNormals();

    return { body, rim, core };
  }, []);

  useEffect(() => {
    return () => {
      geometries.body.dispose();
      geometries.rim.dispose();
      geometries.core.dispose();
    };
  }, [geometries]);

  const handleBeforeCompile = useMemo(() => {
    return (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uPulseMap = uniformsRef.current.uPulseMap;
      shader.uniforms.uTime = uniformsRef.current.uTime;
      shader.uniforms.uPulseIntensity = uniformsRef.current.uPulseIntensity;

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <emissivemap_pars_fragment>',
          `#include <emissivemap_pars_fragment>
          uniform sampler2D uPulseMap;
          uniform float uTime;
          uniform float uPulseIntensity;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          #ifdef USE_EMISSIVEMAP
            float pcbPulseMask = texture2D( uPulseMap, vEmissiveMapUv ).r;
            float pcbWave = 0.5 + 0.5 * sin( uTime * 1.1 - vEmissiveMapUv.y * 9.0 + vEmissiveMapUv.x * 6.2831853 );
            float pcbPulse = smoothstep( 0.45, 1.0, pcbWave );
            totalEmissiveRadiance += vec3( 0.046, 0.716, 0.231 ) * pcbPulseMask * ( 0.28 + 1.55 * pcbPulse ) * uPulseIntensity;
          #endif`
        );
    };
  }, []);

  // Track window pointer so DOM UI never gets blocked by the fixed canvas
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    const onPointerDown = () => {
      pointerRef.current.down = true;
    };
    const onPointerUp = () => {
      pointerRef.current.down = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const heroProgress = metricsRef.current.heroProgress;

    // Calm glow gently once user scrolls past ~15% of the hero
    const calmT = smoothstep(0.15, 0.9, heroProgress);
    const glowFactor = 1 - calmT * 0.42;

    uniformsRef.current.uTime.value = elapsed;
    uniformsRef.current.uPulseIntensity.value = glowFactor;

    // Slow breathing heartbeat on the inner core and etched copper traces
    const heartbeat = 0.5 + 0.5 * Math.sin(elapsed * 1.05);
    if (coreMeshRef.current) {
      const mat = coreMeshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (0.72 + heartbeat * 0.65) * glowFactor;
      coreMeshRef.current.rotation.y = -elapsed * 0.08;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = (0.4 + heartbeat * 0.32) * glowFactor;
    }
    if (bodyMaterialRef.current) {
      bodyMaterialRef.current.emissiveIntensity = 0.42 * glowFactor;
    }

    // Idle breathing rotation (~0.05 rad/s) + subtle float (~0.2 above y=-1.1 floor)
    if (spinGroupRef.current) {
      spinGroupRef.current.rotation.y += dt * 0.05;
      spinGroupRef.current.position.y = Math.sin(elapsed * 0.7) * 0.032;
    }

    // Pointer parallax (~0.15 exponential damping, max ~4 deg) + subtle scale on pointer down
    const maxTiltRad = THREE.MathUtils.degToRad(4);
    const targetRx = -pointerRef.current.y * maxTiltRad;
    const targetRy = pointerRef.current.x * maxTiltRad;
    const targetScale = pointerRef.current.down ? 0.975 : 1.0;

    // ~0.15 per-frame damping at 60fps corresponds to lambda ~ 9.75
    parallaxRef.current.rx = THREE.MathUtils.damp(parallaxRef.current.rx, targetRx, 9.5, dt);
    parallaxRef.current.ry = THREE.MathUtils.damp(parallaxRef.current.ry, targetRy, 9.5, dt);
    parallaxRef.current.scale = THREE.MathUtils.damp(parallaxRef.current.scale, targetScale, 10, dt);

    if (rigGroupRef.current) {
      // Desktop places the Seed slightly right so left hero copy reads cleanly
      const targetX = viewport.width > 5.4 ? 0.72 : 0;
      rigGroupRef.current.position.x = THREE.MathUtils.damp(
        rigGroupRef.current.position.x,
        targetX,
        6,
        dt
      );
      rigGroupRef.current.rotation.x = 0.05 + parallaxRef.current.rx;
      rigGroupRef.current.rotation.y = parallaxRef.current.ry;
      rigGroupRef.current.scale.setScalar(parallaxRef.current.scale);
    }
  });

  // Base tilt ~8 degrees around Z
  const baseTiltZ = THREE.MathUtils.degToRad(-8);

  return (
    <group ref={rigGroupRef} position={[0.72, 0, 0]}>
      <group ref={spinGroupRef} rotation={[0, 0.3, baseTiltZ]}>
        {/* Smoked glass / dark ceramic outer prism with procedural PCB etching */}
        <mesh geometry={geometries.body}>
          <meshPhysicalMaterial
            ref={bodyMaterialRef}
            color="#0F1A16"
            transmission={isHighTier ? 0.35 : 0.24}
            thickness={1.2}
            ior={1.52}
            attenuationColor="#07110D"
            attenuationDistance={0.95}
            roughness={0.16}
            roughnessMap={textures.roughnessMap}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.08}
            emissive="#E0A46A"
            emissiveMap={textures.emissiveMap}
            emissiveIntensity={0.42}
            envMapIntensity={1.15}
            onBeforeCompile={handleBeforeCompile}
            customProgramCacheKey={() => 'seed-pcb-pulse-v1'}
          />
        </mesh>

        {/* Top and bottom brushed copper cap rims */}
        <mesh geometry={geometries.rim} position={[0, 0.878, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.24}
            emissive="#B87333"
            emissiveIntensity={0.08}
            envMapIntensity={1.4}
          />
        </mesh>
        <mesh geometry={geometries.rim} position={[0, -0.878, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.24}
            emissive="#B87333"
            emissiveIntensity={0.08}
            envMapIntensity={1.4}
          />
        </mesh>

        {/* Living green inner core visible through smoked glass */}
        <mesh ref={coreMeshRef} geometry={geometries.core}>
          <meshStandardMaterial
            color="#0F1A16"
            emissive="#3DDC84"
            emissiveIntensity={1.0}
            roughness={0.35}
            metalness={0.2}
          />
        </mesh>
        <pointLight
          ref={coreLightRef}
          color="#3DDC84"
          intensity={0.55}
          distance={2.6}
          decay={2}
        />
      </group>
    </group>
  );
}
