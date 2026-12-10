'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSeedPcbTextures } from './seedTextures';
import { useScene } from '@/context/SceneContext';
import {
  assertSeedKeyframeFraming,
  CAMERA_KEYFRAMES,
  EvaluatedCameraState,
  evaluateCameraKeyframe,
} from '../cameraKeyframes';
import { Filaments } from './Filaments';

interface GlassUniforms {
  uEtchEmissiveMap: { value: THREE.Texture };
  uEtchAlphaMap: { value: THREE.Texture };
  uPulseMap: { value: THREE.Texture };
  uTime: { value: number };
  uPulseIntensity: { value: number };
  uEtchIntensity: { value: number };
}

interface HexPoint {
  x: number;
  z: number;
  u: number;
}

const HERO_KF = CAMERA_KEYFRAMES[0];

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

  const creased = toCreasedNormals(rawGeometry, THREE.MathUtils.degToRad(14));
  rawGeometry.dispose();
  return creased;
}

/**
 * Builds a precision chamfered hexagonal copper cap rim framing the top and bottom shoulders.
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
  const coreSpriteRef = useRef<THREE.Sprite>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const etchMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const filamentsFocusRef = useRef<number>(0);

  const pointerRef = useRef({ x: 0, y: 0, down: false });
  const parallaxRef = useRef({ rx: 0, ry: 0, scale: 1 });
  const loggedViewportRef = useRef<string>('');
  const scratchVecRef = useRef(new THREE.Vector3());
  const evalRef = useRef<EvaluatedCameraState>({
    posX: HERO_KF.position[0],
    posY: HERO_KF.position[1],
    posZ: HERO_KF.position[2],
    targetX: HERO_KF.target[0],
    targetY: HERO_KF.target[1],
    targetZ: HERO_KF.target[2],
    objectX: HERO_KF.objectX,
    objectY: HERO_KF.objectY,
    objectYaw: HERO_KF.objectYaw,
    objectScale: HERO_KF.objectScale,
    exposure: HERO_KF.exposure,
    signalFocus: 0,
    systemsFocus: 0,
  });
  const rigMotionRef = useRef({
    yaw: HERO_KF.objectYaw,
    scale: HERO_KF.objectScale,
    posX: HERO_KF.objectX,
    posY: HERO_KF.objectY,
  });

  const uniformsRef = useRef<GlassUniforms>({
    uEtchEmissiveMap: { value: new THREE.Texture() },
    uEtchAlphaMap: { value: new THREE.Texture() },
    uPulseMap: { value: new THREE.Texture() },
    uTime: { value: 0 },
    uPulseIntensity: { value: 1.2 },
    uEtchIntensity: { value: 0.55 },
  });

  const textures = useMemo(() => createSeedPcbTextures(isHighTier), [isHighTier]);

  useEffect(() => {
    uniformsRef.current.uEtchEmissiveMap.value = textures.emissiveMap;
    uniformsRef.current.uEtchAlphaMap.value = textures.etchAlphaMap;
    uniformsRef.current.uPulseMap.value = textures.pulseMap;
    return () => {
      textures.dispose();
    };
  }, [textures]);

  // Dev-mode bounding box projection assertion pass for every primary keyframe
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && size.width > 0 && size.height > 0) {
      assertSeedKeyframeFraming(size.width, size.height);
    }
  }, [size.width, size.height]);

  const geometries = useMemo(() => {
    const body = createChamferedHexPrismGeometry(0.72, 1.54, 0.048, 0.078, 0.088);
    const rim = createHexCapRimGeometry(0.656, 0.036, 0.024, 0.04);
    return { body, rim };
  }, []);

  useEffect(() => {
    return () => {
      geometries.body.dispose();
      geometries.rim.dispose();
    };
  }, [geometries]);

  // Outer smoked glass: Fresnel rim highlight along bevels & grazing edges +
  // refracted subsurface etched PCB traces sitting cleanly under the glass surface
  const handleGlassBeforeCompile = useMemo(() => {
    return (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uEtchEmissiveMap = uniformsRef.current.uEtchEmissiveMap;
      shader.uniforms.uEtchAlphaMap = uniformsRef.current.uEtchAlphaMap;
      shader.uniforms.uPulseMap = uniformsRef.current.uPulseMap;
      shader.uniforms.uTime = uniformsRef.current.uTime;
      shader.uniforms.uPulseIntensity = uniformsRef.current.uPulseIntensity;
      shader.uniforms.uEtchIntensity = uniformsRef.current.uEtchIntensity;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vSeedUv;
          varying vec3 vSeedT;
          varying vec3 vSeedB;`
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          vSeedUv = uv;
          vec3 objT = cross( vec3( 0.0, 1.0, 0.0 ), normal );
          float tLen = length( objT );
          objT = tLen > 0.001 ? objT / tLen : vec3( 1.0, 0.0, 0.0 );
          vec3 objB = normalize( cross( normal, objT ) );
          vSeedT = normalize( normalMatrix * objT );
          vSeedB = normalize( normalMatrix * objB );`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <emissivemap_pars_fragment>',
          `#include <emissivemap_pars_fragment>
          varying vec2 vSeedUv;
          varying vec3 vSeedT;
          varying vec3 vSeedB;
          uniform sampler2D uEtchEmissiveMap;
          uniform sampler2D uEtchAlphaMap;
          uniform sampler2D uPulseMap;
          uniform float uTime;
          uniform float uPulseIntensity;
          uniform float uEtchIntensity;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 glassN = normalize( vNormal );
          vec3 glassV = normalize( vViewPosition );
          float ndotv = clamp( abs( dot( glassN, glassV ) ), 0.0, 1.0 );

          // Subsurface parallax refraction so PCB traces sit visibly under the smoked glass
          vec3 refr = refract( -glassV, glassN, 1.0 / 1.45 );
          vec2 uvShift = vec2( dot( refr, normalize( vSeedT ) ), dot( refr, normalize( vSeedB ) ) ) * 0.022;
          vec2 traceUv = clamp( vSeedUv + uvShift, vec2( 0.0 ), vec2( 1.0 ) );
          float faceMask = smoothstep( 0.135, 0.155, traceUv.y ) * ( 1.0 - smoothstep( 0.845, 0.865, traceUv.y ) );
          float etchAlpha = texture2D( uEtchAlphaMap, traceUv ).r * faceMask;
          float etchLum = texture2D( uEtchEmissiveMap, traceUv ).r;
          float pulseMask = texture2D( uPulseMap, traceUv ).r * faceMask;
          float pcbWave = 0.5 + 0.5 * sin( uTime * 1.15 - traceUv.y * 8.0 + traceUv.x * 6.2831853 );
          float pcbPulse = smoothstep( 0.45, 1.0, pcbWave );

          // Shallow smoked-glass attenuation keeps copper (~0.55) and green pulse (~1.2) below rim highlight
          vec3 subsurfaceCopper = vec3( 0.88, 0.52, 0.24 ) * etchAlpha * etchLum * uEtchIntensity * ( 0.45 + 0.55 * ndotv );
          vec3 subsurfacePulse = vec3( 0.20, 0.95, 0.52 ) * pulseMask * ( 0.30 + 0.90 * pcbPulse ) * uPulseIntensity * ( 0.45 + 0.55 * ndotv );
          totalEmissiveRadiance += subsurfaceCopper + subsurfacePulse;

          // Machined Fresnel rim highlight kept well below Bloom threshold (0.85) and green pulse
          float fresnelEdge = pow( 1.0 - ndotv, 3.4 );
          float bevelEdge = smoothstep( 0.62, 0.95, 1.0 - ndotv );
          totalEmissiveRadiance += mix( vec3( 0.08, 0.24, 0.18 ), vec3( 0.24, 0.44, 0.36 ), fresnelEdge ) * ( fresnelEdge * 0.32 + bevelEdge * 0.12 );`
        );
    };
  }, []);

  // Under-glass etched PCB substrate mesh (kept for true 3D interior depth & transmission)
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
            float pcbPulse = smoothstep( 0.45, 1.0, pcbWave );
            totalEmissiveRadiance += vec3( 0.08, 0.65, 0.28 ) * pcbPulseMask * ( 0.3 + 0.7 * pcbPulse ) * uPulseIntensity;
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
    const dt = Math.min(delta, 0.35);
    const elapsed = state.clock.elapsedTime;
    const isMobile = size.width < 768;

    const desired = evalRef.current;
    evaluateCameraKeyframe(metricsRef.current, isMobile, desired);

    const mobileDimFactor = isMobile ? 0.68 : 1.0;
    const signalBoost = desired.signalFocus;
    const systemsFade = desired.systemsFocus;
    filamentsFocusRef.current = systemsFade;

    const heartbeat = 0.5 + 0.5 * Math.sin(elapsed * 1.05);
    const baseGlow = (1.0 - signalBoost * 0.18) * mobileDimFactor;

    uniformsRef.current.uTime.value = elapsed;
    uniformsRef.current.uPulseIntensity.value = (1.15 + signalBoost * 0.35) * mobileDimFactor;
    uniformsRef.current.uEtchIntensity.value = (0.55 + signalBoost * 0.2) * mobileDimFactor;

    if (coreSpriteRef.current) {
      const mat = coreSpriteRef.current.material as THREE.SpriteMaterial;
      mat.opacity = (0.36 + heartbeat * 0.1) * baseGlow;
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = (0.9 + heartbeat * 0.25) * baseGlow;
    }
    if (etchMaterialRef.current) {
      etchMaterialRef.current.emissiveIntensity = (0.55 + signalBoost * 0.18) * mobileDimFactor;
    }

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

    const maxTiltRad = THREE.MathUtils.degToRad(4);
    const targetRx = -pointerRef.current.y * maxTiltRad;
    const targetRy = pointerRef.current.x * maxTiltRad;
    const targetPress = pointerRef.current.down ? 0.975 : 1.0;

    parallaxRef.current.rx = THREE.MathUtils.damp(parallaxRef.current.rx, targetRx, 9.5, dt);
    parallaxRef.current.ry = THREE.MathUtils.damp(parallaxRef.current.ry, targetRy, 9.5, dt);
    parallaxRef.current.scale = THREE.MathUtils.damp(parallaxRef.current.scale, targetPress, 10, dt);

    if (rigGroupRef.current) {
      rigMotionRef.current.posX = THREE.MathUtils.damp(
        rigMotionRef.current.posX,
        desired.objectX,
        6.0,
        dt
      );
      rigMotionRef.current.posY = THREE.MathUtils.damp(
        rigMotionRef.current.posY,
        desired.objectY,
        6.0,
        dt
      );

      rigGroupRef.current.position.set(rigMotionRef.current.posX, rigMotionRef.current.posY, 0);
      rigGroupRef.current.rotation.x = 0.08 + parallaxRef.current.rx;
      rigGroupRef.current.rotation.y = parallaxRef.current.ry;
      rigGroupRef.current.scale.setScalar(rigMotionRef.current.scale * parallaxRef.current.scale);
    }

    if (
      process.env.NODE_ENV === 'development' &&
      !isMobile &&
      metricsRef.current.heroProgress < 0.01 &&
      spinGroupRef.current &&
      rigGroupRef.current &&
      Math.abs(rigMotionRef.current.posX - desired.objectX) < 0.005 &&
      Math.abs(state.camera.position.y - desired.posY) < 0.005
    ) {
      const vpKey = `${size.width}x${size.height}`;
      if (loggedViewportRef.current !== vpKey) {
        loggedViewportRef.current = vpKey;
        state.camera.updateMatrixWorld();
        spinGroupRef.current.updateWorldMatrix(true, false);
        const worldMat = spinGroupRef.current.matrixWorld;
        const v = scratchVecRef.current;

        let minX = Infinity;
        let maxX = -Infinity;
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3;
          const vx = Math.cos(angle) * 0.72;
          const vz = -Math.sin(angle) * 0.72;
          for (const vy of [-0.79, 0.79]) {
            v.set(vx, vy, vz).applyMatrix4(worldMat).project(state.camera);
            minX = Math.min(minX, v.x);
            maxX = Math.max(maxX, v.x);
          }
        }

        const topPt = v.set(0, 0.85, 0).applyMatrix4(worldMat).project(state.camera);
        const topMarkerY = Math.round(((1 - topPt.y) * 0.5) * size.height);
        const botPt = v.set(0, -0.85, 0).applyMatrix4(worldMat).project(state.camera);
        const botMarkerY = Math.round(((1 - botPt.y) * 0.5) * size.height);

        const seedLeftPx = Math.round(((minX + 1) * 0.5) * size.width);
        const seedRightPx = Math.round(((maxX + 1) * 0.5) * size.width);
        const seedCenterPct = Number(
          (((seedLeftPx + seedRightPx) * 0.5 / size.width) * 100).toFixed(1)
        );

        const navRect = document.querySelector('nav')?.getBoundingClientRect();
        const h1 = document.querySelector('#hero h1');
        const h1Rect = h1?.getBoundingClientRect();
        const h1Style = h1 ? getComputedStyle(h1) : null;
        const h1LineHeight = h1Style ? parseFloat(h1Style.lineHeight) : 0;
        const h1Lines = h1Rect && h1LineHeight ? Math.round(h1Rect.height / h1LineHeight) : 0;
        const readoutsEl = document.querySelector('#hero .grid')?.parentElement;
        const readoutsRect = readoutsEl?.getBoundingClientRect();

        const headerBottom = navRect ? Math.round(navRect.bottom) : 0;
        const readoutsTop = readoutsRect ? Math.round(readoutsRect.top) : size.height;
        const h1RightPx = h1Rect ? Math.round(h1Rect.right) : 0;

        console.info(
          '[SeedFraming] Live hero layout',
          JSON.stringify({
            viewport: vpKey,
            seedLeftPx,
            seedRightPx,
            seedCenterPct,
            h1RightPx,
            h1WidthPx: h1Rect ? Math.round(h1Rect.width) : 0,
            h1Lines,
            gapPx: seedLeftPx - h1RightPx,
            topMarkerY,
            headerBottom,
            topClearancePx: topMarkerY - headerBottom,
            botMarkerY,
            readoutsTop,
            botClearancePx: readoutsTop - botMarkerY,
          })
        );
      }
    }
  });

  const baseTiltZ = THREE.MathUtils.degToRad(-7);

  return (
    <group ref={rigGroupRef} position={[HERO_KF.objectX, HERO_KF.objectY, 0]}>
      <group ref={spinGroupRef} rotation={[0, HERO_KF.objectYaw, baseTiltZ]}>
        {/* Outer precision-chamfered solid smoked-glass prism with Fresnel bevel highlights */}
        <mesh geometry={geometries.body}>
          <meshPhysicalMaterial
            color="#101a17"
            transmission={0.55}
            thickness={1.6}
            ior={1.45}
            attenuationColor="#1d3a2e"
            attenuationDistance={1.2}
            roughness={0.18}
            roughnessMap={textures.glassRoughnessMap}
            metalness={0.0}
            clearcoat={0.25}
            clearcoatRoughness={0.26}
            specularIntensity={0.45}
            envMapIntensity={0.75}
            onBeforeCompile={handleGlassBeforeCompile}
            customProgramCacheKey={() => 'seed-glass-fresnel-v6'}
          />
        </mesh>

        {/* Inner etched PCB substrate sitting clearly UNDER the glass surface */}
        <mesh geometry={geometries.body} scale={0.91}>
          <meshStandardMaterial
            ref={etchMaterialRef}
            color="#6A4528"
            alphaMap={textures.etchAlphaMap}
            alphaTest={0.38}
            side={THREE.FrontSide}
            roughness={0.32}
            metalness={0.78}
            emissive="#E0A46A"
            emissiveMap={textures.emissiveMap}
            emissiveIntensity={0.55}
            onBeforeCompile={handleEtchBeforeCompile}
            customProgramCacheKey={() => 'seed-etch-pulse-v5'}
          />
        </mesh>

        {/* Top and bottom brushed copper hexagonal cap rims */}
        <mesh geometry={geometries.rim} position={[0, 0.768, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.22}
            emissive="#B87333"
            emissiveIntensity={0.08}
            envMapIntensity={1.5}
          />
        </mesh>
        <mesh geometry={geometries.rim} position={[0, -0.768, 0]}>
          <meshStandardMaterial
            color="#E0A46A"
            metalness={0.92}
            roughness={0.22}
            emissive="#B87333"
            emissiveIntensity={0.08}
            envMapIntensity={1.5}
          />
        </mesh>

        {/* Soft volumetric inner core glow: radial gradient sprite (zero silhouette) + pointLight */}
        <sprite ref={coreSpriteRef} scale={[0.95, 1.25, 1]}>
          <spriteMaterial
            map={textures.coreGlowMap}
            color="#3DDC84"
            transparent
            opacity={0.42}
            depthWrite={false}
            depthTest={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
        <pointLight
          ref={coreLightRef}
          color="#3DDC84"
          intensity={0.95}
          distance={3.2}
          decay={2}
        />

        {/* Thin vertical filaments rising off the surface in the Systems section */}
        <Filaments focusRef={filamentsFocusRef} />
      </group>
    </group>
  );
}
