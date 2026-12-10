'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSeedPcbTextures } from './seedTextures';
import { useScene } from '@/context/SceneContext';
import { EvaluatedCameraState, evaluateCameraKeyframe } from '../cameraKeyframes';
import { Filaments } from './Filaments';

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
 * Generates a chamfered regular hexagon perimeter in the XZ plane:
 * 6 dead-flat vertical faces separated by crisp narrow corner chamfers.
 * Starts at the midpoint of corner 0 so each face f maps strictly to u in [f/6, (f+1)/6].
 */
function buildChamferedHexPerimeter(radius: number, cornerChamfer: number): HexPoint[] {
  const vertices: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    vertices.push([Math.cos(angle) * radius, -Math.sin(angle) * radius]);
  }

  // Each corner splits into [entry, mid, exit] forming a crisp flat bevel strip
  const cornerPairs: Array<{
    entry: [number, number];
    mid: [number, number];
    exit: [number, number];
  }> = [];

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

    const entry: [number, number] = [
      curr[0] + (dxPrev / lenPrev) * cornerChamfer,
      curr[1] + (dzPrev / lenPrev) * cornerChamfer,
    ];
    const exit: [number, number] = [
      curr[0] + (dxNext / lenNext) * cornerChamfer,
      curr[1] + (dzNext / lenNext) * cornerChamfer,
    ];
    const mid: [number, number] = [
      (entry[0] + exit[0]) * 0.5,
      (entry[1] + exit[1]) * 0.5,
    ];

    cornerPairs.push({ entry, mid, exit });
  }

  const points: HexPoint[] = [];

  for (let face = 0; face < 6; face++) {
    const cA = cornerPairs[face];
    const cB = cornerPairs[(face + 1) % 6];

    const faceCoords: Array<[number, number]> = [cA.mid, cA.exit, cB.entry, cB.mid];

    const segLengths: number[] = [0];
    let totalLen = 0;
    for (let i = 1; i < faceCoords.length; i++) {
      totalLen += Math.hypot(
        faceCoords[i][0] - faceCoords[i - 1][0],
        faceCoords[i][1] - faceCoords[i - 1][1]
      );
      segLengths.push(totalLen);
    }

    const uStart = face / 6;
    const uSpan = 1 / 6;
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
 * Builds a precision chamfered hexagonal prism with crisp flat faces,
 * narrow vertical corner chamfers, and sharp 45-degree top/bottom bevel facets.
 */
function createChamferedHexPrismGeometry(
  radius = 0.72,
  height = 1.54,
  cornerChamfer = 0.048,
  bevelInset = 0.078,
  bevelHeight = 0.088
): THREE.BufferGeometry {
  const perimeter = buildChamferedHexPerimeter(radius, cornerChamfer);
  const ringLen = perimeter.length;
  const halfH = height * 0.5;
  const innerScale = (radius - bevelInset) / radius;

  interface RingSpec {
    y: number;
    scale: number;
    v: number;
  }

  // Sharp single-facet 45-deg top & bottom chamfer rings + flat side walls
  const rings: RingSpec[] = [
    { y: halfH, scale: innerScale, v: 0.96 },
    { y: halfH - bevelHeight, scale: 1.0, v: 0.86 },
    { y: 0, scale: 1.0, v: 0.5 },
    { y: -halfH + bevelHeight, scale: 1.0, v: 0.14 },
    { y: -halfH, scale: innerScale, v: 0.04 },
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    for (let j = 0; j < ringLen; j++) {
      const p = perimeter[j];
      positions.push(p.x * ring.scale, ring.y, p.z * ring.scale);
      uvs.push(p.u, ring.v);
    }
  }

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

  // Top flat cap
  const topCenterIdx = positions.length / 3;
  positions.push(0, halfH, 0);
  uvs.push(0.5, 0.98);
  for (let j = 0; j < ringLen - 1; j++) {
    indices.push(topCenterIdx, j, j + 1);
  }

  // Bottom flat cap
  const botCenterIdx = positions.length / 3;
  const lastRowStart = (rings.length - 1) * ringLen;
  positions.push(0, -halfH, 0);
  uvs.push(0.5, 0.02);
  for (let j = 0; j < ringLen - 1; j++) {
    indices.push(botCenterIdx, lastRowStart + j + 1, lastRowStart + j);
  }

  const rawGeometry = new THREE.BufferGeometry();
  rawGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  rawGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  rawGeometry.setIndex(indices);

  // Split normals across >14 deg creases so every face & bevel facet catches light crisply
  const creased = toCreasedNormals(rawGeometry, THREE.MathUtils.degToRad(14));
  rawGeometry.dispose();
  return creased;
}

/**
 * Builds a precision chamfered hexagonal copper cap rim (solid beveled ring, not a rounded tube)
 * framing the top and bottom cap shoulders.
 */
function createHexCapRimGeometry(
  outerRadius = 0.658,
  ringWidth = 0.036,
  rimHeight = 0.026,
  cornerChamfer = 0.04
): THREE.BufferGeometry {
  const outer = buildChamferedHexPerimeter(outerRadius, cornerChamfer);
  const inner = buildChamferedHexPerimeter(outerRadius - ringWidth, cornerChamfer * 0.92);

  const shape = new THREE.Shape();
  for (let i = 0; i < outer.length - 1; i++) {
    if (i === 0) {
      shape.moveTo(outer[i].x, outer[i].z);
    } else {
      shape.lineTo(outer[i].x, outer[i].z);
    }
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = inner.length - 2; i >= 0; i--) {
    if (i === inner.length - 2) {
      hole.moveTo(inner[i].x, inner[i].z);
    } else {
      hole.lineTo(inner[i].x, inner[i].z);
    }
  }
  hole.closePath();
  shape.holes.push(hole);

  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: rimHeight,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.007,
    bevelThickness: 0.007,
  });
  // Align extruded Z-axis onto vertical Y-axis centered around 0
  extruded.rotateX(Math.PI / 2);
  extruded.center();

  const creased = toCreasedNormals(extruded, THREE.MathUtils.degToRad(18));
  extruded.dispose();
  return creased;
}

export function SeedObject() {
  const { tier, metricsRef } = useScene();
  const { size } = useThree();
  const isHighTier = tier === 'high';

  const rigGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const etchMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const filamentsFocusRef = useRef<number>(0);

  const pointerRef = useRef({ x: 0, y: 0, down: false });
  const parallaxRef = useRef({ rx: 0, ry: 0, scale: 1 });
  const evalRef = useRef<EvaluatedCameraState>({
    posX: 0,
    posY: 0.72,
    posZ: 4.65,
    targetX: 0,
    targetY: -0.02,
    targetZ: 0,
    objectYaw: 0.36,
    objectScale: 1,
    exposure: 1.02,
    signalFocus: 0,
    systemsFocus: 0,
  });
  const rigMotionRef = useRef({
    yaw: 0.36,
    scale: 1,
    posX: 0.56,
    posY: 0.04,
  });

  const uniformsRef = useRef<PulseUniforms>({
    uPulseMap: { value: new THREE.Texture() },
    uTime: { value: 0 },
    uPulseIntensity: { value: 1 },
  });

  const textures = useMemo(() => createSeedPcbTextures(isHighTier), [isHighTier]);

  useEffect(() => {
    uniformsRef.current.uPulseMap.value = textures.pulseMap;
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const geometries = useMemo(() => {
    const body = createChamferedHexPrismGeometry(0.72, 1.54, 0.048, 0.078, 0.088);
    const rim = createHexCapRimGeometry(0.656, 0.036, 0.024, 0.04);

    // Smooth capsule-like inner crystal core so center-to-edge radial Fresnel falloff reads cleanly
    const core = new THREE.CapsuleGeometry(0.23, 0.56, 10, 20);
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

  // Outer smoked glass Fresnel rim highlight along bevels & grazing silhouette edges
  const handleGlassBeforeCompile = useMemo(() => {
    return (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 glassN = normalize( vNormal );
        vec3 glassV = normalize( vViewPosition );
        float fresnelEdge = pow( 1.0 - clamp( abs( dot( glassN, glassV ) ), 0.0, 1.0 ), 3.2 );
        totalEmissiveRadiance += mix( vec3( 0.08, 0.24, 0.18 ), vec3( 0.42, 0.30, 0.19 ), fresnelEdge ) * fresnelEdge * 0.65;`
      );
    };
  }, []);

  // Under-glass etched PCB subtle pulsing on a few selected trace segments
  const handleEtchBeforeCompile = useMemo(() => {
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
            float pcbWave = 0.5 + 0.5 * sin( uTime * 1.15 - vEmissiveMapUv.y * 8.0 + vEmissiveMapUv.x * 6.2831853 );
            float pcbPulse = smoothstep( 0.55, 1.0, pcbWave );
            totalEmissiveRadiance += vec3( 0.045, 0.62, 0.24 ) * pcbPulseMask * ( 0.18 + 0.92 * pcbPulse ) * uPulseIntensity;
          #endif`
        );
    };
  }, []);

  // Inner core radial falloff: brightest living green at the centre, falling off smoothly toward edges
  const handleCoreBeforeCompile = useMemo(() => {
    return (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 coreN = normalize( vNormal );
        vec3 coreV = normalize( vViewPosition );
        float coreCenter = pow( clamp( abs( dot( coreN, coreV ) ), 0.0, 1.0 ), 2.2 );
        totalEmissiveRadiance *= ( 0.08 + 1.45 * coreCenter );`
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
    const isMobile = size.width < 768;

    const desired = evalRef.current;
    evaluateCameraKeyframe(metricsRef.current, isMobile, desired);

    // Narrow viewports (< 768): dim ~30% so foreground copy stays readable
    const mobileDimFactor = isMobile ? 0.70 : 1.0;

    // In signal section, traces carry the primary illumination while core calms slightly
    const signalBoost = desired.signalFocus;
    const systemsFade = desired.systemsFocus;
    filamentsFocusRef.current = systemsFade;

    const heartbeat = 0.5 + 0.5 * Math.sin(elapsed * 1.05);
    const baseGlow = (1.0 - signalBoost * 0.25) * mobileDimFactor;

    uniformsRef.current.uTime.value = elapsed;
    uniformsRef.current.uPulseIntensity.value = (0.72 + signalBoost * 0.45) * mobileDimFactor;

    if (coreMeshRef.current) {
      const mat = coreMeshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (1.25 + heartbeat * 0.45) * baseGlow;
      coreMeshRef.current.rotation.y = -elapsed * 0.08;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = (0.78 + heartbeat * 0.24) * baseGlow;
    }
    if (etchMaterialRef.current) {
      // Lowered ~40% from phase 1 (0.42 -> 0.25) so etched traces sit quietly under the glass,
      // lifting subtly during the signal macro pass.
      etchMaterialRef.current.emissiveIntensity = (0.24 + signalBoost * 0.20) * mobileDimFactor;
    }

    // Smooth keyframe-driven yaw + subtle continuous breathing float
    rigMotionRef.current.yaw = THREE.MathUtils.damp(
      rigMotionRef.current.yaw,
      desired.objectYaw,
      6.0,
      dt
    );
    rigMotionRef.current.scale = THREE.MathUtils.damp(
      rigMotionRef.current.scale,
      desired.objectScale,
      6.0,
      dt
    );

    if (spinGroupRef.current) {
      spinGroupRef.current.rotation.y = rigMotionRef.current.yaw + Math.sin(elapsed * 0.22) * 0.035;
      spinGroupRef.current.position.y = Math.sin(elapsed * 0.7) * 0.028;
    }

    // Pointer parallax (~max 4 deg) + subtle scale press on pointer down
    const maxTiltRad = THREE.MathUtils.degToRad(4);
    const targetRx = -pointerRef.current.y * maxTiltRad;
    const targetRy = pointerRef.current.x * maxTiltRad;
    const targetPress = pointerRef.current.down ? 0.975 : 1.0;

    parallaxRef.current.rx = THREE.MathUtils.damp(parallaxRef.current.rx, targetRx, 9.5, dt);
    parallaxRef.current.ry = THREE.MathUtils.damp(parallaxRef.current.ry, targetRy, 9.5, dt);
    parallaxRef.current.scale = THREE.MathUtils.damp(parallaxRef.current.scale, targetPress, 10, dt);

    if (rigGroupRef.current) {
      // Desktop places Seed at x = 0.56 (~59% across at 1440x900); mobile centers it behind/below text
      const targetPosX = isMobile ? 0 : 0.56;
      const targetPosY = isMobile ? -0.26 : 0.04;

      rigMotionRef.current.posX = THREE.MathUtils.damp(
        rigMotionRef.current.posX,
        targetPosX,
        6.0,
        dt
      );
      rigMotionRef.current.posY = THREE.MathUtils.damp(
        rigMotionRef.current.posY,
        targetPosY,
        6.0,
        dt
      );

      rigGroupRef.current.position.set(rigMotionRef.current.posX, rigMotionRef.current.posY, 0);
      rigGroupRef.current.rotation.x = 0.08 + parallaxRef.current.rx;
      rigGroupRef.current.rotation.y = parallaxRef.current.ry;
      rigGroupRef.current.scale.setScalar(rigMotionRef.current.scale * parallaxRef.current.scale);
    }
  });

  const baseTiltZ = THREE.MathUtils.degToRad(-7);

  return (
    <group ref={rigGroupRef} position={[0.56, 0.04, 0]}>
      <group ref={spinGroupRef} rotation={[0, 0.36, baseTiltZ]}>
        {/* Outer precision-chamfered smoked glass prism with Fresnel bevel highlights */}
        <mesh geometry={geometries.body}>
          <meshPhysicalMaterial
            color="#0C1C16"
            transmission={isHighTier ? 0.72 : 0.52}
            thickness={1.45}
            ior={1.54}
            attenuationColor="#06120D"
            attenuationDistance={1.35}
            roughness={0.24}
            roughnessMap={textures.glassRoughnessMap}
            metalness={0.06}
            clearcoat={0.45}
            clearcoatRoughness={0.20}
            specularIntensity={1.0}
            envMapIntensity={1.25}
            onBeforeCompile={handleGlassBeforeCompile}
            customProgramCacheKey={() => 'seed-glass-fresnel-v2'}
          />
        </mesh>

        {/* Inner etched PCB substrate sitting UNDER the glass (alphaTest keeps it in the transmission pass) */}
        <mesh geometry={geometries.body} scale={0.905}>
          <meshStandardMaterial
            ref={etchMaterialRef}
            color="#4E3520"
            alphaMap={textures.etchAlphaMap}
            alphaTest={0.42}
            side={THREE.DoubleSide}
            roughness={0.34}
            metalness={0.78}
            emissive="#D9985A"
            emissiveMap={textures.emissiveMap}
            emissiveIntensity={0.24}
            onBeforeCompile={handleEtchBeforeCompile}
            customProgramCacheKey={() => 'seed-etch-pulse-v2'}
          />
        </mesh>

        {/* Top and bottom brushed copper hexagonal cap rims */}
        <mesh geometry={geometries.rim} position={[0, 0.768, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.26}
            emissive="#B87333"
            emissiveIntensity={0.05}
            envMapIntensity={1.35}
          />
        </mesh>
        <mesh geometry={geometries.rim} position={[0, -0.768, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.26}
            emissive="#B87333"
            emissiveIntensity={0.05}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* Soft living-green inner core: brightest at centre, radial Fresnel falloff toward edges */}
        <mesh ref={coreMeshRef} geometry={geometries.core}>
          <meshStandardMaterial
            color="#07130E"
            emissive="#3DDC84"
            emissiveIntensity={1.35}
            roughness={0.4}
            metalness={0.1}
            onBeforeCompile={handleCoreBeforeCompile}
            customProgramCacheKey={() => 'seed-core-falloff-v2'}
          />
        </mesh>
        <pointLight
          ref={coreLightRef}
          color="#3DDC84"
          intensity={0.85}
          distance={3.2}
          decay={2}
        />

        {/* Thin vertical filaments rising off the surface in the Systems section */}
        <Filaments focusRef={filamentsFocusRef} />
      </group>
    </group>
  );
}
